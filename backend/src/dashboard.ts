// autor: Guilherme Luis Da Silveira
// rotas da tela de Dashboard: GET /dashboard devolve os indicadores resumidos das demandas
// (totais, contagens por status/prioridade/tipo e listas de demandas que pedem atencao)

import { Router, Request, Response } from "express";
import { demandas, Demanda } from "./dados"; // demandas = array compartilhado; Demanda = tipo usado nas funcoes auxiliares
import { exigirLogin } from "./autenticacao";

const router = Router(); // a "gaveta" de rotas; o index.ts encaixa com app.use(dashboardRouter)

// categorias fixas: garantem que todas aparecam na resposta, mesmo com contagem 0
const STATUS = ["Aberta", "Em andamento", "Em revisão", "Concluída", "Cancelada"];
const PRIORIDADES = ["Crítica", "Alta", "Média", "Baixa"];
const TIPOS = ["Tarefa", "Defeito", "Melhoria", "Documentação"];

// quantos dias a frente contam como "proxima do prazo" (de hoje ate hoje + 7)
const DIAS_PROXIMO_PRAZO = 7;

//----------
// Antes das rotas, defino as funçoes auxiliares para consulta das demandas
//----------

// numero com dois digitos (5 vira "05"); evita padStart, que depende da versao do TypeScript
function doisDigitos(n: number): string {
    return n < 10 ? "0" + n : String(n);
}

// transforma uma Date em "AAAA-MM-DD" usando o horario LOCAL

function formatarData(data: Date): string {
    return data.getFullYear() + "-" + doisDigitos(data.getMonth() + 1) + "-" + doisDigitos(data.getDate());
}

// devolve a data de "AAAA-MM-DD" somada a uma quantidade de dias
// com Date, a virada do mês é automatica quando passa a qtde de dias do mes atual
function somarDias(data: string, dias: number): string {
    const [ano, mes, dia] = data.split("-").map(Number);
    return formatarData(new Date(ano, mes - 1, dia + dias));
}

// "nao finalizada" = ainda em andamento no fluxo: Aberta, Em andamento ou Em revisao
function naoFinalizada(d: Demanda): boolean {
    return d.status !== "Concluída" && d.status !== "Cancelada";
}

// conta quantas demandas existem em cada categoria (ex.: cada status)
function contarPor(categorias: string[], obter: (d: Demanda) => string): Record<string, number> {
    const contagem: Record<string, number> = {};
    for (const categoria of categorias) {
        contagem[categoria] = demandas.filter(d => obter(d) === categoria).length;
    }
    return contagem;
}

// ordena pelo prazo, do mais proximo para o mais distante (datas AAAA-MM-DD comparam como texto)
function compararPorPrazo(a: Demanda, b: Demanda): number {
    const prazoA = a.prazoFinalizacao ?? "";
    const prazoB = b.prazoFinalizacao ?? "";
    return prazoA < prazoB ? -1 : prazoA > prazoB ? 1 : 0;
}

// concluida no prazo: dataConclusao é menor ou igual ao  prazoFinalizacao
//o dia do prazo ainda conta como dentro. Sem data ou sem prazo, nao se aplica;
function concluidaNoPrazo(d: Demanda): boolean {
    if (d.prazoFinalizacao === null || d.dataConclusao === null) return false;
    return formatarData(new Date(d.dataConclusao)) <= d.prazoFinalizacao;
}

// formato padrao das listas: quantidade + as demandas
function comQuantidade(lista: Demanda[]) {
    return { quantidade: lista.length, demandas: lista };
}

// ---------- 
// Rotas
// ----------

router.get("/dashboard", exigirLogin, (req: Request, res: Response) => {
    const hoje = formatarData(new Date());
    const limite = somarDias(hoje, DIAS_PROXIMO_PRAZO);

    // criticas em aberto: prioridade Critica e status Aberta
    const criticasEmAberto = demandas.filter(d => d.prioridade === "Crítica" && d.status === "Aberta");

    // proximas do prazo: nao finalizadas com prazo de hoje ate hoje + 7 (prazo de hoje conta aqui)
    const proximasDoPrazo = demandas
        .filter(d => naoFinalizada(d) && d.prazoFinalizacao !== null
            && d.prazoFinalizacao >= hoje && d.prazoFinalizacao <= limite)
        .sort(compararPorPrazo);

    // atrasadas: nao finalizadas com prazo anterior a hoje (sem limite para tras)
    const atrasadas = demandas
        .filter(d => naoFinalizada(d) && d.prazoFinalizacao !== null && d.prazoFinalizacao < hoje)
        .sort(compararPorPrazo);

    // secundario: nao finalizadas, sem prazo, com prioridade Critica ou Alta
    const semPrazoPrioritarias = demandas.filter(d => naoFinalizada(d) && d.prazoFinalizacao === null
        && (d.prioridade === "Crítica" || d.prioridade === "Alta"));

    // secundario: concluidas com prazo, separadas em dentro e fora do prazo
    const concluidasComPrazo = demandas.filter(d => d.status === "Concluída" && d.prazoFinalizacao !== null && d.dataConclusao !== null);
    const concluidasDentro = concluidasComPrazo.filter(concluidaNoPrazo);
    const concluidasFora = concluidasComPrazo.filter(d => !concluidaNoPrazo(d));

    return res.status(200).json({
        dataReferencia: hoje,
        total: demandas.length,
        porStatus: contarPor(STATUS, d => d.status),
        porPrioridade: contarPor(PRIORIDADES, d => d.prioridade),
        porTipo: contarPor(TIPOS, d => d.tipo),
        criticasEmAberto: comQuantidade(criticasEmAberto),
        proximasDoPrazo: comQuantidade(proximasDoPrazo),
        atrasadas: comQuantidade(atrasadas),
        semPrazoPrioritarias: comQuantidade(semPrazoPrioritarias),
        concluidas: {
            dentroDoPrazo: comQuantidade(concluidasDentro),
            foraDoPrazo: comQuantidade(concluidasFora)
        }
    });
});

export default router;