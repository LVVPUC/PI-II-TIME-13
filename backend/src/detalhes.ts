// Autor: Leonardo Varela Vacari

// Rotas da tela:
// GET /demandas/:id -> Retorna todos os campos de uma demanda (200) e (404) caso a demanda não exista
// GET /demandas/:id/comentarios -> Retorna todos os comentários vinculados a aquela demanda (200) e (404) caso a demanda não exista
// POST /demandas/:id/comentarios -> Faz um comentário verificando se a demanda existe (404), se o usuário existe (404) e verficando se os campos
// foram informados corretamente (400)
// PUT /demandas/:id/concluir -> Conclui uma demanda caso ela exista (404) e caso o status dela siga as regras de negócio (422)
// PUT /demandas/:id/cancelar -> Cancela uma demanda caso ela exista (404) e caso o status dela siga as regras de negócio (422)

import { Router, Request, Response } from "express";

import {demandas, comentarios, usuarios, Comentario} from "./dados";

const router = Router()

router.get("/demandas/:id", (req:Request, res:Response) => {
    const demandaId = Number(req.params.id);

    if (!Number.isInteger(demandaId) || demandaId <= 0) {
        return res.status(400).json({
            status: "400",
            erro: "Bad Request",
            mensagem: "ID deve ser um número inteiro positivo"
        });
    }

    const demanda = demandas.find((elemento) => elemento.id === demandaId); // Achar a demanda no array

    if (!demanda) { // Caso não exista retorna 404
        return res.status(404).json({
            status: "404",
            erro: "Not Found",
            mensagem: "Demanda não encontrada"
        });
    }

    return res.status(200).json(demanda);
});

router.get("/demandas/:id/comentarios", (req:Request, res:Response) => {
    const demandaId = Number(req.params.id);

    if (!Number.isInteger(demandaId) || demandaId <= 0) {
        return res.status(400).json({
            status: "400",
            erro: "Bad Request",
            mensagem: "ID deve ser um número inteiro positivo"
        });
    }

    // some() retorna true / false, é útil nesse caso pois não vamos utilizar o objeto demanda, só queremos 
    // saber se ele existe, se fosse uilizado o find ele retornaria o objeto inteiro mesmo que nós não fossemos utilizar
    const demanda = demandas.some((elemento) => elemento.id === demandaId);

    if (!demanda) {
        return res.status(404).json({
            status: "404",
            erro: "Not Found",
            mensagem: "Demanda não encontrada"
        });
    } 
    // Pega todos os comentários com demandaID igual o ID do parâmetro
    const comentariosDemanda = comentarios.filter((elemento) => elemento.demandaId === demandaId);  

    return res.status(200).json(comentariosDemanda);
});

router.post("/demandas/:id/comentarios", (req: Request, res:Response) => {
    const demandaId = Number(req.params.id);

    if (!Number.isInteger(demandaId) || demandaId <= 0) {
        return res.status(400).json({
            status: "400",
            erro: "Bad Request",
            mensagem: "ID deve ser um número inteiro positivo"
        });
    }

    const demanda = demandas.some((elemento) => elemento.id === demandaId);

    if (!demanda) {
        return res.status(404).json({
            status: "404",
            erro: "Not Found",
            mensagem: "Demanda não encontrada"
        });
    } 

    const {usuarioId, texto} = req.body; // Pega apenas o usuarioId e texto pois id da demanda vem no parâmetro, id do comentário e data/hora são gerados automaticamente

    const usuario = usuarios.some((elemento) => elemento.id === usuarioId); 

    if (!usuarioId && !texto) {
        return res.status(400).json({
            status: "400",
            erro: "Bad Request",
            mensagem: "Usuário e texto não informados"
        });
    }

    if (!usuarioId) {
        return res.status(400).json({
            status: "400",
            erro: "Bad Request",
            mensagem: "Usuário não informado"
        });
    }

    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
        return res.status(400).json({
            status: "400",
            erro: "Bad Request",
            mensagem: "ID do usuário deve ser um número inteiro positivo"
        });
    }

    if (!usuario) {
        return res.status(404).json({
            status: "404",
            erro: "Not Found",
            mensagem: "Usuário não encontrado"
        });
    }

    if (!texto) {
        return res.status(400).json({
            status: "400",
            erro: "Bad Request",
            mensagem: "Texto não informado"
        });
    }

    // Verifica se texto é string
    if (typeof texto !== "string") {
        return res.status(400).json({
            status: "400",
            erro: "Bad Request",
            mensagem: "Comentário deve ser texto"
        });
    }

    // Verificação se o comentário atinge as limitações de tamanho
    if (texto.trim().length < 20 || texto.trim().length > 300) {
        return res.status(400).json({
            status: "400",
            erro: "Bad Request",
            mensagem: "Comentário não está dentro do limite de tamanho [20 - 300]"
        });
    }

    const id = comentarios.length + 1;

    // Retorna objeto de data, hora e milissegundos
    // 2026-10-16T18:04:35.123Z
    const momentoAtual = new Date();

    // Retorna uma string com o fuso da Suécia que força a formatação internacional, o timezone ajusta os valores do fuso para o de Brasília
    // 2026-10-16 15:04:35
    const dataHoraBruta = momentoAtual.toLocaleString('sv-SE', {timeZone: 'America/Sao_Paulo'});

    // Substitui o espaço em branco por T (Time) indicado pela ISO 8601
    const dataHora = dataHoraBruta.replace(' ', 'T');

    const novoComentario:Comentario = {
        id: id, 
        demandaId: demandaId, 
        usuarioId: usuarioId, 
        texto: texto, 
        dataHora: dataHora
    };
    
    comentarios.push(novoComentario);
    return res.status(201).json(novoComentario);
});

router.put("/demandas/:id/concluir", (req:Request, res:Response) => {
    const demandaId = Number(req.params.id);

    const demanda = demandas.find((elemento) => elemento.id === demandaId)

    if (!demanda) {
        return res.status(404).json({
            status: "404",
            erro: "Not Found",
            mensagem: "Demanda não encontrada"
        });
    } 

    // Verifica se os status da demanda condizem com as regras de negócio do projeto, retorna 422 caso não esteja condizente
    if (demanda.status === "Aberta") {
        return res.status(422).json({
            status: "422",
            erro: "Unprocessable Entity",
            mensagem: "Uma demanda com status 'Aberta' não pode ser concluída"
        })
    }

    if (demanda.status === "Em andamento") {
        return res.status(422).json({
            status: "422",
            erro: "Unprocessable Entity",
            mensagem: "Uma demanda com status 'Em andamento' não pode ser concluída"
        })
    }

    if (demanda.status === "Concluída") {
        return res.status(422).json({
            status: "422",
            erro: "Unprocessable Entity",
            mensagem: "Uma demanda com status 'Concluída' não pode ser concluída"
        })
    }

    if (demanda.status === "Cancelada") {
        return res.status(422).json({
            status: "422",
            erro: "Unprocessable Entity",
            mensagem: "Uma demanda com status 'Cancelada' não pode ser concluída"
        })
    }

    demanda.status = "Concluída";
    return res.status(200).json(demanda);
});

router.put("/demandas/:id/cancelar", (req:Request, res:Response) => {
    const demandaId = Number(req.params.id);

    const demanda = demandas.find((elemento) => elemento.id === demandaId);

      if (!demanda) {
        return res.status(404).json({
            status: "404",
            erro: "Not Found",
            mensagem: "Demanda não encontrada"
        });
    } 

    // Verifica se os status da demanda condizem com as regras de negócio do projeto, retorna 422 caso não esteja condizente
    if (demanda.status === "Concluída") {
        return res.status(422).json({
            status: "422",
            erro: "Unprocessable Entity",
            mensagem: "Uma demanda com status 'Concluída' não pode ser cancelada"
        })
    }

    if (demanda.status === "Cancelada") {
        return res.status(422).json({
            status: "422",
            erro: "Unprocessable Entity",
            mensagem: "Uma demanda com status 'Cancelada' não pode ser cancelada"
        })
    }

    demanda.status = "Cancelada";
    return res.status(200).json(demanda);
});

export default router;