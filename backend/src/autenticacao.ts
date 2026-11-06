// Autor: Vinicius Hegues Baiocco

// Porteiros que rodam antes das rotas:
// exigirLogin -> so deixa passar quem fez login (senao 401) e entrega o usuario em res.locals.usuario
// para proteger uma rota, coloque ele antes da funcao da rota:
// router.get("/dashboard", exigirLogin, (req: Request, res: Response) => { ... });

import { Request, Response, NextFunction } from "express";
import { getConn } from "./db";

// formato do usuario logado que o porteiro entrega para as rotas (sem a senha)
interface UsuarioLogado {
    id: number;
    nome: string;
    email: string;
    perfil: string;
}

// Devolve os erros com o código HTTP informado e o JSON padronizado.
function erroDeValidacao(res: Response, status: number, erro: string, mensagem: string) {
    return res.status(status).json({
        status,
        erro,
        mensagem
    });
}

export async function exigirLogin(req: Request, res: Response, next: NextFunction) {
    // o id vem da sessao, que o proprio servidor preencheu no login:
    // nada do que o navegador manda no corpo, na URL ou nos cabecalhos e lido aqui
    const usuarioId = req.session.usuarioId;
    // vazio: nunca fez login, saiu, o servidor reiniciou ou o cookie era falso
    if (!usuarioId) {
        return erroDeValidacao(res, 401, "Unauthorized", "Faça login para continuar.");
    }

    // declarada fora do try para o finally conseguir fechar
    let conn;
    try {
        conn = await getConn();
        // a sessao guarda so o id: nome e perfil vem do banco a cada requisicao,
        // assim uma troca de perfil vale na hora, sem precisar logar de novo
        const resultado = await conn.execute<UsuarioLogado>(
            `
            SELECT u.id_usuario AS "id", u.nome_usuario  AS "nome", u.email_usuario AS "email", p.tipo_perfil AS "perfil"
            FROM Usuario u
            JOIN Perfil p ON p.id_perfil = u.id_perfil
            WHERE u.id_usuario = :id
            `, { id: usuarioId }
        );
        // o usuario foi apagado do banco depois de logar: a sessao nao vale mais
        if (!resultado.rows || resultado.rows.length === 0) {
            return erroDeValidacao(res, 401, "Unauthorized", "Faça login para continuar.");
        }
        // res.locals guarda dados so durante esta requisicao: a rota seguinte le res.locals.usuario
        res.locals.usuario = resultado.rows[0];
        // next() é o "pode seguir" do porteiro, parecido com um continue:
        // o porteiro termina e o Express chama a proxima funcao da rota (a que vem depois do exigirLogin)
        // sem ele a requisicao ficaria parada aqui, sem resposta
        return next();
    } catch (erro) {
        // falha inesperada (ex.: banco fora do ar): mostra no terminal o que quebrou e responde 500
        console.error(erro);
        return erroDeValidacao(res, 500, "Internal Server Error", "Erro interno do servidor");
    } finally {
        // roda sempre e devolve a conexao ao pool
        if (conn) await conn.close();
    }
}
