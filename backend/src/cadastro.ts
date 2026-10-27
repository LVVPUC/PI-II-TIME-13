// Autor: Felipe Piva Silva - 26006616
// Rotas da tela de cadastro: GET /projetos e POST /demandas.

import { Router, Request, Response } from "express";
// Os arrays de dados.ts funcionam como dados de teste compartilhados, sem banco nesta etapa.
import { demandas, projetos, usuarios, Demanda, TipoDemanda, PrioridadeDemanda } from "./dados";

// Agrupa as rotas de cadastro para o servidor conectar depois no index.ts.
const router = Router();

// Devolve os erros com código HTTP 400 e o JSON padronizado.
function erroDeValidacao(res: Response, mensagem: string) {
    return res.status(400).json({
        status: 400,
        erro: "Bad Request",
        mensagem
    });
}

// Os valores aceitos são os definidos nos requisitos.
const tiposValidos: TipoDemanda[] = ["Tarefa", "Defeito", "Melhoria", "Documentação"];
const prioridadesValidas: PrioridadeDemanda[] = ["Crítica", "Alta", "Média", "Baixa"];

// Lista todos os projetos disponíveis para escolher no cadastro.
router.get("/projetos", (_req: Request, res: Response) => {
    return res.status(200).json(projetos);
});

// Recebe os campos da nova demanda, valida e a guarda no array em memória.
router.post("/demandas", (req: Request, res: Response) => {
    // Se não houver um objeto JSON no corpo, tratamos como objeto vazio.
    const entrada: Record<string, unknown> = req.body !== null &&
        typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
    const { titulo, descricao, tipo, prioridade, projetoId, responsavelId, prazoFinalizacao } = entrada;

    // Título e descrição precisam conter texto.
    if (typeof titulo !== "string" || titulo.trim().length === 0) {
        return erroDeValidacao(res, "Título é um campo obrigatório");
    }
    if (typeof descricao !== "string" || descricao.trim().length === 0) {
        return erroDeValidacao(res, "Descrição é um campo obrigatório");
    }

    // Tipo e prioridade só podem ter os valores definidos para uma demanda.
    if (typeof tipo !== "string" || !tiposValidos.includes(tipo as TipoDemanda)) {
        return erroDeValidacao(res, "Tipo deve ser Tarefa, Defeito, Melhoria ou Documentação");
    }
    if (typeof prioridade !== "string" || !prioridadesValidas.includes(prioridade as PrioridadeDemanda)) {
        return erroDeValidacao(res, "Prioridade deve ser Crítica, Alta, Média ou Baixa");
    }

    // O projeto é obrigatório e deve existir nos dados de teste.
    if (typeof projetoId !== "number" || !Number.isInteger(projetoId) ||
        !projetos.some((projeto) => projeto.id === projetoId)) {
        return erroDeValidacao(res, "Projeto não encontrado ou inválido");
    }

    // O responsável é opcional; se vier um ID, conferimos se o usuário existe.
    let responsavel: number | null = null;
    if (responsavelId !== undefined && responsavelId !== null && responsavelId !== "") {
        if (typeof responsavelId !== "number" || !Number.isInteger(responsavelId) ||
            !usuarios.some((usuario) => usuario.id === responsavelId)) {
            return erroDeValidacao(res, "Responsável não encontrado ou inválido");
        }
        responsavel = responsavelId;
    }

    // O prazo é opcional; quando vier, deve seguir o formato AAAA-MM-DD.
    let prazo: string | null = null;
    if (prazoFinalizacao !== undefined && prazoFinalizacao !== null && prazoFinalizacao !== "") {
        if (typeof prazoFinalizacao !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(prazoFinalizacao)) {
            return erroDeValidacao(res, "Prazo de finalização deve estar no formato AAAA-MM-DD");
        }
        prazo = prazoFinalizacao;
    }

    // ID, status e datas são definidos pelo servidor, sem confiar nesses campos do corpo.
    const id = Math.max(0, ...demandas.map((demanda) => demanda.id)) + 1;
    const agora = new Date().toISOString();
    const novaDemanda: Demanda = {
        id,
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        tipo: tipo as TipoDemanda,
        prioridade: prioridade as PrioridadeDemanda,
        status: "Aberta",
        projetoId,
        responsavelId: responsavel,
        dataCriacao: agora,
        dataAtualizacao: agora,
        prazoFinalizacao: prazo,
        dataConclusao: null
    };

    // O push mantém a nova demanda disponível para as outras rotas enquanto o servidor roda.
    demandas.push(novaDemanda);
    return res.status(201).json(novaDemanda);
});

// Permite que o index.ts conecte estas duas rotas ao servidor.
export default router;
