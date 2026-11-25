// Autor: Vinicius Hegues Baiocco

// Rotas da tela:
// GET /usuarios -> lista os usuarios do banco sem a senha (200)
// GET /usuarios?perfil=Administrador -> lista so os usuarios daquele perfil (200)
// POST /login -> confere e-mail e senha no banco e cria a sessao: devolve o usuario sem a senha (200),
// campos faltando (400) ou e-mail/senha incorretos (401)
// GET /usuarios/eu -> devolve quem esta logado (200) ou pede login (401)
// POST /logout -> encerra a sessao (200)

import { Router, Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import { getConn } from "./db";
import { exigirLogin } from "./autenticacao";

const router = Router();

// formato de cada linha que o SELECT do login devolve
interface UsuarioBanco {
    id: number;
    nome: string;
    email: string;
    senha: string;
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

router.get("/usuarios", exigirLogin, async (req: Request, res: Response, next: NextFunction) => {
    const perfil = req.query.perfil;
    let conn;
    try {
        conn = await getConn();
        // com ?perfil=Administrador: so os usuarios daquele perfil
        // String(perfil) transforma em texto para mandar ao banco (:perfil vai separado do SQL)
        if (perfil) {
            const resultado = await conn.execute(
                `
                SELECT u.id_usuario AS "id", u.nome_usuario AS "nome", u.email_usuario AS "email", p.tipo_perfil AS "perfil"
                FROM Usuario u
                JOIN Perfil p ON p.id_perfil = u.id_perfil
                WHERE p.tipo_perfil = :perfil
                ORDER BY u.id_usuario`
                , { perfil: String(perfil) }
            );
            return res.status(200).json(resultado.rows);
        }

        // sem filtro: todos os usuarios (a senha nao entra no SELECT, entao nunca sai do servidor)
        const resultado = await conn.execute(
            `
            SELECT u.id_usuario AS "id", u.nome_usuario AS "nome", u.email_usuario AS "email", p.tipo_perfil AS "perfil"
            FROM Usuario u
            JOIN Perfil p ON p.id_perfil = u.id_perfil
            ORDER BY u.id_usuario
            `);
        return res.status(200).json(resultado.rows);
    } catch (erro) {
        // falha inesperada (ex.: banco fora do ar): o tratador de erros do index.ts mostra no terminal e responde 500
        return next(erro);
    } finally {
        // roda sempre e devolve a conexao ao pool
        if (conn) await conn.close();
    }
});

router.post("/login", async (req: Request, res: Response, next: NextFunction) => {
    // no express o req.body fica undefined quando a requisição chega sem corpo:
    // o || {} troca por um objeto vazio, faz ele cair no 400 abaixo em vez de derrubar a rota com 500
    const { email, senha } = req.body || {};
    // typeof garante que veio texto: se viesse um numero, o trim() abaixo derrubaria o servidor
    if (typeof email !== "string" || typeof senha !== "string" || !email || !senha) {
        return erroDeValidacao(res, 400, "Bad Request", "Informe e-mail e senha.");
    }
    // trim tira espacos das pontas e toLowerCase deixa minusculo: faz " Ana.Souza@pi2.com  " funcionar
    const emailpadrao = email.trim().toLowerCase();

    // mesmas regras de formato do login.js e do index.html: quem pula o front (Postman, F12) cai aqui
    // 254 e o tamanho maximo de um e-mail; a regex e a mesma do pattern do campo (algo@algo.algo)
    if (emailpadrao.length > 254 || !/.+@.+\..+/.test(emailpadrao)) {
        return erroDeValidacao(res, 400, "Bad Request", "Digite um e-mail válido, como usuario@equipe.com");
    }
    // o bcrypt so usa os primeiros 72 bytes da senha, e o front ja limita em 64.
    // as regras de forca (minimo 8, maiuscula, numero...) nao entram aqui: elas sao para CRIAR senha,
    // e entram na rota de cadastro/troca de senha quando ela existir.
    // no login so importa se a senha bate com o hash (senha fora das regras ja cai no 401)
    if (senha.length > 64) {
        return erroDeValidacao(res, 400, "Bad Request", "A senha deve ter no máximo 64 caracteres.");
    }

    // declarada fora do try para o finally conseguir fechar
    let conn;
    try {
        // pega uma conexao ja aberta do pool (db.ts)
        conn = await getConn();
        // JOIN Perfil: a tabela Usuario so tem o numero do perfil, o nome dele esta na tabela Perfil
        // AS "nome" com aspas: sem elas o Oracle devolveria as colunas em MAIUSCULO
        // :email e uma bind variable: o valor vai separado do SQL, o que impede SQL injection
        const resultado = await conn.execute<UsuarioBanco>(
            `
            SELECT u.id_usuario AS "id", u.nome_usuario AS "nome", u.email_usuario AS "email", u.senha_usuario AS "senha", p.tipo_perfil AS "perfil"
            FROM Usuario u
            JOIN Perfil p ON p.id_perfil = u.id_perfil
            WHERE LOWER(u.email_usuario) = :email
            `, { email: emailpadrao }
        );

        // mesma mensagem para e-mail inexistente e senha errada: não permite descobrir quais e-mails existem
        if (!resultado.rows || resultado.rows.length === 0) {
            return erroDeValidacao(res, 401, "Unauthorized", "E-mail e/ou senha incorretos.");
        }
        // email e unico no banco, entao ha no maximo 1 linha
        const usuario = resultado.rows[0];

        // o banco guarda o hash: o compare refaz a conta com a senha digitada e confere com o hash salvo
        const senhaCerta = await bcrypt.compare(senha, usuario.senha);
        if (!senhaCerta) {
            return erroDeValidacao(res, 401, "Unauthorized", "E-mail e/ou senha incorretos.");
        }

        // regenerate troca o numero da sessao no momento do login: o cookie que o navegador
        // tinha antes deixa de valer. Assim ninguem consegue "plantar" um numero de sessao
        // conhecido e esperar a pessoa entrar com ele (session fixation).
        // a funcao entregue (callback) so roda quando a sessao nova estiver pronta
        req.session.regenerate((erro) => {
            // nao conseguiu criar a sessao nova: o tratador de erros do index.ts responde 500
            if (erro) {
                return next(erro);
            }
            // esta linha cria o login: o express-session guarda o id na memoria do servidor
            // e manda para o navegador o cookie com o numero da sessao nova
            req.session.usuarioId = usuario.id;
            return res.status(200).json({
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email,
                perfil: usuario.perfil
            });
        });
        // a resposta sai de dentro do callback acima
        return;
    } catch (erro) {
        // falha inesperada (ex.: banco fora do ar): o tratador de erros do index.ts mostra no terminal e responde 500
        return next(erro);
    } finally {
        // roda sempre e devolve a conexao ao pool; sem isso o pool esgota e o servidor trava
        if (conn) await conn.close();
    }
});

// exigirLogin roda antes: se chegou aqui, res.locals.usuario ja esta preenchido
router.get("/usuarios/eu", exigirLogin, (req: Request, res: Response) => {
    return res.status(200).json(res.locals.usuario);
});

// POST e nao GET: sair muda algo no servidor, e um GET pode ser disparado sem querer (link, imagem, outro site)
router.post("/logout", (req: Request, res: Response, next: NextFunction) => {
    // destroy risca a sessao na memoria do servidor: o cookie que o navegador tem deixa de valer.
    // a funcao entregue para o destroy (callback) so roda quando ele terminar de apagar,
    // por isso a resposta fica dentro dela
    req.session.destroy((erro) => {
        // nao conseguiu apagar a sessao: o tratador de erros do index.ts mostra no terminal e responde 500
        if (erro) {
            return next(erro);
        }
        // pede ao navegador para apagar o cookie (connect.sid e o nome padrao do express-session)
        res.clearCookie("connect.sid");
        return res.status(200).json({ mensagem: "Sessão encerrada." });
    });
});

export default router;
