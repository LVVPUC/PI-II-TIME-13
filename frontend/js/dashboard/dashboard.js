// autor: Guilherme Luis da Silveira

// tela de Dashboard: pede os indicadores ao apiDashboard.js e preenche o HTML com eles.
// o HTML so traz a estrutura: todo numero e toda linha de tabela vem do banco, pela API


// cuidado: sessao.js, apiDashboard.js e este arquivo dividem as mesmas variaveis,
// por isso os nomes daqui sao especificos da tela (ex.: "Dash" no final), com exceção da funcao paraClasse(), comum a tela de detalhes.js

const avisoErroDash = document.querySelector("#dash-erro");

// objeto do Bootstrap que controla o modal (#modal-lista-dash do dashboard.html)
const modalListaDash = new bootstrap.Modal(document.querySelector("#modal-lista-dash"));
const tituloModalDash = document.querySelector("#modal-lista-titulo");

// resposta da API guardada depois de carregar, para o modal usar no clique
// fica null enquanto carrega ou se der erro
let dadosDash = null;

// Funções auxiliares

// "2026-10-16" (ou "2026-10-16T09:30:00") vira "16/10/2026"
// usa so o texto, sem new Date(), para o fuso horario nao trocar o dia
function formatarDataDash(texto) {
    if (!texto) return null;
    const [ano, mes, dia] = texto.slice(0, 10).split("-");
    return `${dia}/${mes}/${ano}`;
}

// "Em andamento" vira "em-andamento" e "Crítica" vira "critica",
// para montar as classes que ja existem no padrao.css (status-em-andamento, prioridade-critica)
function paraClasse(texto) {
    return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replaceAll(" ", "-");
}

// cria uma celula <td>; sem valor, mostra o texto cinza do .sem-valor
// textContent (e nao innerHTML) garante que um titulo digitado com <tags> apareca como texto
function celulaDash(valor, textoSemValor) {
    const td = document.createElement("td");
    if (valor === null || valor === undefined || valor === "") {
        td.textContent = textoSemValor || "—";
        td.classList.add("sem-valor");
    } else {
        td.textContent = valor;
    }
    return td;
}

// celula com a etiqueta colorida (ex.: prefixo "status" + "Aberta" -> class "status-aberta")
function celulaEtiquetaDash(valor, prefixo) {
    const td = document.createElement("td");
    const etiqueta = document.createElement("span");
    etiqueta.className = `etiqueta alinhamento-etiqueta ${prefixo}-${paraClasse(valor)}`;
    etiqueta.textContent = valor;
    td.appendChild(etiqueta);
    return td;
}

// celula do titulo com link para os detalhes da demanda
function celulaTituloDash(demanda) {
    const td = document.createElement("td");
    const link = document.createElement("a");
    link.href = `detalhes.html?id=${demanda.id}`;
    link.textContent = demanda.titulo;
    td.appendChild(link);
    return td;
}

// tabela sem nenhuma demanda: uma linha so, ocupando todas as colunas
function linhaVaziaDash(tbody, colunas, mensagem) {
    const tr = document.createElement("tr");
    const td = celulaDash(null, mensagem);
    td.colSpan = colunas;
    tr.appendChild(td);
    tbody.appendChild(tr);
}

// Preenchimento da tela 

// cards de status: cada card tem data-categoria com o nome do status
function preencherStatusDash(porStatus) {
    document.querySelectorAll("#dash-por-status [data-categoria]").forEach(card => {
        card.querySelector(".numero-grande").textContent = porStatus[card.dataset.categoria] ?? 0;
    });
}

// barras de prioridade e de tipo: a maior quantidade fica com 100% e as outras proporcionais
function preencherDistribuicaoDash(idLista, contagem) {
    const maior = Math.max(...Object.values(contagem));
    document.querySelectorAll(`#${idLista} li`).forEach(li => {
        const valor = contagem[li.dataset.categoria] ?? 0;
        // maior = 0 quando nao ha demandas: evita dividir por zero
        const largura = maior > 0 ? Math.round((valor / maior) * 100) : 0;
        li.querySelector(".lista-distribuicao-valor").textContent = valor;
        li.querySelector(".barra-preenchida").style.width = largura + "%";
    });
}

// tabela do modal: as mesmas 7 colunas para as 3 listas
// Titulo, Tipo, Prioridade, Status, Projeto, Responsavel, Prazo
function preencherTabelaModalDash(demandas) {
    const tbody = document.querySelector("#dash-tabela-modal");
    tbody.innerHTML = ""; // limpa a lista do card clicado antes
    if (demandas.length === 0) {
        linhaVaziaDash(tbody, 7, "Nenhuma demanda nesta lista.");
        return;
    }
    for (const d of demandas) {
        const tr = document.createElement("tr");
        tr.appendChild(celulaTituloDash(d));
        tr.appendChild(celulaDash(d.tipo));
        tr.appendChild(celulaEtiquetaDash(d.prioridade, "prioridade"));
        tr.appendChild(celulaEtiquetaDash(d.status, "status"));
        tr.appendChild(celulaDash(d.nome_projeto));
        tr.appendChild(celulaDash(d.nome_responsavel, "Não atribuído"));
        tr.appendChild(celulaDash(formatarDataDash(d.prazoFinalizacao), "Sem prazo"));
        tbody.appendChild(tr);
    }
}

// clique num card do topo: troca o titulo, preenche a tabela com a lista do card e abre o modal
// botao.dataset.lista = "criticasEmAberto", "proximasDoPrazo" ou "atrasadas" (mesmo nome da resposta da API)
function abrirListaDash(botao) {
    if (dadosDash === null) return; // dados ainda nao chegaram (ou deu erro): nao abre vazio
    tituloModalDash.textContent = botao.dataset.titulo;
    preencherTabelaModalDash(dadosDash[botao.dataset.lista].demandas);
    modalListaDash.show();
}

// erro da API (400, 401, 500...) ou servidor desligado: a mensagem aparece na tela, nao so no console
function mostrarErroDash(mensagem) {
    avisoErroDash.textContent = mensagem;
    avisoErroDash.hidden = false;
}

// Inicialização

async function carregarDashboard() {
    try {
        const dados = await buscarDashboard();

        document.querySelector("#dash-total").textContent = dados.total;
        document.querySelector("#dash-criticas-qtd").textContent = dados.criticasEmAberto.quantidade;
        document.querySelector("#dash-proximas-qtd").textContent = dados.proximasDoPrazo.quantidade;
        document.querySelector("#dash-atrasadas-qtd").textContent = dados.atrasadas.quantidade;

        preencherStatusDash(dados.porStatus);
        preencherDistribuicaoDash("dash-por-prioridade", dados.porPrioridade);
        preencherDistribuicaoDash("dash-por-tipo", dados.porTipo);
        // texto da dica do card Concluida (aparece com o mouse em cima)
        document.querySelector("#dash-dica-concluidas").textContent =
            `${dados.concluidas.dentroDoPrazo.quantidade} NO PRAZO · ${dados.concluidas.foraDoPrazo.quantidade} FORA DO PRAZO`;

        // guarda a resposta para o modal usar quando um card for clicado
        dadosDash = dados;

    } catch (erro) {
        // mostra no console o erro real (ajuda a diferenciar falha de conexao de erro no codigo)
        console.error(erro);
        // 401: sessão expirada ou ninguém logado, vai direto para o login (igual ao detalhes.js)
        if (erro.status === 401) {
            window.location.href = "../index.html";
            return;
        }
        // sem status: o fetch nem chegou ao servidor (desligado, porta errada)
        if (!erro.status) {
            mostrarErroDash("Não foi possível conectar ao servidor.");
            return;
        }
        mostrarErroDash(erro.message);
    }
}

// liga o clique dos 3 cards do topo ao modal ([data-lista] = so os cards que abrem o modal)
document.querySelectorAll("[data-lista]").forEach(botao => {
    botao.addEventListener("click", () => abrirListaDash(botao));
});

carregarDashboard();