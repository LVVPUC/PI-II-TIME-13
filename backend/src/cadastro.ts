// Autor: Felipe Piva Silva - 26006616
// Rotas da tela de cadastro: GET /projetos e POST /demandas.

import { Router, Request, Response } from "express";
// Os arrays de dados.ts funcionam como dados de teste compartilhados, sem banco nesta etapa.
import { demandas, projetos, usuarios, Demanda, TipoDemanda, PrioridadeDemanda } from "./dados";
import { exigirLogin } from "./autenticacao";

// Agrupa as rotas de cadastro para o servidor conectar depois no index.ts.
const router = Router();

// Devolve os erros com o código HTTP informado e o JSON padronizado.
function erroDeValidacao(res: Response, status: number, erro: string, mensagem: string) {
    return res.status(status).json({
        status,
        erro,
        mensagem
    });
}

// Os valores aceitos são os definidos nos requisitos.
const tiposValidos: TipoDemanda[] = ["Tarefa", "Defeito", "Melhoria", "Documentação"];
const prioridadesValidas: PrioridadeDemanda[] = ["Crítica", "Alta", "Média", "Baixa"];

// Lista todos os projetos disponíveis para escolher no cadastro.
router.get("/projetos", exigirLogin, (_req: Request, res: Response) => {
    return res.status(200).json(projetos);
});

// Recebe os campos da nova demanda, valida e a guarda no array em memória.
router.post("/demandas", exigirLogin, (req: Request, res: Response) => {
    // Se não houver um objeto JSON no corpo, tratamos como objeto vazio.
    const entrada: Record<string, unknown> = req.body !== null &&
        typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
    const { titulo, descricao, tipo, prioridade, projetoId, responsavelId, prazoFinalizacao } = entrada;

    // Título e descrição precisam conter texto.
    if (typeof titulo !== "string" || titulo.trim().length === 0) {
        return erroDeValidacao(res, 400, "Bad Request", "Título é um campo obrigatório");
    }
    const tituloLimpo = titulo.trim();
    if (tituloLimpo.length < 5 || tituloLimpo.length > 50) {
        return erroDeValidacao(res, 400, "Bad Request", "Título deve ter entre 5 e 50 caracteres");
    }

    if (typeof descricao !== "string" || descricao.trim().length === 0) {
        return erroDeValidacao(res, 400, "Bad Request", "Descrição é um campo obrigatório");
    }
    const descricaoLimpa = descricao.trim();
    if (descricaoLimpa.length < 10 || descricaoLimpa.length > 200) {
        return erroDeValidacao(res, 400, "Bad Request", "Descrição deve ter entre 10 e 200 caracteres");
    }

    // Tipo e prioridade só podem ter os valores definidos para uma demanda.
    if (typeof tipo !== "string" || !tiposValidos.includes(tipo as TipoDemanda)) {
        return erroDeValidacao(res, 400, "Bad Request", "Tipo deve ser Tarefa, Defeito, Melhoria ou Documentação");
    }
    if (typeof prioridade !== "string" || !prioridadesValidas.includes(prioridade as PrioridadeDemanda)) {
        return erroDeValidacao(res, 400, "Bad Request", "Prioridade deve ser Crítica, Alta, Média ou Baixa");
    }

    // O projeto é obrigatório e deve existir nos dados de teste.
    if (typeof projetoId !== "number" || !Number.isInteger(projetoId) ||
        !projetos.some((projeto) => projeto.id === projetoId)) {
        return erroDeValidacao(res, 400, "Bad Request", "Projeto não encontrado ou inválido");
    }

    // O responsável é opcional; se vier um ID, conferimos se o usuário existe.
    let responsavel: number | null = null;
    if (responsavelId !== undefined && responsavelId !== null && responsavelId !== "") {
        if (typeof responsavelId !== "number" || !Number.isInteger(responsavelId) ||
            !usuarios.some((usuario) => usuario.id === responsavelId)) {
            return erroDeValidacao(res, 400, "Bad Request", "Responsável não encontrado ou inválido");
        }
        responsavel = responsavelId;
    }

    // O prazo é opcional; quando vier, precisa ser uma data real e não pode estar no passado.
    let prazo: string | null = null;
    if (prazoFinalizacao !== undefined && prazoFinalizacao !== null && prazoFinalizacao !== "") {
        if (typeof prazoFinalizacao !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(prazoFinalizacao)) {
            return erroDeValidacao(res, 400, "Bad Request", "Prazo de finalização deve estar no formato AAAA-MM-DD");
        }
        const data = new Date(`${prazoFinalizacao}T00:00:00.000Z`);
        if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== prazoFinalizacao) {
            return erroDeValidacao(res, 400, "Bad Request", "Prazo de finalização deve ser uma data válida");
        }
        const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
        if (prazoFinalizacao < hoje) {
            return erroDeValidacao(res, 400, "Bad Request", "Prazo de finalização não pode estar no passado");
        }
        prazo = prazoFinalizacao;
    }

    // O próximo ID é a quantidade de demandas mais 1; status e datas vêm do servidor.
    const id = demandas.length + 1;
    const agora = new Date().toLocaleString("sv-SE", { timeZone: "America/Sao_Paulo" }).replace(" ", "T");
    const novaDemanda: Demanda = {
        id,
        titulo: tituloLimpo,
        descricao: descricaoLimpa,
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
