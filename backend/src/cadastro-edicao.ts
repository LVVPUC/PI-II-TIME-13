// Autor: Felipe Piva Silva - 26006616

// Rotas das telas de cadastro e edição (todas exigem login):
// GET /projetos -> Lista os projetos permitidos ao usuário (200).
// GET /projetos/:id/usuarios -> Lista os participantes que podem ser responsáveis (200); retorna 400 para ID inválido, 403 sem permissão e 404 se o projeto não existir.
// POST /demandas -> Valida e cadastra a demanda no banco (201); retorna 400 para dados inválidos e 403 sem permissão.
// GET /demandas/:id/edicao -> Retorna os dados da demanda e a permissão de edição (200); retorna 400 para ID inválido, 403 sem acesso e 404 se não existir.
// PUT /demandas/:id -> Edita a demanda, aplica as regras de status e registra o histórico (200); retorna 400 para dados ou transição inválidos, 403 sem permissão e 404 se não existir.
// Todas as rotas retornam 401 quando o usuário não está autenticado.

import { Router, Request, Response, NextFunction } from "express";
import oracledb from "oracledb";
import { getConn } from "./db";
import { exigirLogin, exigirAdminOuLider, podeAcessarDemanda, UsuarioLogado } from "./autenticacao";

const router = Router();
// Formatos usados por esta rota. UsuarioLogado vem de exigirLogin em res.locals;
// Entrada representa o JSON aceito, e DemandaBanco inclui os campos gerados pelo Oracle.
type Entrada = {
    titulo: string; descricao: string; tipo: string; prioridade: string;
    projetoId: number; responsavelId: number | null; prazoFinalizacao: string | null;
};
type DemandaBanco = Entrada & {
    id: number; status: string; dataCriacao: string; dataAtualizacao: string; dataConclusao: string | null;
    nomeProjeto: string; nomeResponsavel: string | null;
};
const tiposValidos = ["Tarefa", "Defeito", "Melhoria", "Documentação"];
const prioridadesValidas = ["Crítica", "Alta", "Média", "Baixa"];
const statusEditaveis = ["Aberta", "Em andamento", "Em revisão"];

// Os aliases entre aspas mantêm os nomes que o frontend espera no JSON.
// TO_CHAR evita que o driver converta datas para UTC e mude o horário exibido.
// :id é uma variável vinculada: o valor chega separado do texto SQL.
const sqlDemanda =
    'SELECT id_demanda AS "id", titulo_demanda AS "titulo", descricao_demanda AS "descricao", ' +
    'tipo_demanda AS "tipo", prioridade_demanda AS "prioridade", status_demanda AS "status", ' +
    'd.id_projeto AS "projetoId", d.id_responsavel AS "responsavelId", ' +
    'p.nome_projeto AS "nomeProjeto", u.nome_usuario AS "nomeResponsavel", ' +
    'TO_CHAR(data_criacao_demanda, \'YYYY-MM-DD"T"HH24:MI:SS\') AS "dataCriacao", ' +
    'TO_CHAR(data_ultima_atualizacao, \'YYYY-MM-DD"T"HH24:MI:SS\') AS "dataAtualizacao", ' +
    'TO_CHAR(prazo_demanda, \'YYYY-MM-DD\') AS "prazoFinalizacao", ' +
    'TO_CHAR(data_conclusao_demanda, \'YYYY-MM-DD"T"HH24:MI:SS\') AS "dataConclusao" ' +
    'FROM Demanda d JOIN Projeto p ON p.id_projeto = d.id_projeto ' +
    'LEFT JOIN Usuario u ON u.id_usuario = d.id_responsavel WHERE d.id_demanda = :id';

// Mantém os erros desta rota no formato JSON usado pelo restante da API.
function erroDeValidacao(res: Response, status: number, erro: string, mensagem: string) {
    return res.status(status).json({ status, erro, mensagem });
}
// Rejeita números fracionários, negativos, zero e valores fora da faixa segura do JavaScript.
function idValido(valor: unknown): valor is number {
    return typeof valor === "number" && Number.isSafeInteger(valor) && valor > 0;
}
// Lê a identidade que exigirLogin colocou na resposta após validar a sessão.
function usuarioLogado(res: Response): UsuarioLogado {
    return res.locals.usuario as UsuarioLogado;
}
// Aceita apenas datas reais no formato AAAA-MM-DD; não verifica feriados.
function dataValida(valor: string): boolean {
    // A expressão confere o formato; a conversão detecta datas impossíveis, como 31/02.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
        return false;
    }
    const data = new Date(valor + "T00:00:00.000Z");
    return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}
// Usa a data de São Paulo para comparar prazos mesmo se o servidor rodar em outro fuso.
function hojeEmSaoPaulo(): string {
    return new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
}

// Consulta a BrasilAPI para saber se a data informada consta como feriado nacional.
// O navegador também verifica, mas uma chamada direta à API ignora a validação da página.
async function ehFeriadoNacional(data: string): Promise<boolean> {
    const ano = data.slice(0, 4);
    const resposta = await fetch(`https://brasilapi.com.br/api/feriados/v1/${ano}`, {
        signal: AbortSignal.timeout(5000)
    });
    if (!resposta.ok) {
        throw new Error("Falha na consulta dos feriados nacionais");
    }
    const feriados: unknown = await resposta.json();
    if (!Array.isArray(feriados)) {
        throw new Error("Resposta inválida da API de feriados");
    }
    return feriados.some((feriado: unknown) =>
        feriado !== null && typeof feriado === "object" && "date" in feriado && feriado.date === data
    );
}

// Prazo vazio é permitido. Para feriado ou falha na consulta, envia o erro HTTP
// e devolve false para impedir que o POST ou PUT continue até a gravação.
async function validarFeriado(res: Response, prazo: string | null): Promise<boolean> {
    if (prazo === null) {
        return true;
    }
    try {
        if (await ehFeriadoNacional(prazo)) {
            erroDeValidacao(res, 400, "Bad Request", "Prazo de finalização não pode ser feriado nacional");
            return false;
        }
        return true;
    } catch {
        erroDeValidacao(res, 503, "Service Unavailable", "Não foi possível verificar os feriados nacionais. Tente novamente.");
        return false;
    }
}

// Reaproveitada no POST e no PUT para validar campos, tipos e prazo antes de acessar o banco.
// O corpo é tratado como desconhecido porque uma chamada direta à API pode ignorar o formulário.
// A verificação de feriado ocorre depois, em validarFeriado.
function validarEntrada(corpo: unknown, prazoAnterior: string | null = null): { valor?: Entrada; mensagem?: string } {
    // o corpo pode vir de qualquer lugar (Postman, F12): se não for um objeto, trata como vazio
    let entrada: Record<string, unknown> = {};
    if (corpo !== null && typeof corpo === "object" && !Array.isArray(corpo)) {
        entrada = corpo as Record<string, unknown>;
    }
    const { titulo, descricao, tipo, prioridade, projetoId, responsavelId, prazoFinalizacao } = entrada;

    // título: obrigatório, de 5 a 50 caracteres
    if (typeof titulo !== "string" || !titulo.trim()) {
        return { mensagem: "Título é um campo obrigatório" };
    }
    if (titulo.trim().length < 5 || titulo.trim().length > 50) {
        return { mensagem: "Título deve ter entre 5 e 50 caracteres" };
    }

    // descrição: obrigatória, de 10 a 200 caracteres
    if (typeof descricao !== "string" || !descricao.trim()) {
        return { mensagem: "Descrição é um campo obrigatório" };
    }
    if (descricao.trim().length < 10 || descricao.trim().length > 200) {
        return { mensagem: "Descrição deve ter entre 10 e 200 caracteres" };
    }

    // tipo e prioridade: só os valores das listas do topo do arquivo
    if (typeof tipo !== "string" || !tiposValidos.includes(tipo)) {
        return { mensagem: "Tipo deve ser Tarefa, Defeito, Melhoria ou Documentação" };
    }
    if (typeof prioridade !== "string" || !prioridadesValidas.includes(prioridade)) {
        return { mensagem: "Prioridade deve ser Crítica, Alta, Média ou Baixa" };
    }

    // projeto é obrigatório; responsável é opcional, mas se vier precisa ser um id válido
    if (!idValido(projetoId)) {
        return { mensagem: "Projeto não encontrado ou inválido" };
    }
    if (responsavelId !== undefined && responsavelId !== null && responsavelId !== "" && !idValido(responsavelId)) {
        return { mensagem: "Responsável não encontrado ou inválido" };
    }

    // prazo: opcional; se vier, precisa ser uma data real no formato AAAA-MM-DD
    let prazo: string | null = null;
    if (prazoFinalizacao !== undefined && prazoFinalizacao !== null && prazoFinalizacao !== "") {
        if (typeof prazoFinalizacao !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(prazoFinalizacao)) {
            return { mensagem: "Prazo de finalização deve estar no formato AAAA-MM-DD" };
        }
        if (!dataValida(prazoFinalizacao)) {
            return { mensagem: "Prazo de finalização deve ser uma data válida" };
        }
        // Na edição, um prazo já vencido pode continuar igual; um novo prazo não pode estar no passado.
        if (prazoFinalizacao !== prazoAnterior && prazoFinalizacao < hojeEmSaoPaulo()) {
            return { mensagem: "Prazo de finalização não pode estar no passado" };
        }
        prazo = prazoFinalizacao;
    }
    // tudo certo: devolve os dados já limpos (sem espaços nas pontas e responsável vazio como null)
    return {
        valor: {
            titulo: titulo.trim(),
            descricao: descricao.trim(),
            tipo,
            prioridade,
            projetoId,
            responsavelId: idValido(responsavelId) ? responsavelId : null,
            prazoFinalizacao: prazo
        }
    };
}

// Confere na tabela Participa se o usuário está vinculado ao projeto informado.
async function participa(conn: oracledb.Connection, usuarioId: number, projetoId: number): Promise<boolean> {
    const resultado = await conn.execute('SELECT 1 FROM Participa WHERE id_usuario = :usuarioId AND id_projeto = :projetoId',
        { usuarioId, projetoId });
    return !!resultado.rows?.length;
}
// Verifica a existência do projeto antes de cadastrar ou mover uma demanda.
async function projetoExiste(conn: oracledb.Connection, projetoId: number): Promise<boolean> {
    const resultado = await conn.execute('SELECT 1 FROM Projeto WHERE id_projeto = :id', { id: projetoId });
    return !!resultado.rows?.length;
}
// Busca a demanda no Oracle com os nomes de campos esperados pelo frontend.
// Retorna undefined quando não há registro para o ID.
async function buscarDemanda(conn: oracledb.Connection, id: number): Promise<DemandaBanco | undefined> {
    const resultado = await conn.execute<DemandaBanco>(sqlDemanda, { id });
    return resultado.rows?.[0];
}
// A edição só permite avançar até revisão. Conclusão e cancelamento não são ações desta rota.
// Manter o mesmo status permite editar outros campos sem forçar uma transição.
function transicaoValida(atual: string, proximo: string, membro: boolean): boolean {
    if (atual === proximo) {
        return true;
    }
    if (atual === "Aberta" && proximo === "Em andamento") {
        return true;
    }
    if (atual === "Em andamento" && proximo === "Em revisão") {
        return true;
    }
    // voltar de revisão para andamento: só administrador e líder
    return !membro && atual === "Em revisão" && proximo === "Em andamento";
}

// exigirLogin roda antes da rota e preenche res.locals.usuario; falhas inesperadas seguem por next(erro)
// até o tratador de erros do index.ts. finally devolve a conexão ao pool mesmo quando há erro.
// Administrador vê todos os projetos. Os outros perfis veem apenas os vinculados.
router.get("/projetos", exigirLogin, async (_req: Request, res: Response, next: NextFunction) => {
    const usuario = usuarioLogado(res);
    let conn;
    try {
        conn = await getConn();
        const resultado = await conn.execute<{ id: number; nome: string }>(
            'SELECT p.id_projeto AS "id", p.nome_projeto AS "nome" FROM Projeto p ' +
            'WHERE :administrador = 1 OR EXISTS (SELECT 1 FROM Participa pa ' +
            'WHERE pa.id_projeto = p.id_projeto AND pa.id_usuario = :usuarioId) ORDER BY p.nome_projeto',
            { administrador: usuario.perfil === "Administrador" ? 1 : 0, usuarioId: usuario.id });
        return res.status(200).json(resultado.rows ?? []);
    } catch (erro) {
        return next(erro);
    } finally {
        if (conn) await conn.close();
    }
});

// Alimenta o select "Responsável". Apenas quem pode atribuir demandas recebe os participantes.
router.get("/projetos/:id/usuarios", exigirLogin, exigirAdminOuLider, async (req: Request, res: Response, next: NextFunction) => {
    const projetoId = Number(req.params.id);
    if (!idValido(projetoId)) {
        return erroDeValidacao(res, 400, "Bad Request", "ID do projeto inválido");
    }
    const usuario = usuarioLogado(res);
    let conn;
    try {
        conn = await getConn();
        if (!await projetoExiste(conn, projetoId)) {
            return erroDeValidacao(res, 404, "Not Found", "Projeto não encontrado");
        }
        if (usuario.perfil === "Líder de Projeto" && !await participa(conn, usuario.id, projetoId)) {
            return erroDeValidacao(res, 403, "Forbidden", "Sem permissão para este projeto");
        }
        const resultado = await conn.execute<{ id: number; nome: string }>(
            'SELECT u.id_usuario AS "id", u.nome_usuario AS "nome" FROM Usuario u ' +
            'JOIN Participa pa ON pa.id_usuario = u.id_usuario ' +
            'WHERE pa.id_projeto = :id ORDER BY u.nome_usuario', { id: projetoId });
        return res.status(200).json(resultado.rows ?? []);
    } catch (erro) {
        return next(erro);
    } finally {
        if (conn) await conn.close();
    }
});

// POST /demandas: recebe os campos do formulário em req.body e cria uma nova demanda.
// exigirLogin identifica o usuário antes da rota; 403 indica falta de permissão e
// 400 indica dados inválidos. Em caso de sucesso, devolve 201 com a demanda do banco.
router.post("/demandas", exigirLogin, exigirAdminOuLider, async (req: Request, res: Response, next: NextFunction) => {
    const usuario = usuarioLogado(res);
    // A API valida novamente o formulário: uma requisição direta pode ignorar o JavaScript da tela.
    const validacao = validarEntrada(req.body);
    if (!validacao.valor) {
        return erroDeValidacao(res, 400, "Bad Request", validacao.mensagem!);
    }
    const dados = validacao.valor;
    // Prazo é opcional; quando informado, consulta a API externa antes de gravar.
    // Se for feriado ou a consulta falhar, o validarFeriado já respondeu o erro.
    if (!await validarFeriado(res, dados.prazoFinalizacao)) {
        return;
    }
    let conn;
    try {
        conn = await getConn();
        if (!await projetoExiste(conn, dados.projetoId)) {
            return erroDeValidacao(res, 400, "Bad Request", "Projeto não encontrado ou inválido");
        }
        if (usuario.perfil === "Líder de Projeto" && !await participa(conn, usuario.id, dados.projetoId)) {
            return erroDeValidacao(res, 403, "Forbidden", "Sem permissão para este projeto");
        }
        // Responsável vazio vira NULL. Se vier um ID, ele deve participar do projeto escolhido.
        if (dados.responsavelId !== null && !await participa(conn, dados.responsavelId, dados.projetoId)) {
            return erroDeValidacao(res, 400, "Bad Request", "Responsável deve participar do projeto");
        }
        // O banco gera ID, status "Aberta" e datas por IDENTITY/DEFAULT.
        // Os campos :nome são binds, então o conteúdo recebido não é concatenado ao SQL.
        const resultado = await conn.execute(
            'INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, ' +
            'id_projeto, id_responsavel, prazo_demanda) VALUES ' +
            '(:titulo, :descricao, :tipo, :prioridade, :projetoId, :responsavelId, TO_DATE(:prazoFinalizacao, \'YYYY-MM-DD\')) ' +
            'RETURNING id_demanda INTO :idGerado',
            { ...dados, idGerado: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT } });
        // RETURNING recupera o ID gerado sem tentar calcular demandas.length + 1.
        const id = (resultado.outBinds as { idGerado: number[] }).idGerado[0];
        const demanda = await buscarDemanda(conn, id);
        // Só confirma a inserção depois de conseguir montar a resposta completa.
        await conn.commit();
        return res.status(201).json(demanda);
    } catch (erro) {
        // Se o INSERT ou o SELECT de retorno falhar, desfaz a operação e entrega o erro ao index.ts.
        if (conn) await conn.rollback();
        return next(erro);
    } finally {
        if (conn) await conn.close();
    }
});

// Usa uma rota própria para edição, sem interceptar o GET /demandas/:id da tela de detalhes.
// Mantém os campos da demanda no nível principal do JSON e acrescenta
// permissaoEdicao para a tela decidir quais controles habilitar.
// A gravação é feita separadamente pelo PUT /demandas/:id.
// "nenhuma" = leitura, "status" = somente status, "completa" = todos os campos.
router.get("/demandas/:id/edicao", exigirLogin, async (req: Request, res: Response, next: NextFunction) => {
    const id = Number(req.params.id);
    // a regex aceita só dígitos sem zero na frente: "1.5", "01" e "1e3" caem no 400
    if (!/^[1-9]\d*$/.test(req.params.id as string) || !idValido(id)) {
        return erroDeValidacao(res, 400, "Bad Request", "ID deve ser um número inteiro positivo");
    }
    const usuario = usuarioLogado(res);
    let conn;
    try {
        conn = await getConn();
        const demanda = await buscarDemanda(conn, id);
        if (!demanda) {
            return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        }
        if (!await podeAcessarDemanda(conn, usuario, id)) {
            return erroDeValidacao(res, 403, "Forbidden", "Você não tem acesso a essa demanda");
        }
        const membro = usuario.perfil === "Membro da Equipe";
        let permissao = "nenhuma";
        if (demanda.status !== "Concluída" && demanda.status !== "Cancelada") {
            // O acesso ao projeto já foi conferido por podeAcessarDemanda.
            if (usuario.perfil === "Administrador" || usuario.perfil === "Líder de Projeto") {
                permissao = "completa";
            } else if (membro && (demanda.status === "Aberta" || demanda.status === "Em andamento")) {
                // o membro só muda o status, e só enquanto a demanda está aberta ou em andamento
                permissao = "status";
            }
        }
        return res.status(200).json({ ...demanda, permissaoEdicao: permissao });
    } catch (erro) {
        return next(erro);
    } finally {
        if (conn) await conn.close();
    }
});

// PUT /demandas/:id: atualiza a demanda indicada pelo ID da URL, sem criar outra.
// Administrador e líder podem editar os campos completos; o membro participante do projeto
// só pode enviar { "status": "..." }. O servidor aplica as permissões mesmo que
// alguém altere os controles desabilitados no navegador.
router.put("/demandas/:id", exigirLogin, async (req: Request, res: Response, next: NextFunction) => {
    const id = Number(req.params.id);
    // mesma conferência de id do GET /demandas/:id/edicao
    if (!/^[1-9]\d*$/.test(req.params.id as string) || !idValido(id)) {
        return erroDeValidacao(res, 400, "Bad Request", "ID deve ser um número inteiro positivo");
    }
    const usuario = usuarioLogado(res);
    let conn;
    try {
        conn = await getConn();
        // Bloqueia a demanda até terminar a atualização e o histórico, evitando duas
        // edições simultâneas calcularem permissões e alterações sobre dados antigos.
        const bloqueio = await conn.execute(
            'SELECT id_demanda FROM Demanda WHERE id_demanda = :id FOR UPDATE', { id });
        if (!bloqueio.rows?.length) {
            return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        }
        const atual = await buscarDemanda(conn, id);
        if (!atual) {
            return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        }
        // Primeiro verifica o projeto atual: não basta conhecer o ID de outra demanda.
        if (!await podeAcessarDemanda(conn, usuario, id)) {
            return erroDeValidacao(res, 403, "Forbidden", "Você não tem acesso a essa demanda");
        }
        if (atual.status === "Concluída" || atual.status === "Cancelada") {
            return erroDeValidacao(res, 403, "Forbidden", "Demanda finalizada não pode ser editada");
        }
        // mesma ideia do validarEntrada: corpo que não é objeto vira vazio (e cai no "Status inválido")
        let corpo: Record<string, unknown> = {};
        if (req.body !== null && typeof req.body === "object" && !Array.isArray(req.body)) {
            corpo = req.body as Record<string, unknown>;
        }
        const status = corpo.status;
        if (typeof status !== "string" || !statusEditaveis.includes(status)) {
            return erroDeValidacao(res, 400, "Bad Request", "Status inválido");
        }
        const membro = usuario.perfil === "Membro da Equipe";
        // Um membro não pode enviar campos extras, mesmo que altere o HTML no navegador.
        if (membro && Object.keys(corpo).some(chave => chave !== "status")) {
            return erroDeValidacao(res, 403, "Forbidden", "Membro pode alterar apenas o status de demandas do projeto em que participa");
        }
        if (!membro && usuario.perfil !== "Administrador" && usuario.perfil !== "Líder de Projeto") {
            return erroDeValidacao(res, 403, "Forbidden", "Sem permissão para editar demandas");
        }
        // A regra do fluxo impede saltos de etapa e limita as transições do membro.
        if (!transicaoValida(atual.status, status, membro)) {
            return erroDeValidacao(res, 400, "Bad Request", "Transição de status não permitida");
        }
        if (membro && (status === "Em andamento" || status === "Em revisão") && atual.responsavelId === null) {
            return erroDeValidacao(res, 400, "Bad Request", "Demandas em andamento ou em revisão precisam de responsável");
        }
        if (status !== atual.status && status === "Em andamento" && membro && atual.prazoFinalizacao === null) {
            return erroDeValidacao(res, 400, "Bad Request", "Informe um prazo antes de iniciar a demanda");
        }
        let dados: Entrada | undefined;
        if (!membro) {
            const validacao = validarEntrada(corpo, atual.prazoFinalizacao);
            if (!validacao.valor) {
                return erroDeValidacao(res, 400, "Bad Request", validacao.mensagem!);
            }
            dados = validacao.valor;
            // O responsável é obrigatório nesses estados, mesmo sem mudar o status.
            // Atribuir alguém e avançar no mesmo envio continua permitido.
            if ((status === "Em andamento" || status === "Em revisão") && dados.responsavelId === null) {
                return erroDeValidacao(res, 400, "Bad Request", "Demandas em andamento ou em revisão precisam de responsável");
            }
            if (status !== atual.status && status === "Em andamento" && dados.prazoFinalizacao === null) {
                return erroDeValidacao(res, 400, "Bad Request", "Informe um prazo antes de iniciar a demanda");
            }
            if (!await projetoExiste(conn, dados.projetoId)) {
                return erroDeValidacao(res, 400, "Bad Request", "Projeto não encontrado ou inválido");
            }
            if (usuario.perfil === "Líder de Projeto" && !await participa(conn, usuario.id, dados.projetoId)) {
                return erroDeValidacao(res, 403, "Forbidden", "Sem permissão para o novo projeto");
            }
            if (dados.responsavelId !== null && !await participa(conn, dados.responsavelId, dados.projetoId)) {
                return erroDeValidacao(res, 400, "Bad Request", "Responsável deve participar do projeto");
            }
            // só consulta os feriados se o prazo mudou (o validarFeriado já responde o erro)
            if (dados.prazoFinalizacao !== atual.prazoFinalizacao && !await validarFeriado(res, dados.prazoFinalizacao)) {
                return;
            }
        }
        // O membro altera só o status; os demais enviam os campos do formulário completo.
        if (membro) {
            // status igual ao atual: não há nada para gravar
            if (status === atual.status) {
                return res.status(200).json(atual);
            }
            await conn.execute('UPDATE Demanda SET status_demanda = :status WHERE id_demanda = :id', { status, id });
        } else {
            // O trigger do script.sql atualiza data_ultima_atualizacao.
            await conn.execute(
                'UPDATE Demanda SET titulo_demanda = :titulo, descricao_demanda = :descricao, ' +
                'tipo_demanda = :tipo, prioridade_demanda = :prioridade, id_projeto = :projetoId, ' +
                'id_responsavel = :responsavelId, prazo_demanda = TO_DATE(:prazoFinalizacao, \'YYYY-MM-DD\'), ' +
                'status_demanda = :status WHERE id_demanda = :id',
                { ...dados!, status, id });
        }
        // Compara o valor anterior ao novo para registrar apenas o que realmente mudou.
        const alteracoes: Array<[string, string | number | null, string | number | null | undefined]> = [
            ["status", atual.status, status],
            ["responsavel", atual.responsavelId, dados?.responsavelId],
            ["prioridade", atual.prioridade, dados?.prioridade],
            ["prazo", atual.prazoFinalizacao, dados?.prazoFinalizacao],
            ["tipo", atual.tipo, dados?.tipo]
        ];
        // Historico aceita estes cinco campos no script.sql. Só gravamos os que mudaram.
        // UPDATE e INSERTs do histórico pertencem à mesma transação.
        for (const [campo, anterior, novo] of alteracoes) {
            // undefined = o membro não enviou esse campo; igual = não mudou
            if (novo === undefined || anterior === novo) {
                continue;
            }
            await conn.execute(
                'INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, id_demanda, id_usuario) ' +
                'VALUES (:campo, :anterior, :novo, :id, :usuarioId)',
                { campo, anterior: anterior === null ? null : String(anterior),
                  novo: novo === null ? null : String(novo), id, usuarioId: usuario.id });
        }
        const demanda = await buscarDemanda(conn, id);
        // Confirma demanda e histórico juntos; em caso de falha, o catch desfaz ambos.
        await conn.commit();
        return res.status(200).json(demanda);
    } catch (erro) {
        // Uma falha no UPDATE ou no histórico desfaz toda a edição; next envia o erro ao Express.
        if (conn) await conn.rollback();
        return next(erro);
    } finally {
        if (conn) await conn.close();
    }
});

export default router;
