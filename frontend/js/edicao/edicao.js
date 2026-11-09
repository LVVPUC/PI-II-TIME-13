//Autor: Felipe Piva Silva - 26006616
// ============================================================
// 1) SELEÇÃO DOS ELEMENTOS DO HTML
// ============================================================
// Obs.: estas constantes guardam o ELEMENTO (o campo em si), não o valor digitado.
// O valor só é lido dentro do evento de submit, com ".value".
const formulario = document.querySelector("#form-editar");
const campoTitulo = document.querySelector("#titulo");
const campoDescricao = document.querySelector("#descricao");
const campoTipo = document.querySelector("#select-tipo");
const campoPrioridade = document.querySelector("#select-prioridade");
const campoProjeto = document.querySelector("#select-projeto");
const campoResponsavel = document.querySelector("#select-responsavel");
const campoPrazo = document.querySelector("#prazo-finalizacao");
const campoStatus = document.querySelector("#select-status");
const avisoEdicao = document.querySelector("#aviso-edicao");
const botaoSalvar = formulario.querySelector('button[type="submit"]');
const botaoLimpar = formulario.querySelector('button[type="reset"]');
// O ID vem da URL: edicao.html?id=12. Sem ele não sabemos qual demanda carregar.
const apiEdicao = `http://${location.hostname}:3000`;
const demandaId = Number(new URLSearchParams(location.search).get("id"));
// "completa": administrador/líder; "status": membro responsável; "nenhuma": só leitura.
let permissaoEdicao = "nenhuma";
// Um prazo que já venceu pode permanecer igual durante a edição de outros campos.
let prazoOriginal = "";

// Todas as consultas incluem o cookie de login. Respostas 4xx/5xx viram mensagens na tela.
async function consultarEdicao(caminho, opcoes = {}) {
    const resposta = await fetch(apiEdicao + caminho, { credentials: "include", ...opcoes });
    if (!resposta.headers.get("content-type")?.includes("application/json")) {
        throw new Error("A rota " + apiEdicao + caminho + " respondeu HTTP " + resposta.status +
            " sem JSON. Confira o endereço do site e do backend.");
    }
    const dados = await resposta.json();
    if (!resposta.ok) throw new Error(dados.mensagem || "Não foi possível consultar o servidor");
    return dados;
}

// Os campos começam desabilitados no HTML e só são liberados depois da resposta da API.
// Esta regra melhora a interface; o PUT confere a permissão novamente no servidor.
function ajustarPermissao(permissao) {
    permissaoEdicao = permissao;
    formulario.querySelectorAll("input, select").forEach(campo => {
        campo.disabled = permissao !== "completa";
    });
    campoStatus.disabled = permissao === "nenhuma";
    botaoSalvar.disabled = permissao === "nenhuma";
    botaoLimpar.disabled = permissao !== "completa";
    if (permissao === "nenhuma") avisoEdicao.textContent = "Você pode consultar esta demanda, mas não tem permissão para editá-la.";
    if (permissao === "status") avisoEdicao.textContent = "Você pode alterar apenas o status desta demanda.";
}

// Quando o projeto muda, também mudam os usuários que podem ser atribuídos.
async function carregarResponsaveisEdicao(responsavelSelecionado = "") {
    campoResponsavel.replaceChildren(new Option("Sem responsável", ""));
    if (!campoProjeto.value || permissaoEdicao !== "completa") return;
    const projetoId = campoProjeto.value;
    const usuarios = await consultarEdicao("/projetos/" + projetoId + "/usuarios");
    if (campoProjeto.value !== projetoId) return;
    usuarios.forEach(usuario => campoResponsavel.add(new Option(usuario.nome, String(usuario.id))));
    campoResponsavel.value = String(responsavelSelecionado || "");
}

// Mostra apenas o status atual, a próxima etapa do fluxo e, para quem pode,
// a opção de cancelar. O backend repete essa validação ao salvar.
function limitarStatus(statusAtual, permissao) {
    const proximos = {
        "Aberta": "Em andamento",
        "Em andamento": "Em revisão",
        "Em revisão": "Concluída"
    };
    [...campoStatus.options].forEach(opcao => {
        const atual = opcao.value === statusAtual;
        const seguinte = opcao.value === proximos[statusAtual];
        const retornoRevisao = permissao === "completa" && statusAtual === "Em revisão" &&
            opcao.value === "Em andamento";
        const cancelar = permissao === "completa" && opcao.value === "Cancelada" &&
            statusAtual !== "Concluída" && statusAtual !== "Cancelada";
        opcao.disabled = !atual && !seguinte && !retornoRevisao && !cancelar;
    });
    campoStatus.value = statusAtual;
}

// Carrega os dados atuais pelo GET /demandas/:id e preenche o formulário.
// O backend acrescenta permissaoEdicao à demanda, calculada pelo perfil e pelo projeto.
async function iniciarEdicao() {
    ajustarPermissao("nenhuma");
    avisoEdicao.textContent = "";
    if (!Number.isSafeInteger(demandaId) || demandaId <= 0) {
        avisoEdicao.textContent = "Abra a edição a partir de uma demanda válida.";
        return;
    }
    try {
        const demanda = await consultarEdicao("/demandas/" + demandaId);
        const permissao = demanda.permissaoEdicao;
        document.querySelector("#titulo-demanda").textContent = "Editar Demanda #" + demanda.id;
        campoTitulo.value = demanda.titulo;
        campoDescricao.value = demanda.descricao;
        campoTipo.value = demanda.tipo;
        campoPrioridade.value = demanda.prioridade;
        campoPrazo.value = demanda.prazoFinalizacao || "";
        prazoOriginal = campoPrazo.value;
        const projetos = await consultarEdicao("/projetos");
        campoProjeto.replaceChildren(new Option("Escolha um projeto", ""));
        projetos.forEach(projeto => campoProjeto.add(new Option(projeto.nome, String(projeto.id))));
        campoProjeto.value = String(demanda.projetoId);
        if (permissao !== "completa") {
            // Quem não pode atribuir responsável vê o ID atual, sem consultar a lista de usuários.
            campoResponsavel.replaceChildren(new Option(
                demanda.responsavelId === null ? "Sem responsável" : "Responsável #" + demanda.responsavelId,
                demanda.responsavelId === null ? "" : String(demanda.responsavelId)
            ));
        }
        ajustarPermissao(permissao);
        if (permissao === "completa") await carregarResponsaveisEdicao(demanda.responsavelId);
        limitarStatus(demanda.status, permissao);
        atualizarAvisoTitulo();
        atualizarAvisoDescricao();
    } catch (erro) {
        ajustarPermissao("nenhuma");
        avisoEdicao.textContent = erro.message;
    }
}
campoProjeto.addEventListener("change", async () => {
    try {
        await carregarResponsaveisEdicao();
    } catch (erro) {
        avisoEdicao.textContent = erro.message;
    }
});
iniciarEdicao();
// Divs vazias do HTML onde as mensagens de erro serão escritas
const erroTitulo = document.querySelector("#erroTitulo");
const erroDescricao = document.querySelector("#erroDescricao");
const erroTipo = document.querySelector("#erroTipo");
const erroPrioridade = document.querySelector("#erroPrioridade");
const erroProjeto = document.querySelector("#erroProjeto");
const erroPrazo = document.querySelector("#erroPrazo");
const erroStatus = document.querySelector("#erroStatus");
const dicaPrazo = document.querySelector("#dica-prazo");
// O responsável fica de fora de propósito, pois é opcional.
// O prazo também é opcional, mas quando preenchido é validado (ver seção 4).
// Arrays usados para limpar todos os erros de uma vez (ver limparErros).
// Título e descrição NÃO estão aqui: eles têm contador próprio (ver seção 3),
// que não pode ser apagado a cada envio.
const camposComErro = [
    campoTipo,
    campoPrioridade,
    campoProjeto,
    campoPrazo,
    campoStatus
];
const mensagensDeErro = [
    erroTipo,
    erroPrioridade,
    erroProjeto,
    erroPrazo,
    erroStatus
];
// ============================================================
// 2) FUNÇÕES AUXILIARES
// ============================================================
// Marca o campo como inválido e mostra a mensagem.
// "is-invalid" é uma classe do Bootstrap: deixa a borda vermelha e faz o
// ".invalid-feedback" que vem logo depois do campo ficar visível.
function mostrarErro(campo, elementoErro, mensagem) {
    campo.classList.add("is-invalid");
    elementoErro.innerText = mensagem;
}
// Reseta o estado visual antes de cada nova validação,
function limparErros() {
    camposComErro.forEach(function (campo) {
        campo.classList.remove("is-invalid");
    });
    mensagensDeErro.forEach(function (elementoErro) {
        elementoErro.innerText = "";
    });
    dicaPrazo.classList.remove("oculto");
}
// Devolve a data de hoje no formato "AAAA-MM-DD", o mesmo do <input type="date">.
//Aqui usamos a data local do usuário.
function dataDeHoje() {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0"); // getMonth() começa em 0
    const dia = String(agora.getDate()).padStart(2, "0");
    return ano + "-" + mes + "-" + dia;
}
const feriadosPorAno = new Map();
async function consultarFeriadosNacionais(ano) {
    const feriadosEmCache = feriadosPorAno.get(ano);
    if (feriadosEmCache !== undefined) {
        return feriadosEmCache;
    }
    const resposta = await fetch(`https://brasilapi.com.br/api/feriados/v1/${ano}`);
    if (!resposta.ok) {
        throw new Error("Não foi possível consultar os feriados nacionais");
    }
    const feriados = await resposta.json();
    feriadosPorAno.set(ano, feriados);
    return feriados;
}
async function ehFeriadoNacional(data) {
    const ano = Number(data.slice(0, 4));
    const feriados = await consultarFeriadosNacionais(ano);
    return feriados.some(function (feriado) {
        return feriado.date === data;
    });
}
// ============================================================
// 3) CONTADORES DE CARACTERES (TÍTULO E DESCRIÇÃO)
// ============================================================
// Limites de cada campo (ajuste conforme o que o enunciado pedir).
const MINIMO_TITULO = 5;
const MAXIMO_TITULO = 50;
const MINIMO_DESCRICAO = 10;
const MAXIMO_DESCRICAO = 200;
// Devolve a mensagem de erro ou null se o texto estiver válido.
function validarTexto(valor, mensagemObrigatorio, minimo, maximo) {
    const tamanho = valor.trim().length;
    if (tamanho === 0) {
        return mensagemObrigatorio;
    }
    if (tamanho < minimo) {
        return `Mínimo: ${minimo} caracteres - [${tamanho}]`;
    }
    if (tamanho > maximo) {
        return `Máximo: ${maximo} caracteres - [${tamanho}]`;
    }
    return null;
}
// Mostra o erro (vermelho) ou o contador (neutro) no mesmo espaço.
function atualizarAviso(campo, elementoErro, mensagemObrigatorio, minimo, maximo) {
    const valor = campo.value;
    const erro = validarTexto(valor, mensagemObrigatorio, minimo, maximo);
    if (erro !== null) {
        campo.classList.add("is-invalid");
        elementoErro.textContent = erro;
        elementoErro.classList.add("invalid-feedback");
        elementoErro.classList.remove("form-text");
    }
    else {
        campo.classList.remove("is-invalid");
        elementoErro.textContent = `${valor.trim().length}/${maximo}`;
        elementoErro.classList.remove("invalid-feedback");
        elementoErro.classList.add("form-text");
    }
}
// Contador neutro, sem erro (usado quando a página abre com o campo vazio).
function mostrarContadorInicial(campo, elementoErro, maximo) {
    campo.classList.remove("is-invalid");
    elementoErro.textContent = `0/${maximo}`;
    elementoErro.classList.remove("invalid-feedback");
    elementoErro.classList.add("form-text");
}
// Atalhos para cada campo, para não repetir os parâmetros.
function atualizarAvisoTitulo() {
    atualizarAviso(campoTitulo, erroTitulo, "Título é um campo obrigatório", MINIMO_TITULO, MAXIMO_TITULO);
}
function atualizarAvisoDescricao() {
    atualizarAviso(campoDescricao, erroDescricao, "Descrição é um campo obrigatório", MINIMO_DESCRICAO, MAXIMO_DESCRICAO);
}
// Atualiza a cada letra digitada
campoTitulo.addEventListener("input", atualizarAvisoTitulo);
campoDescricao.addEventListener("input", atualizarAvisoDescricao);
// Estado ao abrir a página.
// Na edição os campos normalmente já vêm preenchidos, então mostra o contador real.
if (campoTitulo.value.trim() === "") {
    mostrarContadorInicial(campoTitulo, erroTitulo, MAXIMO_TITULO);
}
else {
    atualizarAvisoTitulo();
}
if (campoDescricao.value.trim() === "") {
    mostrarContadorInicial(campoDescricao, erroDescricao, MAXIMO_DESCRICAO);
}
else {
    atualizarAvisoDescricao();
}
// ============================================================
// 4) VALIDAÇÃO NO ENVIO DO FORMULÁRIO
// ============================================================
formulario.addEventListener("submit", async function (event) {
    // Impede o comportamento padrão (recarregar a página) para podermos validar antes
    event.preventDefault();
    if (permissaoEdicao === "nenhuma") return;
    if (permissaoEdicao === "status") {
        // Membro responsável envia somente o status. Enviar outros campos seria recusado pelo PUT.
        botaoSalvar.disabled = true;
        try {
            await consultarEdicao("/demandas/" + demandaId, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: campoStatus.value })
            });
            // PRÓXIMO PASSO: após salvar, mostrar confirmação em um balão/modal;
            // clicar em OK deverá levar ao dashboard, também para edição só de status.
            await iniciarEdicao();
            avisoEdicao.textContent = "Status atualizado com sucesso.";
        } catch (erro) {
            avisoEdicao.textContent = erro.message;
            botaoSalvar.disabled = false;
        }
        return;
    }
    // Administrador e líder enviam o formulário completo após as validações existentes.
    limparErros();
    // trim() remove espaços das pontas, evitando que "     " passe como texto válido.
    const titulo = campoTitulo.value.trim();
    const descricao = campoDescricao.value.trim();
    const tipo = campoTipo.value;
    const prioridade = campoPrioridade.value;
    const projeto = campoProjeto.value;
    const prazo = campoPrazo.value; // vem como "AAAA-MM-DD" ou "" se estiver vazio
    const status = campoStatus.value;
    // "Flag" de controle: começa true e vira false se qualquer regra falhar.
    let formValido = true;
    // Título: usa a mesma validação do contador (obrigatório, mínimo e máximo).
    // atualizarAvisoTitulo() mostra o erro, ou mantém o contador se estiver tudo certo.
    if (validarTexto(titulo, "Título é um campo obrigatório", MINIMO_TITULO, MAXIMO_TITULO) !== null) {
        formValido = false;
    }
    atualizarAvisoTitulo();
    // Descrição: mesma lógica do título.
    if (validarTexto(descricao, "Descrição é um campo obrigatório", MINIMO_DESCRICAO, MAXIMO_DESCRICAO) !== null) {
        formValido = false;
    }
    atualizarAvisoDescricao();
    // Selects: a primeira opção tem value="", então vazio = usuário não escolheu nada
    if (tipo === "") {
        mostrarErro(campoTipo, erroTipo, "Selecione um tipo");
        formValido = false;
    }
    if (prioridade === "") {
        mostrarErro(campoPrioridade, erroPrioridade, "Selecione uma prioridade");
        formValido = false;
    }
    if (projeto === "") {
        mostrarErro(campoProjeto, erroProjeto, "Selecione um projeto");
        formValido = false;
    }
    // Prazo: opcional. Só valida se algo foi preenchido.
    // Um prazo antigo e vencido pode continuar igual; apenas um novo prazo passado é bloqueado.
    if (prazo !== "" && prazo !== prazoOriginal && prazo < dataDeHoje()) {
        mostrarErro(campoPrazo, erroPrazo, "O prazo não pode ser uma data no passado");
        dicaPrazo.classList.add("oculto");
        formValido = false;
    }
    if (prazo !== "" && prazo !== prazoOriginal && prazo >= dataDeHoje()) {
        try {
            if (await ehFeriadoNacional(prazo)) {
                mostrarErro(campoPrazo, erroPrazo, "O dia selecionado é um feriado nacional");
                dicaPrazo.classList.add("oculto");
                formValido = false;
            }
        }
        catch (erro) {
            mostrarErro(campoPrazo, erroPrazo, "Não foi possível verificar o feriado nacional. Tente novamente");
            dicaPrazo.classList.add("oculto");
            formValido = false;
        }
    }
    // Status: obrigatório. O erro aparece no campo de status
    if (status === "") {
        mostrarErro(campoStatus, erroStatus, "Selecione um status");
        formValido = false;
    }
    if (formValido) {
        // O PUT grava no Oracle; após o sucesso, recarregamos os valores e as permissões atuais.
        botaoSalvar.disabled = true;
        avisoEdicao.textContent = "";
        try {
            await consultarEdicao("/demandas/" + demandaId, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    titulo, descricao, tipo, prioridade, projetoId: Number(projeto),
                    responsavelId: campoResponsavel.value ? Number(campoResponsavel.value) : null,
                    prazoFinalizacao: prazo || null, status
                })
            });
            // PRÓXIMO PASSO: substituir a mensagem no rodapé por um balão/modal
            // de "Demanda editada com sucesso"; após OK, abrir o dashboard.
            await iniciarEdicao();
            avisoEdicao.textContent = "Demanda atualizada com sucesso.";
        } catch (erro) {
            avisoEdicao.textContent = erro.message;
            botaoSalvar.disabled = false;
        }
    }
});

// ============================================================
// 5) VALIDAÇÃO NO RESET DO FORMULÁRIO
// ============================================================
formulario.addEventListener("reset", function (event) {
    // Recarrega do banco em vez de voltar aos campos vazios originais do HTML.
    event.preventDefault();
    limparErros();
    iniciarEdicao();
});
