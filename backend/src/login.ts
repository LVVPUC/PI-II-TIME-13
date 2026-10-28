// Autor: Vinicius Hegues Baiocco

// Rotas da tela:
// GET /usuarios -> lista os usuarios sem a senha (200)
// GET /usuarios?perfil=Administrador -> lista so os usuarios daquele perfil (200)
// POST /login -> confere e-mail e senha: devolve o usuario sem a senha (200),
// campos faltando (400) ou e-mail/senha incorretos (401)

import { Router, Request, Response } from "express";
import { usuarios } from "./dados";

const router = Router();

// Devolve os erros com o código HTTP informado e o JSON padronizado.
function erroDeValidacao(res: Response, status: number, erro: string, mensagem: string) {
    return res.status(status).json({
        status,
        erro,
        mensagem
    });
}

router.get("/usuarios", (req: Request, res: Response) => {
    // monta cada usuario de novo só com os campos que podem sair do servidor (sem a senha)
    const semsenha = usuarios.map((item) => ({
        id: item.id,
        nome: item.nome,
        email: item.email,
        perfil: item.perfil
    }));
    const perfil = req.query.perfil;
    if (perfil) {
        const filtrados = semsenha.filter((item) => item.perfil === perfil);
        return res.status(200).json(filtrados);
    }
    return res.status(200).json(semsenha);
});

router.post("/login", (req: Request, res: Response) => {
    // no express o req.body fica undefined quando a requisição chega sem corpo:
    // o || {} troca por um objeto vazio, faz ele cair no 400 abaixo em vez de derrubar a rota com 500
    const { email, senha } = req.body || {};
    // typeof garante que veio texto: se viesse um numero, o trim() abaixo derrubaria o servidor
    if (typeof email !== "string" || typeof senha !== "string" || !email || !senha) {
        return erroDeValidacao(res, 400, "Bad Request", "Informe e-mail e senha.");
    }
    // trim tira espacos das pontas e toLowerCase deixa minusculo: faz " Ana.Souza@pi2.com  " funcionar
    const emailpadrao = email.trim().toLowerCase();
    const usuario = usuarios.find((item) => item.email === emailpadrao);
    // mesma mensagem para e-mail inexistente e senha errada: não permite descobrir quais e-mails existem
    if (!usuario || usuario.senha !== senha) {
        return erroDeValidacao(res, 401, "Unauthorized", "E-mail ou senha incorretos.");
    }
    return res.status(200).json({
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil
    });
});

export default router;
