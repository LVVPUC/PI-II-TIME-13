// autor: Vinicius Hegues Baiocco

// servidor basico do PI-II: por enquanto so responde uma mensagem, para mostrar que esta funcionando
// para rodar, rode dentro da pasta backend: npm start (compila o TypeScript para lib/ e liga o servidor)

import express, { Request, Response } from "express";
import login from "./login";

const app = express();
const porta = 3000;

// permite ler o corpo das requisicoes em JSON (req.body), usado nos POST e PUT
app.use(express.json());

// quando alguem acessa http://localhost:3000/ o servidor responde essa mensagem
// req = o que chegou no servidor, res = a resposta que ele devolve
app.get("/", (req: Request, res: Response) => {
    res.send("Servidor do PI-II funcionando!");
});

// rotas de cada tela (depois do express.json, para o req.body ja chegar pronto)
app.use(login);

// liga o servidor na porta e avisa no terminal que deu certo
app.listen(porta, () => {
    console.log(`Servidor rodando em http://localhost:${porta}`);
});
