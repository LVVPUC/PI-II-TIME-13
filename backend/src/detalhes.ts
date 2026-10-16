// Autor: Leonardo Varela Vacari

// Rotas da tela:
// GET /demandas/:id -> Retorna todos os campos de uma demanda (200) e (404) caso a demanda não exista
// GET /demandas/:id/comentarios -> Retorna todos os comentários vinculados a aquela demanda (200) e (404) caso a demanda não exista

import { Router, Request, Response } from "express";

import {demandas, comentarios} from "./dados";

const router = Router()

router.get("/demandas/:id", (req:Request, res:Response) => {
    const id = Number(req.params.id);

    const demanda = demandas.find((elemento) => elemento.id === id); // Achar a demanda no array

    if (!demanda) { // Caso não exista retorna 404
        return res.status(404).json({
            status: "404",
            erro: "Not Found",
            mensagem: "Demanda não encontrada"
        });
    } else {
        return res.status(200).json(demanda);
    }
});

router.get("/demandas/:id/comentarios", (req:Request, res:Response) => {
    const id = Number(req.params.id);

    // some() retorna true / false, é útil nesse caso pois não vamos utilizar o objeto demanda, só queremos 
    // saber se ele existe, se fosse uilizado o find ele retornaria o objeto inteiro mesmo que nós não fossemos utilizar
    const demanda = demandas.some((elemento) => elemento.id === id);

    if (!demanda) {
        return res.status(404).json({
            status: "404",
            erro: "Not Found",
            mensagem: "Demanda não encontrada"
        });
    } else {
        // Pega todos os comentários com demandaID igual o ID do parâmetro
        const comentariosDemanda = comentarios.filter((elemento) => elemento.demandaId === id);  

        return res.status(200).json(comentariosDemanda);
    }
});

export default router;