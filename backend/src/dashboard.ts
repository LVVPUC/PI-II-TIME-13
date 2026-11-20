// autor: Guilherme Luis Da Silveira
// rotas da tela de Dashboard: GET /dashboard devolve os indicadores resumidos das demandas
// (totais, contagens por status/prioridade/tipo e listas de demandas que pedem atencao)

import { Router, Request, Response, NextFunction } from "express";
import { getConn } from "./db";
import { exigirLogin, UsuarioLogado } from "./autenticacao";

const router = Router(); // a "gaveta" de rotas; o index.ts encaixa com app.use(rotaDashboard)

interface DemandaDashboard {
    id: number;
    titulo: string;
    tipo: string;
    prioridade: string;
    status: string;
    nome_projeto: string;
    nome_responsavel: string | null;   // null = sem responsavel
    dataCriacao: string;               // "AAAA-MM-DDTHH:MM:SS"
    prazoFinalizacao: string | null;   // "AAAA-MM-DD"; null = sem prazo
    dataConclusao: string | null;      // "AAAA-MM-DDTHH:MM:SS"; null = nao concluida
}

// categorias fixas: garantem que todas aparecam na resposta, mesmo com contagem 0
const STATUS = ["Aberta", "Em andamento", "Em revisão", "Concluída", "Cancelada"];
const PRIORIDADES = ["Crítica", "Alta", "Média", "Baixa"];
const TIPOS = ["Tarefa", "Defeito", "Melhoria", "Documentação"];

// quantos dias a frente contam como "proxima do prazo" (de hoje ate hoje + 7)
const DIAS_PROXIMO_PRAZO = 7;


// 1. Antes das rotas, defino as funçoes auxiliares para consulta das demandas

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
function naoFinalizada(d: DemandaDashboard): boolean {
    return d.status !== "Concluída" && d.status !== "Cancelada";
}

// conta quantas demandas existem em cada categoria (ex.: cada status)
function contarPor(lista: DemandaDashboard[], categorias: string[], obter: (d: DemandaDashboard) => string): Record<string, number> {
    const contagem: Record<string, number> = {};
    for (const categoria of categorias) {
        contagem[categoria] = lista.filter(d => obter(d) === categoria).length;
    }
    return contagem;
}

// ordena pelo prazo, do mais proximo para o mais distante (datas AAAA-MM-DD comparam como texto)
function compararPorPrazo(a: DemandaDashboard, b: DemandaDashboard): number {
    const prazoA = a.prazoFinalizacao ?? "";
    const prazoB = b.prazoFinalizacao ?? "";
    return prazoA < prazoB ? -1 : prazoA > prazoB ? 1 : 0;
}

// concluida no prazo: dataConclusao é menor ou igual ao  prazoFinalizacao
//o dia do prazo ainda conta como dentro. Sem data ou sem prazo, nao se aplica;
function concluidaNoPrazo(d: DemandaDashboard): boolean {
    if (d.prazoFinalizacao === null || d.dataConclusao === null) return false;
    return formatarData(new Date(d.dataConclusao)) <= d.prazoFinalizacao;
}

// formato padrao das listas: quantidade + as demandas
function comQuantidade(lista: DemandaDashboard[]) {
    return { quantidade: lista.length, demandas: lista };
}


// 2. Rotas


router.get("/dashboard", exigirLogin, async (req: Request, res: Response, next: NextFunction) => {

    // usuario logado que o exigirLogin deixou pronto (id, nome, email, perfil)
    const usuario: UsuarioLogado = res.locals.usuario;

    let conn;
    try {
        conn = await getConn();

        // AS "..." da o nome que o front espera (com aspas o Oracle respeita maiusculas/minusculas)
        // TO_CHAR devolve as datas como texto: sem ele viriam como Date em UTC e poderiam mudar o dia
        // LEFT JOIN em Usuario porque o responsavel pode ser NULL; com INNER JOIN a demanda sumiria
        // WHERE: Administrador ve todas; Lider e Membro so as dos projetos em que participam (Participa)
        const sqlDemandas = `SELECT
                d.id_demanda            AS "id",
                d.titulo_demanda        AS "titulo",
                d.tipo_demanda          AS "tipo",
                d.prioridade_demanda    AS "prioridade",
                d.status_demanda        AS "status",
                p.nome_projeto          AS "nome_projeto",
                u.nome_usuario          AS "nome_responsavel",
                TO_CHAR(d.data_criacao_demanda,   'YYYY-MM-DD"T"HH24:MI:SS') AS "dataCriacao",
                TO_CHAR(d.prazo_demanda,          'YYYY-MM-DD')              AS "prazoFinalizacao",
                TO_CHAR(d.data_conclusao_demanda, 'YYYY-MM-DD"T"HH24:MI:SS') AS "dataConclusao"
            FROM Demanda d
            INNER JOIN
                Projeto p ON d.id_projeto = p.id_projeto
            LEFT JOIN
                Usuario u ON d.id_responsavel = u.id_usuario
            WHERE :perfil = 'Administrador'
               OR d.id_projeto IN (SELECT pa.id_projeto FROM Participa pa WHERE pa.id_usuario = :usuarioId)`;

        const resultado = await conn.execute<DemandaDashboard>(sqlDemandas, {
            perfil: usuario.perfil,
            usuarioId: usuario.id
        });

        // rows vem [] quando o usuario nao enxerga nenhuma demanda (ex.: Helena): o dashboard sai zerado
        const demandas = resultado.rows ?? [];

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
            porStatus: contarPor(demandas, STATUS, d => d.status),
            porPrioridade: contarPor(demandas, PRIORIDADES, d => d.prioridade),
            porTipo: contarPor(demandas, TIPOS, d => d.tipo),
            criticasEmAberto: comQuantidade(criticasEmAberto),
            proximasDoPrazo: comQuantidade(proximasDoPrazo),
            atrasadas: comQuantidade(atrasadas),
            semPrazoPrioritarias: comQuantidade(semPrazoPrioritarias),
            concluidas: {
                dentroDoPrazo: comQuantidade(concluidasDentro),
                foraDoPrazo: comQuantidade(concluidasFora)
            }
        });
    } catch (erro) {
        // falha inesperada (banco fora do ar, SQL invalido): o tratador do index.ts responde 500
        return next(erro);
    } finally {
        // roda sempre e devolve a conexao ao pool; sem isso o pool esgota
        if (conn) await conn.close();
    }
});

export default router;