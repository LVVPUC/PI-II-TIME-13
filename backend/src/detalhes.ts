// Autor: Leonardo Varela Vacari

// Rotas da tela:
// GET /demandas/:id -> Retorna todos os campos de uma demanda (200) e caso não haja essa demanda retorna 404 not found

import { Router, Request, Response } from "express";

import {demandas} from "./dados";

const router = Router()

router.get("/demandas/:id", (req:Request, res:Response) => {
    const id = Number(req.params.id);

    const demanda = demandas.find((elemento) => elemento.id === id); // Achar a demanda no array

    if (!demanda) { // Caso não exista retorna 404
        return res.status(404).json({
            erro: "Demanda Inexistente"
        })
    } else {
        return res.status(200).json(demanda);
    }
});



export default router;