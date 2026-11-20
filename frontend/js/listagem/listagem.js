// Autor: Arthur De Souza

// Tela de listagem: busca as demandas no servidor (GET /demandas) e monta a tabela.
// Filtros, busca e ordenação vão para o servidor pela query string; quem filtra é o backend.
// O sessao.js (carregado antes) mostra o nome, faz o "Sair" e deixa a promessa "sessaoAtual".
// cuidado: os scripts de uma pagina dividem as mesmas variaveis, entao nao repetir nomes do sessao.js
// (nomeUsuario, linkSair, conferirSessao, sair, sessaoAtual)

const API = `http://${location.hostname}:3000`;

const botaoNovaDemanda = document.querySelector("#botao-nova-demanda");
const campoBusca = document.querySelector("#filtro-busca");
const selectStatus = document.querySelector("#filtro-status");
const selectPrioridade = document.querySelector("#filtro-prioridade");
const selectTipo = document.querySelector("#filtro-tipo");
const selectProjeto = document.querySelector("#filtro-projeto");
const selectResponsavel = document.querySelector("#filtro-responsavel");
const corpoTabela = document.querySelector("#corpo-tabela");
const cabecalhosOrdenaveis = document.querySelectorAll("[data-campo]");

// ordenação atual: campo vazio = ordem original do servidor (por id)
let campoOrdenado = "";
let direcaoOrdenada = "asc";

// "Em andamento" -> "em-andamento", "Crítica" -> "critica" (monta a classe da etiqueta: status-em-andamento)
function virarClasse(texto) {
    return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ /g, "-");
}

// "2026-10-12T09:30:00" ou "2026-10-12" -> "12/10/2026" (corta o texto em vez de usar Date, para o fuso não mudar o dia)
function formatarData(texto) {
    if (!texto) {
        return "—";
    }
    const [ano, mes, dia] = texto.slice(0, 10).split("-");
    return `${dia}/${mes}/${ano}`;
}

// textContent não interpreta HTML: um título com <script> aparece como texto
function criarCelula(texto, classe) {
    const celula = document.createElement("td");
    celula.textContent = texto;
    if (classe) {
        celula.className = classe;
    }
    return celula;
}

// as classes prioridade-* e status-* vêm do padrao.css
function criarCelulaEtiqueta(texto, prefixo) {
    const celula = document.createElement("td");
    const etiqueta = document.createElement("span");
    etiqueta.className = `etiqueta alinhamento-etiqueta ${prefixo}-${virarClasse(texto)}`;
    etiqueta.textContent = texto;
    celula.appendChild(etiqueta);
    return celula;
}

// mensagem que ocupa a linha inteira (carregando, vazio ou erro)
function mostrarMensagem(mensagem) {
    corpoTabela.innerHTML = "";
    const linha = document.createElement("tr");
    const celula = criarCelula(mensagem, "sem-valor");
    celula.colSpan = 8;
    linha.appendChild(celula);
    corpoTabela.appendChild(linha);
}

// mesmo jeito do botão Editar no detalhes.js: o botão é um link, então tira o href e marca como desabilitado
function bloquearBotaoNovaDemanda() {
    botaoNovaDemanda.removeAttribute("href");
    botaoNovaDemanda.setAttribute("aria-disabled", "true");
    botaoNovaDemanda.classList.add("disabled");
    botaoNovaDemanda.title = "Membros da equipe não podem cadastrar demandas";
}

// monta a query string só com o que foi preenchido e pede a lista
async function buscarDemandas(filtros) {
    const parametros = new URLSearchParams();
    for (const nome in filtros) {
        if (filtros[nome] !== "") {
            parametros.set(nome, filtros[nome]);
        }
    }
    // credentials: "include" manda o cookie do login junto (sem ele a rota responde 401)
    const resposta = await fetch(`${API}/demandas?${parametros.toString()}`, { credentials: "include" });
    const dados = await resposta.json();
    if (!resposta.ok) {
        // a mensagem vem pronta do servidor
        throw new Error(dados.mensagem);
    }
    return dados;
}

function lerFiltros() {
    return {
        busca: campoBusca.value.trim(),
        status: selectStatus.value,
        prioridade: selectPrioridade.value,
        tipo: selectTipo.value,
        projetoId: selectProjeto.value,
        responsavelId: selectResponsavel.value,
        ordenar: campoOrdenado,
        direcao: campoOrdenado === "" ? "" : direcaoOrdenada
    };
}

function desenharTabela(demandas) {
    corpoTabela.innerHTML = "";
    if (demandas.length === 0) {
        mostrarMensagem("Nenhuma demanda encontrada.");
        return;
    }
    for (const demanda of demandas) {
        const linha = document.createElement("tr");

        // o título é link para a tela de detalhes, levando o id da demanda na URL (?id=)
        const celulaTitulo = document.createElement("td");
        const link = document.createElement("a");
        link.href = `detalhes.html?id=${demanda.id}`;
        link.className = "demandas-link";
        link.textContent = demanda.titulo;
        celulaTitulo.appendChild(link);
        linha.appendChild(celulaTitulo);

        linha.appendChild(criarCelula(demanda.tipo));
        linha.appendChild(criarCelulaEtiqueta(demanda.prioridade, "prioridade"));
        linha.appendChild(criarCelulaEtiqueta(demanda.status, "status"));
        linha.appendChild(criarCelula(demanda.projetoNome));
        if (demanda.responsavelNome) {
            linha.appendChild(criarCelula(demanda.responsavelNome));
        } else {
            linha.appendChild(criarCelula("Não atribuído", "sem-valor"));
        }
        linha.appendChild(criarCelula(formatarData(demanda.dataCriacao)));
        linha.appendChild(criarCelula(formatarData(demanda.prazoFinalizacao)));

        corpoTabela.appendChild(linha);
    }
}

async function carregar() {
    mostrarMensagem("Carregando...");
    try {
        desenharTabela(await buscarDemandas(lerFiltros()));
    } catch (erro) {
        mostrarMensagem(erro.message || "Não foi possível conectar ao servidor.");
    }
}

// as opções de Projeto e Responsável saem das próprias demandas que o servidor devolveu:
// assim cada perfil só vê no filtro os projetos que aparecem para ele
function preencherFiltrosDinamicos(demandas) {
    // Map evita repetir o mesmo id (várias demandas no mesmo projeto)
    const projetos = new Map();
    const responsaveis = new Map();
    for (const demanda of demandas) {
        projetos.set(String(demanda.projetoId), demanda.projetoNome);
        if (demanda.responsavelId !== null) {
            responsaveis.set(String(demanda.responsavelId), demanda.responsavelNome);
        }
    }
    for (const [id, nome] of projetos) {
        selectProjeto.add(new Option(nome, id));
    }
    for (const [id, nome] of responsaveis) {
        selectResponsavel.add(new Option(nome, id));
    }
}

// sem acento, minúsculo e com hífen virando espaço: "em-andamento" casa com "Em andamento"
function simplificar(texto) {
    return texto.replace(/-/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// o dashboard manda para cá com filtro na URL (ex.: listagem.html?status=em-andamento&prioridade=critica)
function aplicarFiltrosDaUrl() {
    const parametros = new URLSearchParams(location.search);
    const selects = {
        status: selectStatus,
        prioridade: selectPrioridade,
        tipo: selectTipo,
        projetoId: selectProjeto,
        responsavelId: selectResponsavel
    };
    for (const nome in selects) {
        const valor = parametros.get(nome);
        if (!valor) {
            continue;
        }
        for (const opcao of selects[nome].options) {
            if (simplificar(opcao.value) === simplificar(valor)) {
                selects[nome].value = opcao.value;
            }
        }
    }
}

// ▲ ou ▼ no cabeçalho ordenado e ⇅ nos outros
function atualizarSetas() {
    for (const cabecalho of cabecalhosOrdenaveis) {
        const seta = cabecalho.querySelector(".seta-ordenar");
        if (cabecalho.dataset.campo !== campoOrdenado) {
            seta.textContent = "⇅";
        } else {
            seta.textContent = direcaoOrdenada === "asc" ? "▲" : "▼";
        }
    }
}

// clicar no cabeçalho: o primeiro clique ordena crescente, o segundo inverte
for (const cabecalho of cabecalhosOrdenaveis) {
    cabecalho.addEventListener("click", () => {
        if (campoOrdenado === cabecalho.dataset.campo) {
            direcaoOrdenada = direcaoOrdenada === "asc" ? "desc" : "asc";
        } else {
            campoOrdenado = cabecalho.dataset.campo;
            direcaoOrdenada = "asc";
        }
        atualizarSetas();
        carregar();
    });
}

for (const select of [selectStatus, selectPrioridade, selectTipo, selectProjeto, selectResponsavel]) {
    select.addEventListener("change", carregar);
}

// busca: espera 300 ms sem digitar antes de pedir (senão faria um pedido por letra)
let temporizadorBusca;
campoBusca.addEventListener("input", () => {
    clearTimeout(temporizadorBusca);
    temporizadorBusca = setTimeout(carregar, 300);
});

async function iniciar() {
    // espera o sessao.js descobrir quem está logado (null = ninguém logado ou servidor desligado)
    const usuario = await sessaoAtual;
    if (usuario && usuario.perfil === "Membro da Equipe") {
        bloquearBotaoNovaDemanda();
    }
    try {
        // primeira busca sem filtro, só para saber quais projetos e responsáveis existem para este perfil
        preencherFiltrosDinamicos(await buscarDemandas({}));
        aplicarFiltrosDaUrl();
    } catch (erro) {
        mostrarMensagem(erro.message || "Não foi possível conectar ao servidor.");
        return;
    }
    carregar();
}

iniciar();