// Autor: Arthur De Souza

// Rota da tela de listagem de demandas:
// GET /demandas -> lista as demandas (200), com filtros, busca e ordenação opcionais pela query string:
// ?status=Aberta  ?prioridade=Alta  ?tipo=Defeito  ?projetoId=1  ?responsavelId=4
// ?busca=disco (procura no título e na descrição)
// ?ordenar=titulo|dataCriacao|prazoFinalizacao  &direcao=asc|desc
// Valor inválido em algum parâmetro -> 400
// Sem login -> 401. Cada perfil só enxerga o que pode: Administrador vê todas; Líder e Membro só as dos projetos em que participam

import { Router, Request, Response } from "express";
import { StatusDemanda, PrioridadeDemanda, TipoDemanda } from "./dados"; // so os tipos: os dados agora vem do banco
import { exigirLogin, podeAcessarDemanda, UsuarioLogado } from "./autenticacao";
import { getConn } from "./db";

const router = Router();

// Valores aceitos em cada filtro (os mesmos definidos em dados.ts).
const statusValidos: StatusDemanda[] = ["Aberta", "Em andamento", "Em revisão", "Concluída", "Cancelada"];
const prioridadesValidas: PrioridadeDemanda[] = ["Crítica", "Alta", "Média", "Baixa"];
const tiposValidos: TipoDemanda[] = ["Tarefa", "Defeito", "Melhoria", "Documentação"];
const camposOrdenaveis = ["titulo", "dataCriacao", "prazoFinalizacao"] as const;

// Formato de cada linha que o SELECT devolve (os nomes vem dos AS "..." do SQL)
interface DemandaLista {
    id: number;
    titulo: string;
    descricao: string;
    tipo: string;
    prioridade: string;
    status: string;
    projetoId: number;
    projetoNome: string;
    responsavelId: number | null;
    responsavelNome: string | null;
    dataCriacao: string;
    dataAtualizacao: string;
    prazoFinalizacao: string | null;
    dataConclusao: string | null;
}

// Devolve os erros com o código HTTP informado e o JSON padronizado.
function erroDeValidacao(res: Response, status: number, erro: string, mensagem: string) {
    return res.status(status).json({
        status,
        erro,
        mensagem
    });
}

// Deixa o texto minúsculo, sem acentos e com hífen virando espaço:
// "Média" e "media" ficam iguais, "Documentação" casa com "documentacao" e "em-andamento" casa com "Em andamento"
// (os links do dashboard usam esse formato com hífen).
function normalizar(texto: string): string {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/-/g, " ")
        .toLowerCase();
}

// Igual ao normalizar, mas sem mexer nos hífens (na busca o hífen faz parte do que a pessoa digitou).
function semAcento(texto: string): string {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// Procura o valor digitado entre os valores válidos e devolve o valor oficial (ou undefined se não existir).
function acharValido<T extends string>(valor: string, validos: readonly T[]): T | undefined {
    return validos.find((item) => normalizar(item) === normalizar(valor));
}

// Converte o texto em id (inteiro positivo). Devolve null se não for um id válido.
function lerId(valor: string): number | null {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero > 0 ? numero : null;
}

router.get("/demandas", exigirLogin, async (req: Request, res: Response) => {
    // Cada parâmetro precisa ser um texto único: "?status=A&status=B" chegaria como lista e é recusado.
    const nomes = ["status", "prioridade", "tipo", "projetoId", "responsavelId", "busca", "ordenar", "direcao"];
    for (const nome of nomes) {
        const valor = req.query[nome];
        if (valor !== undefined && typeof valor !== "string") {
            return erroDeValidacao(res, 400, "Bad Request", `O parâmetro ${nome} deve ser informado uma única vez, como texto`);
        }
    }

    // Lê o parâmetro como texto; ausente ou vazio vira "" (= sem filtro).
    const ler = (nome: string): string => {
        const valor = req.query[nome];
        return typeof valor === "string" ? valor.trim() : "";
    };

    // O WHERE é montado aos poucos: cada filtro acrescenta uma condição e o valor dele em binds.
    // Os valores nunca entram no texto do SQL (só como :nome), o que impede SQL injection.
    const condicoes: string[] = ["1 = 1"];
    const binds: Record<string, string | number> = {};

    // Filtros por valor fixo: se o valor não existir, 400.
    const statusTexto = ler("status");
    if (statusTexto !== "") {
        const status = acharValido(statusTexto, statusValidos);
        if (!status) {
            return erroDeValidacao(res, 400, "Bad Request", "Status deve ser Aberta, Em andamento, Em revisão, Concluída ou Cancelada");
        }
        condicoes.push("d.status_demanda = :status");
        binds.status = status;
    }

    const prioridadeTexto = ler("prioridade");
    if (prioridadeTexto !== "") {
        const prioridade = acharValido(prioridadeTexto, prioridadesValidas);
        if (!prioridade) {
            return erroDeValidacao(res, 400, "Bad Request", "Prioridade deve ser Crítica, Alta, Média ou Baixa");
        }
        condicoes.push("d.prioridade_demanda = :prioridade");
        binds.prioridade = prioridade;
    }

    const tipoTexto = ler("tipo");
    if (tipoTexto !== "") {
        const tipo = acharValido(tipoTexto, tiposValidos);
        if (!tipo) {
            return erroDeValidacao(res, 400, "Bad Request", "Tipo deve ser Tarefa, Defeito, Melhoria ou Documentação");
        }
        condicoes.push("d.tipo_demanda = :tipo");
        binds.tipo = tipo;
    }

    // Filtros por id (projeto e responsável).
    const projetoTexto = ler("projetoId");
    if (projetoTexto !== "") {
        const projetoId = lerId(projetoTexto);
        if (projetoId === null) {
            return erroDeValidacao(res, 400, "Bad Request", "projetoId deve ser um número inteiro positivo");
        }
        condicoes.push("d.id_projeto = :projetoId");
        binds.projetoId = projetoId;
    }

    const responsavelTexto = ler("responsavelId");
    if (responsavelTexto !== "") {
        const responsavelId = lerId(responsavelTexto);
        if (responsavelId === null) {
            return erroDeValidacao(res, 400, "Bad Request", "responsavelId deve ser um número inteiro positivo");
        }
        condicoes.push("d.id_responsavel = :responsavelId");
        binds.responsavelId = responsavelId;
    }

    // Busca textual no título e na descrição, sem diferenciar maiúsculas nem acentos.
    // CONVERT(..., 'US7ASCII') tira os acentos no Oracle; INSTR (e não LIKE) evita tratar % e _ como curinga.
    const busca = ler("busca");
    if (busca !== "") {
        condicoes.push(
            "(INSTR(LOWER(CONVERT(d.titulo_demanda, 'US7ASCII')), :busca) > 0 " +
            "OR INSTR(LOWER(CONVERT(d.descricao_demanda, 'US7ASCII')), :busca) > 0)"
        );
        binds.busca = semAcento(busca);
    }

    // Ordenação: sem "ordenar" mantém a ordem original (por id).
    // O texto do ORDER BY sai de opções fixas daqui, nunca do que o navegador mandou.
    let ordem = "d.id_demanda ASC";
    const ordenarTexto = ler("ordenar");
    if (ordenarTexto !== "") {
        const campo = camposOrdenaveis.find((item) => item === ordenarTexto);
        if (!campo) {
            return erroDeValidacao(res, 400, "Bad Request", "ordenar deve ser titulo, dataCriacao ou prazoFinalizacao");
        }
        const direcaoTexto = ler("direcao").toLowerCase();
        if (direcaoTexto !== "" && direcaoTexto !== "asc" && direcaoTexto !== "desc") {
            return erroDeValidacao(res, 400, "Bad Request", "direcao deve ser asc ou desc");
        }
        const direcao = direcaoTexto === "desc" ? "DESC" : "ASC";

        if (campo === "titulo") {
            // BINARY_AI = ordem alfabética sem diferenciar maiúsculas nem acentos
            ordem = `NLSSORT(d.titulo_demanda, 'NLS_SORT=BINARY_AI') ${direcao}, d.id_demanda ASC`;
        } else if (campo === "dataCriacao") {
            ordem = `d.data_criacao_demanda ${direcao}, d.id_demanda ASC`;
        } else {
            // Demandas sem prazo (NULL) vão sempre para o fim, tanto em asc quanto em desc.
            ordem = `d.prazo_demanda ${direcao} NULLS LAST, d.id_demanda ASC`;
        }
    }

    // declarada fora do try para o finally conseguir fechar
    let conn;
    try {
        conn = await getConn();
        // TO_CHAR devolve as datas como texto (AAAA-MM-DD e AAAA-MM-DDTHH:MI:SS), o mesmo formato de antes.
        // AS "nome" com aspas: sem elas o Oracle devolveria as colunas em MAIUSCULO.
        const resultado = await conn.execute<DemandaLista>(
            `
            SELECT d.id_demanda AS "id",
                   d.titulo_demanda AS "titulo",
                   d.descricao_demanda AS "descricao",
                   d.tipo_demanda AS "tipo",
                   d.prioridade_demanda AS "prioridade",
                   d.status_demanda AS "status",
                   d.id_projeto AS "projetoId",
                   p.nome_projeto AS "projetoNome",
                   d.id_responsavel AS "responsavelId",
                   u.nome_usuario AS "responsavelNome",
                   TO_CHAR(d.data_criacao_demanda, 'YYYY-MM-DD"T"HH24:MI:SS') AS "dataCriacao",
                   TO_CHAR(d.data_ultima_atualizacao, 'YYYY-MM-DD"T"HH24:MI:SS') AS "dataAtualizacao",
                   TO_CHAR(d.prazo_demanda, 'YYYY-MM-DD') AS "prazoFinalizacao",
                   TO_CHAR(d.data_conclusao_demanda, 'YYYY-MM-DD"T"HH24:MI:SS') AS "dataConclusao"
            FROM Demanda d
            JOIN Projeto p ON p.id_projeto = d.id_projeto
            LEFT JOIN Usuario u ON u.id_usuario = d.id_responsavel
            WHERE ${condicoes.join(" AND ")}
            ORDER BY ${ordem}
            `, binds
        );
        const linhas = resultado.rows ?? [];

        // Filtro por perfil, com a função do autenticacao.ts: ela devolve true sempre para o Administrador
        // e, para Líder e Membro, só se participam do projeto da demanda.
        // O for mantém a ordem do ORDER BY (e usa a mesma conexão, sem abrir outra por demanda).
        const usuario = res.locals.usuario as UsuarioLogado;
        const permitidas: DemandaLista[] = [];
        for (const linha of linhas) {
            if (await podeAcessarDemanda(conn, usuario, linha.id)) {
                permitidas.push(linha);
            }
        }

        // Lista vazia também é sucesso: nenhuma demanda bateu com os filtros.
        return res.status(200).json(permitidas);
    } catch (erro) {
        // falha inesperada (ex.: banco fora do ar): mostra no terminal o que quebrou e responde 500
        console.error(erro);
        return erroDeValidacao(res, 500, "Internal Server Error", "Erro interno do servidor");
    } finally {
        // roda sempre e devolve a conexao ao pool
        if (conn) await conn.close();
    }
});

export default router;