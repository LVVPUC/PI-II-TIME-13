// Autor: Felipe Piva Silva - 26006616

// Rotas das telas de cadastro e edição (todas exigem login):
// GET  /projetos              -> projetos disponíveis
// GET  /projetos/:id/usuarios -> participantes do projeto
// POST /demandas              -> cadastro da demanda
// GET  /demandas/:id          -> dados e permissão de edição
// PUT  /demandas/:id          -> edição e registro do histórico

import { Router, Request, Response, NextFunction } from "express";
import oracledb from "oracledb";

import { getConn } from "./db";
import { exigirLogin } from "./autenticacao";

// Tipos e valores aceitos
const router = Router();

type UsuarioLogado = { id: number; perfil: string };
type Entrada = {
    titulo: string; descricao: string; tipo: string; prioridade: string;
    projetoId: number; responsavelId: number | null; prazoFinalizacao: string | null;
};
type DemandaBanco = Entrada & {
    id: number; status: string; dataCriacao: string; dataAtualizacao: string; dataConclusao: string | null;
};

const tiposValidos = ["Tarefa", "Defeito", "Melhoria", "Documentação"];
const prioridadesValidas = ["Crítica", "Alta", "Média", "Baixa"];
const statusEditaveis = ["Aberta", "Em andamento", "Em revisão"];

// Consulta base da demanda
// TO_CHAR preserva as datas no formato esperado pelo frontend.
const sqlDemanda =
    'SELECT id_demanda AS "id", titulo_demanda AS "titulo", descricao_demanda AS "descricao", ' +
    'tipo_demanda AS "tipo", prioridade_demanda AS "prioridade", status_demanda AS "status", ' +
    'id_projeto AS "projetoId", id_responsavel AS "responsavelId", ' +
    'TO_CHAR(data_criacao_demanda, \'YYYY-MM-DD"T"HH24:MI:SS\') AS "dataCriacao", ' +
    'TO_CHAR(data_ultima_atualizacao, \'YYYY-MM-DD"T"HH24:MI:SS\') AS "dataAtualizacao", ' +
    'TO_CHAR(prazo_demanda, \'YYYY-MM-DD\') AS "prazoFinalizacao", ' +
    'TO_CHAR(data_conclusao_demanda, \'YYYY-MM-DD"T"HH24:MI:SS\') AS "dataConclusao" ' +
    'FROM Demanda WHERE id_demanda = :id';

// Respostas e dados da sessão
function erroDeValidacao(res: Response, status: number, erro: string, mensagem: string) {
    return res.status(status).json({ status, erro, mensagem });
}

function idValido(valor: unknown): valor is number {
    return typeof valor === "number" && Number.isSafeInteger(valor) && valor > 0;
}

function usuarioLogado(res: Response): UsuarioLogado {
    return res.locals.usuario as UsuarioLogado;
}
// Datas e feriados
function dataValida(valor: string): boolean {
    // A expressão confere o formato; a conversão detecta datas impossíveis, como 31/02.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
    const data = new Date(valor + "T00:00:00.000Z");
    return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

// A comparação de prazos usa o fuso de São Paulo.
function hojeEmSaoPaulo(): string {
    return new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
}


// A API valida o feriado mesmo quando a requisição não vem do formulário.
async function ehFeriadoNacional(data: string): Promise<boolean> {
    const ano = data.slice(0, 4);
    const resposta = await fetch(`https://brasilapi.com.br/api/feriados/v1/${ano}`, {
        signal: AbortSignal.timeout(5000)
    });
    if (!resposta.ok) throw new Error("Falha na consulta dos feriados nacionais");
    const feriados: unknown = await resposta.json();
    if (!Array.isArray(feriados)) throw new Error("Resposta inválida da API de feriados");
    return feriados.some((feriado: unknown) =>
        feriado !== null && typeof feriado === "object" && "date" in feriado && feriado.date === data
    );
}


async function validarFeriado(res: Response, prazo: string | null): Promise<boolean> {
    if (prazo === null) return true;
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

// Validação dos dados recebidos no POST e no PUT
function validarEntrada(corpo: unknown, prazoAnterior: string | null = null): { valor?: Entrada; mensagem?: string } {
    const entrada: Record<string, unknown> = corpo !== null && typeof corpo === "object" && !Array.isArray(corpo)
        ? corpo as Record<string, unknown> : {};
    const { titulo, descricao, tipo, prioridade, projetoId, responsavelId, prazoFinalizacao } = entrada;
    if (typeof titulo !== "string" || !titulo.trim()) return { mensagem: "Título é um campo obrigatório" };
    if (titulo.trim().length < 5 || titulo.trim().length > 50) return { mensagem: "Título deve ter entre 5 e 50 caracteres" };
    if (typeof descricao !== "string" || !descricao.trim()) return { mensagem: "Descrição é um campo obrigatório" };
    if (descricao.trim().length < 10 || descricao.trim().length > 200) return { mensagem: "Descrição deve ter entre 10 e 200 caracteres" };
    if (typeof tipo !== "string" || !tiposValidos.includes(tipo)) return { mensagem: "Tipo deve ser Tarefa, Defeito, Melhoria ou Documentação" };
    if (typeof prioridade !== "string" || !prioridadesValidas.includes(prioridade)) return { mensagem: "Prioridade deve ser Crítica, Alta, Média ou Baixa" };
    if (!idValido(projetoId)) return { mensagem: "Projeto não encontrado ou inválido" };
    if (responsavelId !== undefined && responsavelId !== null && responsavelId !== "" && !idValido(responsavelId)) {
        return { mensagem: "Responsável não encontrado ou inválido" };
    }
    let prazo: string | null = null;
    if (prazoFinalizacao !== undefined && prazoFinalizacao !== null && prazoFinalizacao !== "") {
        if (typeof prazoFinalizacao !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(prazoFinalizacao)) {
            return { mensagem: "Prazo de finalização deve estar no formato AAAA-MM-DD" };
        }
        if (!dataValida(prazoFinalizacao)) return { mensagem: "Prazo de finalização deve ser uma data válida" };
        // Na edição, um prazo já vencido pode continuar igual; um novo prazo não pode estar no passado.
        if (prazoFinalizacao !== prazoAnterior && prazoFinalizacao < hojeEmSaoPaulo()) {
            return { mensagem: "Prazo de finalização não pode estar no passado" };
        }
        prazo = prazoFinalizacao;
    }
    return { valor: { titulo: titulo.trim(), descricao: descricao.trim(), tipo, prioridade, projetoId,
        responsavelId: idValido(responsavelId) ? responsavelId : null, prazoFinalizacao: prazo } };
}

// Consultas auxiliares ao banco
async function participa(conn: oracledb.Connection, usuarioId: number, projetoId: number): Promise<boolean> {
    const resultado = await conn.execute('SELECT 1 FROM Participa WHERE id_usuario = :usuarioId AND id_projeto = :projetoId',
        { usuarioId, projetoId });
    return !!resultado.rows?.length;
}

async function projetoExiste(conn: oracledb.Connection, projetoId: number): Promise<boolean> {
    const resultado = await conn.execute('SELECT 1 FROM Projeto WHERE id_projeto = :id', { id: projetoId });
    return !!resultado.rows?.length;
}

async function buscarDemanda(conn: oracledb.Connection, id: number): Promise<DemandaBanco | undefined> {
    const resultado = await conn.execute<DemandaBanco>(sqlDemanda, { id });
    return resultado.rows?.[0];
}

// Regras de transição de status
function transicaoValida(atual: string, proximo: string, membro: boolean): boolean {
    if (atual === proximo) return true;
    if (atual === "Aberta" && proximo === "Em andamento") return true;
    if (atual === "Em andamento" && proximo === "Em revisão") return true;
    return !membro && atual === "Em revisão" && proximo === "Em andamento";
}

// Consulta de projetos e participantes
// Administradores veem todos os projetos; os demais veem os seus vínculos.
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


// Apenas quem pode atribuir demandas recebe os participantes do projeto.
router.get("/projetos/:id/usuarios", exigirLogin, async (req: Request, res: Response, next: NextFunction) => {
    const projetoId = Number(req.params.id);
    if (!idValido(projetoId)) return erroDeValidacao(res, 400, "Bad Request", "ID do projeto inválido");
    const usuario = usuarioLogado(res);
    if (usuario.perfil !== "Administrador" && usuario.perfil !== "Líder de Projeto") {
        return erroDeValidacao(res, 403, "Forbidden", "Sem permissão para atribuir responsáveis");
    }
    let conn;
    try {
        conn = await getConn();
        if (!await projetoExiste(conn, projetoId)) return erroDeValidacao(res, 404, "Not Found", "Projeto não encontrado");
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

// Cadastro de demanda
router.post("/demandas", exigirLogin, async (req: Request, res: Response, next: NextFunction) => {
    const usuario = usuarioLogado(res);
    // O frontend também bloqueia o formulário, mas a permissão precisa ser conferida na API.
    if (usuario.perfil !== "Administrador" && usuario.perfil !== "Líder de Projeto") {
        return erroDeValidacao(res, 403, "Forbidden", "Sem permissão para criar demandas");
    }
    // A API valida novamente o formulário: uma requisição direta pode ignorar o JavaScript da tela.
    const validacao = validarEntrada(req.body);
    if (!validacao.valor) return erroDeValidacao(res, 400, "Bad Request", validacao.mensagem!);
    const dados = validacao.valor;
    // Prazo é opcional; quando informado, consulta a API externa antes de gravar.
    if (!await validarFeriado(res, dados.prazoFinalizacao)) return;
    let conn;
    try {
        conn = await getConn();
        if (!await projetoExiste(conn, dados.projetoId)) return erroDeValidacao(res, 400, "Bad Request", "Projeto não encontrado ou inválido");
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

// Consulta da demanda e da permissão de edição
// "nenhuma" = leitura, "status" = somente status, "completa" = todos os campos.
router.get("/demandas/:id", exigirLogin, async (req: Request, res: Response, next: NextFunction) => {
    const id = Number(req.params.id);
    if (!idValido(id)) return erroDeValidacao(res, 400, "Bad Request", "ID deve ser um número inteiro positivo");
    const usuario = usuarioLogado(res);
    let conn;
    try {
        conn = await getConn();
        const demanda = await buscarDemanda(conn, id);
        if (!demanda) return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        const vinculado = await participa(conn, usuario.id, demanda.projetoId);
        const membroResponsavel = usuario.perfil === "Membro da Equipe" && demanda.responsavelId === usuario.id;
        if (usuario.perfil !== "Administrador" && !vinculado && !membroResponsavel) {
            return erroDeValidacao(res, 403, "Forbidden", "Sem permissão para visualizar esta demanda");
        }
        let permissao = "nenhuma";
        if (demanda.status !== "Concluída" && demanda.status !== "Cancelada") {
            if (usuario.perfil === "Administrador" || (usuario.perfil === "Líder de Projeto" && vinculado)) permissao = "completa";
            else if (membroResponsavel &&
                (demanda.status === "Aberta" || demanda.status === "Em andamento")) permissao = "status";
        }
        return res.status(200).json({ ...demanda, permissaoEdicao: permissao });
    } catch (erro) {
        return next(erro);
    } finally {
        if (conn) await conn.close();
    }
});

// Edição da demanda e registro do histórico
// Administrador e líder editam todos os campos; o membro responsável edita apenas o status.
router.put("/demandas/:id", exigirLogin, async (req: Request, res: Response, next: NextFunction) => {
    const id = Number(req.params.id);
    if (!idValido(id)) return erroDeValidacao(res, 400, "Bad Request", "ID deve ser um número inteiro positivo");
    const usuario = usuarioLogado(res);
    let conn;
    try {
        conn = await getConn();
        // Bloqueia a demanda até terminar a atualização e o histórico, evitando duas
        // edições simultâneas calcularem permissões e alterações sobre dados antigos.
        const bloqueio = await conn.execute(
            'SELECT id_demanda FROM Demanda WHERE id_demanda = :id FOR UPDATE', { id });
        if (!bloqueio.rows?.length) return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        const atual = await buscarDemanda(conn, id);
        if (!atual) return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        // Primeiro verifica o projeto atual: não basta conhecer o ID de outra demanda.
        const vinculado = await participa(conn, usuario.id, atual.projetoId);
        const membroResponsavel = usuario.perfil === "Membro da Equipe" && atual.responsavelId === usuario.id;
        if (usuario.perfil !== "Administrador" && !vinculado && !membroResponsavel) {
            return erroDeValidacao(res, 403, "Forbidden", "Sem permissão para esta demanda");
        }
        if (atual.status === "Concluída" || atual.status === "Cancelada") {
            return erroDeValidacao(res, 403, "Forbidden", "Demanda finalizada não pode ser editada");
        }
        const corpo = req.body !== null && typeof req.body === "object" && !Array.isArray(req.body)
            ? req.body as Record<string, unknown> : {};
        const status = corpo.status;
        if (typeof status !== "string" || !statusEditaveis.includes(status)) {
            return erroDeValidacao(res, 400, "Bad Request", "Status inválido");
        }
        const membro = usuario.perfil === "Membro da Equipe";
        // Um membro não pode enviar campos extras, mesmo que altere o HTML no navegador.
        if (membro && (atual.responsavelId !== usuario.id || Object.keys(corpo).some(chave => chave !== "status"))) {
            return erroDeValidacao(res, 403, "Forbidden", "Membro pode alterar apenas o status de demandas atribuídas a ele");
        }
        if (!membro && usuario.perfil !== "Administrador" && usuario.perfil !== "Líder de Projeto") {
            return erroDeValidacao(res, 403, "Forbidden", "Sem permissão para editar demandas");
        }
        // A regra do fluxo impede saltos de etapa e limita as transições do membro.
        if (!transicaoValida(atual.status, status, membro)) {
            return erroDeValidacao(res, 400, "Bad Request", "Transição de status não permitida");
        }
        let dados: Entrada | undefined;
        if (!membro) {
            const validacao = validarEntrada(corpo, atual.prazoFinalizacao);
            if (!validacao.valor) return erroDeValidacao(res, 400, "Bad Request", validacao.mensagem!);
            dados = validacao.valor;
            // Demandas em andamento ou em revisão devem manter um responsável,
            // inclusive quando só outros campos são editados.
            if ((status === "Em andamento" || status === "Em revisão") && dados.responsavelId === null) {
                return erroDeValidacao(res, 400, "Bad Request", "Demandas em andamento ou em revisão precisam de responsável");
            }
            if (!await projetoExiste(conn, dados.projetoId)) return erroDeValidacao(res, 400, "Bad Request", "Projeto não encontrado ou inválido");
            if (usuario.perfil === "Líder de Projeto" && !await participa(conn, usuario.id, dados.projetoId)) {
                return erroDeValidacao(res, 403, "Forbidden", "Sem permissão para o novo projeto");
            }
            if (dados.responsavelId !== null && !await participa(conn, dados.responsavelId, dados.projetoId)) {
                return erroDeValidacao(res, 400, "Bad Request", "Responsável deve participar do projeto");
            }
            if (dados.prazoFinalizacao !== atual.prazoFinalizacao &&
                !await validarFeriado(res, dados.prazoFinalizacao)) return;
        }
        // O membro altera só o status; os demais enviam os campos do formulário completo.
        if (membro) {
            if (status === atual.status) return res.status(200).json(atual);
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
            if (novo === undefined || anterior === novo) continue;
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
