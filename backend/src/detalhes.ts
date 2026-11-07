// Autor: Leonardo Varela Vacari

// Rotas da tela:
// GET /demandas/:id -> Busca uma demanda pelo id no Oracle. Respostas: 200 (demanda), 400 (id inválido), 404 (não existe), 500 (falha no banco).
// GET /demandas/:id/comentarios -> Retorna todos os comentários vinculados a aquela demanda (200) / lista vazia [] e (404) caso a demanda não exista.
// POST /demandas/:id/comentarios -> Faz um comentário verificando se a demanda existe (404), se o usuário existe (404) e verficando se os campos.
// foram informados corretamente (400)

import { Router, Request, Response, NextFunction } from "express";
import oracledb from "oracledb";

import { getConn } from "./db";
import { exigirLogin } from "./autenticacao";

const router = Router()

// Devolve os erros com o código HTTP informado e o JSON padronizado.
function erroDeValidacao(res: Response, status: number, erro: string, mensagem: string) {
    return res.status(status).json({
        status,
        erro,
        mensagem
    });
}

router.get("/demandas/:id", exigirLogin, async (req: Request, res: Response, next: NextFunction) => {
    const demandaId = Number(req.params.id);

    if (!Number.isInteger(demandaId) || demandaId <= 0) {
        return erroDeValidacao(res, 400, "Bad Request", "ID deve ser um número inteiro positivo");
    }

    // Declarada fora do try para o finally conseguir fechá-la.
    let conn;
    // AS renomeia a coluna do banco para o nome que o front espera.
    // As aspas duplas preservam maiúsculas/minúsculas: sem elas o Oracle devolveria tudo em MAIÚSCULO.
    // TO_CHAR devolve as datas já como texto no formato ISO (AAAA-MM-DDTHH:MM:SS).
    // Sem ele o driver converteria para Date do JS e o JSON sairia em UTC ("...000Z"),
    // podendo deslocar o horário e mudar o formato que o front recebe
    try {
        // Pega uma conexão já aberta do pool. Precisa ser devolvida no finally.
        conn = await getConn();

        const sqlBuscarDeamanda = `SELECT 
                id_demanda            AS "id",
                titulo_demanda        AS "titulo",
                descricao_demanda     AS "descricao",
                tipo_demanda          AS "tipo",
                prioridade_demanda    AS "prioridade",
                status_demanda        AS "status",
                id_projeto            AS "projetoId",
                id_responsavel        AS "responsavelId",
                TO_CHAR(data_criacao_demanda,    'YYYY-MM-DD"T"HH24:MI:SS') AS "dataCriacao",
                TO_CHAR(data_ultima_atualizacao, 'YYYY-MM-DD"T"HH24:MI:SS') AS "dataAtualizacao",
                TO_CHAR(prazo_demanda,           'YYYY-MM-DD')              AS "prazoFinalizacao",
                TO_CHAR(data_conclusao_demanda,  'YYYY-MM-DD"T"HH24:MI:SS') AS "dataConclusao"
            FROM Demanda
            WHERE id_demanda = :id`

        const resultado = await conn.execute(sqlBuscarDeamanda, { id: demandaId } );

        // rows vem vazio quando nenhuma demanda tem esse id.
        if (!resultado.rows || resultado.rows.length === 0) {
            return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        }
        // id é chave primária, então há no máximo 1 linha
        return res.status(200).json(resultado.rows[0]);
    } catch (erro) {
        // Falha inesperada (banco fora do ar, SQL inválido), passa erro ao handler do index.ts,
        // que responde 500.
        return next(erro);
    } finally {
        // Roda sempre (sucesso, 404 ou erro) e devolve a conexão ao pool.
        // Sem isso o pool esgota e o servidor deixa de responder.
        if (conn) await conn.close();
    }
});

router.get("/demandas/:id/comentarios", exigirLogin, async (req:Request, res:Response, next:NextFunction) => {
    const demandaId = Number(req.params.id);

    if (!Number.isInteger(demandaId) || demandaId <= 0) {
        return erroDeValidacao(res, 400, "Bad Request", "ID deve ser um número inteiro positivo");
    }

    let conn;
    try {
        conn = await getConn();
        
        const sqlBuscarDemanda = `SELECT 
                id_demanda
            FROM Demanda
            WHERE id_demanda = :id`

        const resultadoDemanda = await conn.execute(sqlBuscarDemanda, { id: demandaId } );

        if (!resultadoDemanda.rows || resultadoDemanda.rows.length === 0) {
            return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        }
        
        const sqlBuscarComentario = `SELECT 
                id_comentario           AS "id",
                texto_comentario        AS "comentario",
                TO_CHAR(data_hora_comentario,    'YYYY-MM-DD"T"HH24:MI:SS') AS "data",
                id_usuario              AS "usuario",
                id_demanda              AS "demanda"
            FROM Comentario
            WHERE id_demanda = :id`

        const resultadoComentario = await conn.execute(sqlBuscarComentario, { id: demandaId } );

        // execute() devolve um objeto de resultado, não só os dados: além das linhas ele traz
        // metadados da execução (metaData com o nome das colunas, rowsAffected etc.).
        // Por isso envia apenas .rows, que é o array com os comentários. Se a demanda não tiver
        // nenhum, rows é [] e a resposta é 200 com lista vazia (a demanda existe, só não tem comentários).
        return res.status(200).json(resultadoComentario.rows);
    } catch (erro) {
        return next (erro);
    } finally {
        if (conn) await conn.close();
    }
});

router.post("/demandas/:id/comentarios", exigirLogin, async (req:Request, res:Response, next:NextFunction) => {
    const demandaId = Number(req.params.id);

    if (!Number.isInteger(demandaId) || demandaId <= 0) {
        return erroDeValidacao(res, 400, "Bad Request", "ID deve ser um número inteiro positivo");
    }

    let conn;
    try {
        conn = await getConn();

        const sqlBuscarDemanda = `SELECT 
                id_demanda
            FROM Demanda
            WHERE id_demanda = :id`
        
        const resultadoDemanda = await conn.execute(sqlBuscarDemanda, { id: demandaId } );

        if (!resultadoDemanda.rows || resultadoDemanda.rows.length === 0) {
            return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        }
        
        // o || {} troca por um objeto vazio, faz ele cair no 400 abaixo em vez de derrubar a rota com 500
        const {usuarioId, texto} = req.body || {}; // Pega apenas o usuarioId e texto pois id da demanda vem no parâmetro, id do comentário e data/hora são gerados automaticamente
        
        if (!usuarioId && !texto) {
            return erroDeValidacao(res, 400, "Bad Request", "Usuário e texto não informados");
        }
        
        if (!usuarioId) {
            return erroDeValidacao(res, 400, "Bad Request", "Usuário não informado");
        }
        
        if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
            return erroDeValidacao(res, 400, "Bad Request", "ID do usuário deve ser um número inteiro positivo");
        }
        
        const sqlBuscarUsuario = `SELECT 
                id_usuario 
            FROM Usuario
            WHERE id_usuario = :usuarioID`

        const resultadoUsuario = await conn.execute(sqlBuscarUsuario, { usuarioId: usuarioId } );

        if (!resultadoUsuario.rows || resultadoUsuario.rows.length === 0) {
            return erroDeValidacao(res, 404, "Not Found", "Usuário não encontrado");
        }
        
        if (!texto) {
            return erroDeValidacao(res, 400, "Bad Request", "Texto não informado");
        }
        
        // Verifica se texto é string
        if (typeof texto !== "string") {
            return erroDeValidacao(res, 400, "Bad Request", "Comentário deve ser texto");
        }

        // Verificação se o comentário atinge as limitações de tamanho
        if (texto.trim().length < 20 || texto.trim().length > 300) {
            return erroDeValidacao(res, 400, "Bad Request", "Comentário não está dentro do limite de tamanho [20 - 300]");
        }
        
        const sqlInserirComentario = `INSERT INTO 
                Comentario (texto_comentario, id_usuario, id_demanda)
            VALUES (:texto, :usuarioId, :demandaId)
            RETURNING id_comentario INTO :idGerado`

        const resultadoInsert = await conn.execute(sqlInserirComentario,
            {
                texto: texto.trim(),
                usuarioId: usuarioId,
                demandaId: demandaId,
                idGerado: {type: oracledb.NUMBER, dir: oracledb.BIND_OUT}
            }, 
            {autoCommit:true}
        );

        const idGerado = (resultadoInsert.outBinds as { idGerado: number[] }).idGerado[0];

        const sqlBuscarComentario = `SELECT 
                id_comentario    AS "id",
                texto_comentario AS "comentario",
                TO_CHAR(data_hora_comentario, 'YYYY-MM-DD"T"HH24:MI:SS') AS "data",
                id_usuario       AS "usuario",
                id_demanda       AS "demanda"
            FROM Comentario
            WHERE id_comentario = :id`

        const resultadoComentario = await conn.execute(sqlBuscarComentario, { id: idGerado } );

        return res.status(201).json(resultadoComentario.rows![0]);

    } catch (erro) {
        return next(erro);
    } finally {
        if (conn) await conn.close();
    }
});
    
    export default router;