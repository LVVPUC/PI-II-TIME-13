// Autor: Arthur De Souza

// Rota da tela de listagem de demandas:
// GET /demandas -> lista as demandas (200), com filtros, busca e ordenação opcionais pela query string:
// ?status=Aberta  ?prioridade=Alta  ?tipo=Defeito  ?projetoId=1  ?responsavelId=4
// ?busca=disco (procura no título e na descrição)
// ?ordenar=titulo|dataCriacao|prazoFinalizacao  &direcao=asc|desc
// Valor inválido em algum parâmetro -> 400

import { Router, Request, Response } from "express";
import { demandas, Demanda, StatusDemanda, PrioridadeDemanda, TipoDemanda } from "./dados";
import { exigirLogin } from "./autenticacao";

const router = Router();

// Valores aceitos em cada filtro (os mesmos definidos em dados.ts).
const statusValidos: StatusDemanda[] = ["Aberta", "Em andamento", "Em revisão", "Concluída", "Cancelada"];
const prioridadesValidas: PrioridadeDemanda[] = ["Crítica", "Alta", "Média", "Baixa"];
const tiposValidos: TipoDemanda[] = ["Tarefa", "Defeito", "Melhoria", "Documentação"];
const camposOrdenaveis = ["titulo", "dataCriacao", "prazoFinalizacao"] as const;

// Devolve os erros com o código HTTP informado e o JSON padronizado.
function erroDeValidacao(res: Response, status: number, erro: string, mensagem: string) {
    return res.status(status).json({
        status,
        erro,
        mensagem
    });
}

// Deixa o texto minúsculo, sem acentos e com hífen virando espaço:
// "Média" e "media" ficam iguais, "Documentação" casa com "documentacao" e "em-andamento" casa com "Em andamento"
// (os links do dashboard usam esse formato com hífen).
function normalizar(texto: string): string {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/-/g, " ")
        .toLowerCase();
}

// Procura o valor digitado entre os valores válidos e devolve o valor oficial (ou undefined se não existir).
function acharValido<T extends string>(valor: string, validos: readonly T[]): T | undefined {
    return validos.find((item) => normalizar(item) === normalizar(valor));
}

// Converte o texto em id (inteiro positivo). Devolve null se não for um id válido.
function lerId(valor: string): number | null {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero > 0 ? numero : null;
}

router.get("/demandas", exigirLogin, (req: Request, res: Response) => {
    // Cada parâmetro precisa ser um texto único: "?status=A&status=B" chegaria como lista e é recusado.
    const nomes = ["status", "prioridade", "tipo", "projetoId", "responsavelId", "busca", "ordenar", "direcao"];
    for (const nome of nomes) {
        const valor = req.query[nome];
        if (valor !== undefined && typeof valor !== "string") {
            return erroDeValidacao(res, 400, "Bad Request", `O parâmetro ${nome} deve ser informado uma única vez, como texto`);
        }
    }

    // Lê o parâmetro como texto; ausente ou vazio vira "" (= sem filtro).
    const ler = (nome: string): string => {
        const valor = req.query[nome];
        return typeof valor === "string" ? valor.trim() : "";
    };

    // Copia o array antes de filtrar e ordenar, para não alterar o original de dados.ts.
    let resultado: Demanda[] = [...demandas];

    // Filtros por valor fixo: se o valor não existir, 400.
    const statusTexto = ler("status");
    if (statusTexto !== "") {
        const status = acharValido(statusTexto, statusValidos);
        if (!status) {
            return erroDeValidacao(res, 400, "Bad Request", "Status deve ser Aberta, Em andamento, Em revisão, Concluída ou Cancelada");
        }
        resultado = resultado.filter((d) => d.status === status);
    }

    const prioridadeTexto = ler("prioridade");
    if (prioridadeTexto !== "") {
        const prioridade = acharValido(prioridadeTexto, prioridadesValidas);
        if (!prioridade) {
            return erroDeValidacao(res, 400, "Bad Request", "Prioridade deve ser Crítica, Alta, Média ou Baixa");
        }
        resultado = resultado.filter((d) => d.prioridade === prioridade);
    }

    const tipoTexto = ler("tipo");
    if (tipoTexto !== "") {
        const tipo = acharValido(tipoTexto, tiposValidos);
        if (!tipo) {
            return erroDeValidacao(res, 400, "Bad Request", "Tipo deve ser Tarefa, Defeito, Melhoria ou Documentação");
        }
        resultado = resultado.filter((d) => d.tipo === tipo);
    }

    // Filtros por id (projeto e responsável).
    const projetoTexto = ler("projetoId");
    if (projetoTexto !== "") {
        const projetoId = lerId(projetoTexto);
        if (projetoId === null) {
            return erroDeValidacao(res, 400, "Bad Request", "projetoId deve ser um número inteiro positivo");
        }
        resultado = resultado.filter((d) => d.projetoId === projetoId);
    }

    const responsavelTexto = ler("responsavelId");
    if (responsavelTexto !== "") {
        const responsavelId = lerId(responsavelTexto);
        if (responsavelId === null) {
            return erroDeValidacao(res, 400, "Bad Request", "responsavelId deve ser um número inteiro positivo");
        }
        resultado = resultado.filter((d) => d.responsavelId === responsavelId);
    }

    // Busca textual: procura no título e na descrição, sem diferenciar maiúsculas nem acentos.
    const busca = ler("busca");
    if (busca !== "") {
        const termo = normalizar(busca);
        resultado = resultado.filter((d) =>
            normalizar(d.titulo).includes(termo) || normalizar(d.descricao).includes(termo)
        );
    }

    // Ordenação: sem "ordenar" mantém a ordem original (por id).
    const ordenarTexto = ler("ordenar");
    if (ordenarTexto !== "") {
        const campo = camposOrdenaveis.find((item) => item === ordenarTexto);
        if (!campo) {
            return erroDeValidacao(res, 400, "Bad Request", "ordenar deve ser titulo, dataCriacao ou prazoFinalizacao");
        }
        const direcao = ler("direcao").toLowerCase();
        if (direcao !== "" && direcao !== "asc" && direcao !== "desc") {
            return erroDeValidacao(res, 400, "Bad Request", "direcao deve ser asc ou desc");
        }
        const fator = direcao === "desc" ? -1 : 1;

        resultado.sort((a, b) => {
            if (campo === "titulo") {
                return fator * a.titulo.localeCompare(b.titulo, "pt-BR");
            }
            const valorA = a[campo];
            const valorB = b[campo];
            // Demandas sem prazo (null) vão sempre para o fim, tanto em asc quanto em desc.
            if (valorA === valorB) return 0;
            if (valorA === null) return 1;
            if (valorB === null) return -1;
            // As datas estão em AAAA-MM-DD / ISO 8601, então comparar como texto funciona.
            return fator * (valorA < valorB ? -1 : 1);
        });
    }

    // Lista vazia também é sucesso: nenhuma demanda bateu com os filtros.
    return res.status(200).json(resultado);
});

export default router;