// Autor: Leonardo Varela Vacari

// Rotas da tela (todas exigem login):
// GET  /demandas/:id             -> Busca a demanda.               Respostas: 200, 400, 401, 403, 404, 500
// GET  /demandas/:id/comentarios -> Lista os comentários.          Respostas: 200, 400, 401, 403, 404, 500
// GET  /demandas/:id/historico   -> Lista o histórico de alterações. Respostas: 200, 400, 401, 403, 404, 500
// POST /demandas/:id/comentarios -> Cria um comentário.            Respostas: 201, 400, 401, 403, 404, 500
// PUT  /demandas/:id/concluir    -> Conclui a demanda.             Respostas: 204, 400, 401, 403, 404, 409, 500
// PUT  /demandas/:id/cancelar    -> Cancela a demanda.             Respostas: 204, 400, 401, 403, 404, 409, 500

import { Router, Request, Response, NextFunction } from "express";
import oracledb from "oracledb";

import { getConn } from "./db";
import { exigirLogin, exigirAdminOuLider, podeAcessarDemanda } from "./autenticacao";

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
        
        // LEFT JOIN em Usuario pois id_responsavel pode ser NULL (demanda sem responsável);
        // com INNER JOIN essa demanda sumiria do resultado
        const sqlBuscarDemanda = `SELECT 
                d.id_demanda            AS "id",
                d.titulo_demanda        AS "titulo",
                d.descricao_demanda     AS "descricao",
                d.tipo_demanda          AS "tipo",
                d.prioridade_demanda    AS "prioridade",
                d.status_demanda        AS "status",
                p.nome_projeto          AS "nome_projeto",
                u.nome_usuario          AS "nome_responsavel",
                TO_CHAR(d.data_criacao_demanda,    'YYYY-MM-DD"T"HH24:MI:SS') AS "dataCriacao",
                TO_CHAR(d.data_ultima_atualizacao, 'YYYY-MM-DD"T"HH24:MI:SS') AS "dataAtualizacao",
                TO_CHAR(d.prazo_demanda,           'YYYY-MM-DD')              AS "prazoFinalizacao",
                TO_CHAR(d.data_conclusao_demanda,  'YYYY-MM-DD"T"HH24:MI:SS') AS "dataConclusao"
            FROM Demanda d
            INNER JOIN 
                Projeto p ON d.id_projeto = p.id_projeto
            LEFT JOIN
                Usuario u ON d.id_responsavel = u.id_usuario
            WHERE d.id_demanda = :id`

        const resultado = await conn.execute(sqlBuscarDemanda, { id: demandaId } );

        // rows vem vazio quando nenhuma demanda tem esse id.
        if (!resultado.rows || resultado.rows.length === 0) {
            return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        }

        // Administrador acessa qualquer demanda; Líder e Membro só as dos projetos em que participam
        const temAcesso = await podeAcessarDemanda(conn, res.locals.usuario, demandaId);
        if (!temAcesso) {
            return erroDeValidacao(res, 403, "Forbidden", "Você não tem acesso a essa demanda");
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

        // Administrador acessa qualquer demanda; Líder e Membro só as dos projetos em que participam
        const temAcesso = await podeAcessarDemanda(conn, res.locals.usuario, demandaId);
        if (!temAcesso) {
            return erroDeValidacao(res, 403, "Forbidden", "Você não tem acesso a essa demanda");
        }
        
        const sqlBuscarComentario = `SELECT 
                c.id_comentario           AS "id",
                c.texto_comentario        AS "comentario",
                TO_CHAR(c.data_hora_comentario,    'YYYY-MM-DD"T"HH24:MI:SS') AS "data",
                u.nome_usuario            AS "nome_usuario"
            FROM Comentario c
            INNER JOIN
                Usuario u ON c.id_usuario = u.id_usuario
            WHERE c.id_demanda = :id
            ORDER BY c.data_hora_comentario DESC`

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

// Lista o histórico de alterações da demanda (status, prioridade, prazo, tipo e responsável), da mais recente para a mais antiga.
// Para o campo "responsavel" o banco guarda o id do usuário; os LEFT JOIN em Usuario trocam esse id pelo nome.
router.get("/demandas/:id/historico", exigirLogin, async (req:Request, res:Response, next:NextFunction) => {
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

        // Administrador acessa qualquer demanda; Líder e Membro só as dos projetos em que participam
        const temAcesso = await podeAcessarDemanda(conn, res.locals.usuario, demandaId);
        if (!temAcesso) {
            return erroDeValidacao(res, 403, "Forbidden", "Você não tem acesso a essa demanda");
        }
        
        const sqlBuscarHistorico = `SELECT 
                h.id_historico            AS "id",
                h.campo_alterado          AS "campo_alterado",
                
                CASE 
                    WHEN h.campo_alterado = 'responsavel' THEN u_ant.nome_usuario 
                    ELSE h.valor_anterior 
                END                       AS "valor_anterior",
                
                CASE 
                    WHEN h.campo_alterado = 'responsavel' THEN u_nov.nome_usuario 
                    ELSE h.valor_novo 
                END                       AS "valor_novo",
                
                TO_CHAR(h.data_hora_alteracao, 'YYYY-MM-DD"T"HH24:MI:SS') AS "data",
                u.nome_usuario            AS "nome_usuario"
            FROM Historico h
            INNER JOIN 
                Usuario u ON h.id_usuario = u.id_usuario
            LEFT JOIN 
                Usuario u_ant ON h.campo_alterado = 'responsavel' 
                AND h.valor_anterior IS NOT NULL 
                AND TO_CHAR(u_ant.id_usuario) = h.valor_anterior
            LEFT JOIN 
                Usuario u_nov ON h.campo_alterado = 'responsavel' 
                AND h.valor_novo IS NOT NULL 
                AND TO_CHAR(u_nov.id_usuario) = h.valor_novo
            WHERE h.id_demanda = :id
            ORDER BY h.data_hora_alteracao DESC`

        const resultadoHistorico = await conn.execute(sqlBuscarHistorico, { id: demandaId } );

        // execute() devolve um objeto de resultado, não só os dados: além das linhas ele traz
        // metadados da execução (metaData com o nome das colunas, rowsAffected etc.).
        // Por isso envia apenas .rows, que é o array com as alterações. Se a demanda não tiver
        // nenhuma, rows é [] e a resposta é 200 com lista vazia (a demanda existe, só não tem histórico).
        return res.status(200).json(resultadoHistorico.rows);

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

        // Administrador acessa qualquer demanda; Líder e Membro só as dos projetos em que participam
        const temAcesso = await podeAcessarDemanda(conn, res.locals.usuario, demandaId);
        if (!temAcesso) {
            return erroDeValidacao(res, 403, "Forbidden", "Você não tem acesso a essa demanda");
        }

        // o || {} troca por um objeto vazio, faz ele cair no 400 abaixo em vez de derrubar a rota com 500
        const {texto} = req.body || {}; // Do corpo vem só o texto: id da demanda vem na URL, usuário vem da sessão (exigirLogin), id e data/hora do comentário são gerados pelo banco
        const usuarioId = res.locals.usuario.id;
   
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
                c.id_comentario           AS "id",
                c.texto_comentario        AS "comentario",
                TO_CHAR(c.data_hora_comentario,    'YYYY-MM-DD"T"HH24:MI:SS') AS "data",
                u.nome_usuario            AS "nome_usuario"
            FROM Comentario c
            INNER JOIN
                Usuario u ON c.id_usuario = u.id_usuario
            WHERE c.id_comentario = :id`

        const resultadoComentario = await conn.execute(sqlBuscarComentario, { id: idGerado } );

        return res.status(201).json(resultadoComentario.rows![0]);

    } catch (erro) {
        return next(erro);
    } finally {
        if (conn) await conn.close();
    }
});

router.put("/demandas/:id/concluir", exigirLogin, exigirAdminOuLider, async (req: Request, res: Response, next: NextFunction) => {
    const demandaId = Number(req.params.id);

    if (!Number.isInteger(demandaId) || demandaId <= 0) {
        return erroDeValidacao(res, 400, "Bad Request", "ID deve ser um número inteiro positivo");
    }

    let conn;

    try{
        conn = await getConn();

        const sqlBuscarDemanda = `SELECT 
                id_demanda
            FROM Demanda
            WHERE id_demanda = :id`
            
        const resultadoDemanda = await conn.execute(sqlBuscarDemanda, { id: demandaId } );
    
        if (!resultadoDemanda.rows || resultadoDemanda.rows.length === 0) {
            return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        }
        
        const usuarioId = res.locals.usuario.id;

        // o perfil (só Administrador e Líder) já foi conferido pelo exigirAdminOuLider na rota;
        // aqui o Líder só conclui demandas dos projetos em que participa (Administrador pode todas)
        const temAcesso = await podeAcessarDemanda(conn, res.locals.usuario, demandaId);
        if (!temAcesso) {
            return erroDeValidacao(res, 403, "Forbidden", "Você não tem acesso a essa demanda");
        
        }

        const sqlVerificarResponsavel = `SELECT 
                id_responsavel AS "id_responsavel"
            FROM Demanda
            WHERE id_demanda = :id`

        // O <{ id_responsavel: number | null }> diz ao TypeScript o formato de cada linha de rows.
        // O "| null" é porque a coluna aceita NULL (demanda sem responsável). A tipagem só vale na
        // compilação, quem garante o nome da chave em execução é o alias entre aspas.
        const resultadoVerificarResponsavel = await conn.execute<{ id_responsavel: number | null}>(sqlVerificarResponsavel, { id: demandaId} );

        if (resultadoVerificarResponsavel.rows![0].id_responsavel === null) {
            return erroDeValidacao(res, 409, "Conflict", "Uma demanda sem responsável não pode ser concluída");
        }

        const sqlPrazoDemanda = `SELECT
                prazo_demanda as "prazo_finalizacao"
            FROM Demanda
            WHERE id_demanda = :id`
        
        // O <{ prazo_demanda: Date | null }> diz ao TypeScript o formato de cada linha de rows.
        // O "| null" é porque a coluna aceita NULL (demanda sem prazo). A tipagem só vale na
        // compilação, quem garante o nome da chave em execução é o alias entre aspas.
        const resultadoVerificarPrazo = await conn.execute<{ prazo_finalizacao: Date | null}>(sqlPrazoDemanda, { id: demandaId} );

        if (resultadoVerificarPrazo.rows![0].prazo_finalizacao === null) {
            return erroDeValidacao(res, 409, "Conflict", "Uma demanda sem prazo de finalização não pode ser concluída");
        }
            
        const sqlStatusDemanda = `SELECT 
                status_demanda AS "status"
            FROM Demanda
            WHERE id_demanda = :id`
        
        // O <{ status: string }> diz ao TypeScript o formato de cada linha de rows. Sem ele, cada linha
        // seria do tipo unknown e rows[0].status não compilaria. A chave "status" bate com o AS "status" do SQL.
        // A tipagem só vale na compilação, quem garante o nome da chave em execução é o alias entre aspas.
        const resultadoStatusDemanda = await conn.execute<{ status: string }>(sqlStatusDemanda, { id: demandaId });
                
        const statusAtual = resultadoStatusDemanda.rows![0].status;

        if (statusAtual === "Aberta") {
            return erroDeValidacao(res, 409, "Conflict", "Uma demanda em aberto não pode ser concluída");
        }
                
        if (statusAtual === "Em andamento") {
            return erroDeValidacao(res, 409, "Conflict", "Uma demanda em andamento não pode ser concluída");
        }
                
        if (statusAtual === "Cancelada") {
            return erroDeValidacao(res, 409, "Conflict", "Uma demanda cancelada não pode ser concluída");
        }
                
        if (statusAtual === "Concluída") {
            return erroDeValidacao(res, 409, "Conflict", "Demanda já está concluída");
        }

        const sqlConcluirDemanda = `UPDATE Demanda SET
                status_demanda         = 'Concluída',
                data_conclusao_demanda = SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo'
            WHERE id_demanda = :id`
        
       await conn.execute(sqlConcluirDemanda, { id: demandaId });

       const sqlRegistrarHistorico = `INSERT INTO 
                Historico (campo_alterado, valor_anterior, valor_novo, id_demanda, id_usuario)
            VALUES ('status', :anterior, 'Concluída', :demandaId, :usuarioId)`

        // autoCommit só no último comando: o UPDATE e o INSERT são gravados juntos.
        // Se o INSERT falhar, o close() desfaz o UPDATE também, e o banco não fica pela metade.
        await conn.execute(sqlRegistrarHistorico,
            { anterior: statusAtual, demandaId: demandaId, usuarioId: usuarioId },
            { autoCommit: true }
        );

        // 204 (No Content): deu certo e não há corpo para devolver.
        // res.status() só define o código, quem envia a resposta é o .end(). 
        // Sem ele a requisição ficaria pendurada até o timeout, com o front esperando para sempre.
        return res.status(204).end();

    } catch (erro) {
        return next(erro);
    } finally {
        if (conn) await conn.close();
    }
});

router.put("/demandas/:id/cancelar", exigirLogin, exigirAdminOuLider, async (req: Request, res: Response, next: NextFunction) => {
    const demandaId = Number(req.params.id);

    if (!Number.isInteger(demandaId) || demandaId <= 0) {
        return erroDeValidacao(res, 400, "Bad Request", "ID deve ser um número inteiro positivo");
    }

    let conn;

    try{
        conn = await getConn();

        const sqlBuscarDemanda = `SELECT 
                id_demanda
            FROM Demanda
            WHERE id_demanda = :id`
            
        const resultadoDemanda = await conn.execute(sqlBuscarDemanda, { id: demandaId } );
    
        if (!resultadoDemanda.rows || resultadoDemanda.rows.length === 0) {
            return erroDeValidacao(res, 404, "Not Found", "Demanda não encontrada");
        }
        
        const usuarioId = res.locals.usuario.id;

        // o perfil (só Administrador e Líder) já foi conferido pelo exigirAdminOuLider na rota;
        // aqui o Líder só cancela demandas dos projetos em que participa (Administrador pode todas)
        const temAcesso = await podeAcessarDemanda(conn, res.locals.usuario, demandaId);
        if (!temAcesso) {
            return erroDeValidacao(res, 403, "Forbidden", "Você não tem acesso a essa demanda");
        }
            
        const sqlStatusDemanda = `SELECT 
                status_demanda AS "status"
            FROM demanda
            WHERE id_demanda = :id`
        
        // O <{ status: string }> diz ao TypeScript o formato de cada linha de rows. Sem ele, cada linha
        // seria do tipo unknown e rows[0].status não compilaria. A chave "status" bate com o AS "status" do SQL.
        // A tipagem só vale na compilação, quem garante o nome da chave em execução é o alias entre aspas.
        const resultadoStatusDemanda = await conn.execute<{ status: string }>(sqlStatusDemanda, { id: demandaId });
                
        const statusAtual = resultadoStatusDemanda.rows![0].status;

        if (statusAtual === "Concluída") {
            return erroDeValidacao(res, 409, "Conflict", "Uma demanda concluída não pode ser cancelada");
        }

        if (statusAtual === "Cancelada") {
            return erroDeValidacao(res, 409, "Conflict", "Demanda já está cancelada");
        }
                
        // so muda o status: uma demanda cancelada nao foi concluida, entao nao ganha data de conclusao
        const sqlCancelarDemanda = `UPDATE Demanda SET
                status_demanda = 'Cancelada'
            WHERE id_demanda = :id`
        
       await conn.execute(sqlCancelarDemanda, { id: demandaId });

       const sqlRegistrarHistorico = `INSERT INTO 
                Historico (campo_alterado, valor_anterior, valor_novo, id_demanda, id_usuario)
            VALUES ('status', :anterior, 'Cancelada', :demandaId, :usuarioId)`

        // autoCommit só no último comando: o UPDATE e o INSERT são gravados juntos.
        // Se o INSERT falhar, o close() desfaz o UPDATE também, e o banco não fica pela metade.
        await conn.execute(sqlRegistrarHistorico,
            { anterior: statusAtual, demandaId: demandaId, usuarioId: usuarioId },
            { autoCommit: true }
        );

        // 204 (No Content): deu certo e não há corpo para devolver.
        // res.status() só define o código, quem envia a resposta é o .end(). 
        // Sem ele a requisição ficaria pendurada até o timeout, com o front esperando para sempre.
        return res.status(204).end();

    } catch (erro) {
        return next(erro);
    } finally {
        if (conn) await conn.close();
    }
});

export default router;