// autor: Vinicius Hegues Baiocco

// servidor basico do PI-II: por enquanto so responde uma mensagem, para mostrar que esta funcionando
// para rodar, rode dentro da pasta backend: node index.js

import express from "express";

const app = express();
const porta = 3000;

// quando alguem acessa http://localhost:3000/ o servidor responde essa mensagem
// req = o que chegou no servidor, res = a resposta que ele devolve
app.get("/", (req, res) => {
    res.send("Servidor do PI-II funcionando!");
});

// liga o servidor na porta e avisa no terminal que deu certo
app.listen(porta, () => {
    console.log(`Servidor rodando em http://localhost:${porta}`);
});
