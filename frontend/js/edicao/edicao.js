//Autor: Felipe Piva Silva - 26006616

// 1) SELEÇÃO DOS ELEMENTOS DO HTML

// estas constantes guardam o ELEMENTO (o campo em si), não o valor digitado.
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
const statusFinal = document.querySelector("#status-final");
const avisoEdicao = document.querySelector("#aviso-edicao");
const avisoErroEdicao = document.querySelector("#erro-edicao");
const confirmacaoEdicao = new bootstrap.Modal(document.querySelector("#confirmacao-edicao"));
const botaoConfirmar = document.querySelector("#confirmar-edicao");
const botaoSalvar = formulario.querySelector('button[type="submit"]');
const botaoLimpar = formulario.querySelector('button[type="reset"]');
const botaoVoltar = document.querySelector(".btn-voltar");
// O ID vem da URL: edicao.html?id=12. Sem ele não sabemos qual demanda carregar.
const idDaUrl = new URLSearchParams(location.search).get("id");
const demandaId = Number(idDaUrl);
let dadosPendentes = null;
// Volta aos detalhes da mesma demanda; sem ID válido, mantém o destino padrão da lista.
if (/^[1-9]\d*$/.test(idDaUrl || "") && Number.isSafeInteger(demandaId)) {
    botaoVoltar.href = "detalhes.html?id=" + encodeURIComponent(demandaId);
}
// "completa": administrador/líder; "status": membro do projeto; "nenhuma": só leitura.
let permissaoEdicao = "nenhuma";
let statusOriginal = "";
// Um prazo que já venceu pode permanecer igual durante a edição de outros campos.
let prazoOriginal = "";

function mostrarErroEdicao(erro, erroDeFormulario = false) {
    if (erro.status === 401) {
        window.location.href = "../index.html";
        return;
    }
    // Somente erros de gravação são associados aos campos; erros de carga ficam no topo.
    if (erroDeFormulario && [400, 409].includes(erro.status)) {
        const campos = [
            [/^Título/i, campoTitulo, erroTitulo],
            [/^Descrição/i, campoDescricao, erroDescricao],
            [/^Tipo/i, campoTipo, erroTipo],
            [/^Prioridade/i, campoPrioridade, erroPrioridade],
            [/^Projeto/i, campoProjeto, erroProjeto],
            [/^(Responsável|Atribua um responsável|Demandas em andamento ou em revisão precisam de responsável)/i, campoResponsavel, erroResponsavel],
            [/^(Prazo|Informe um prazo)/i, campoPrazo, erroPrazo],
            [/^(Status|Transição)/i, campoStatus, erroStatus]
        ];
        // Membro só altera status; a mensagem deve ficar junto do controle disponível.
        const campo = permissaoEdicao === "status"
            ? [/./, campoStatus, erroStatus]
            : campos.find(([padrao]) => padrao.test(erro.message));
        if (campo) {
            mostrarErro(campo[1], campo[2], erro.message);
            if (campo[1] === campoPrazo) dicaPrazo.classList.add("oculto");
            campo[1].scrollIntoView({ behavior: "smooth", block: "nearest" });
            return;
        }
    }
    const erroDoCliente = [400, 403, 404, 409].includes(erro.status);
    avisoErroEdicao.textContent = erroDoCliente ? erro.message : "Não foi possível conectar ao servidor.";
    avisoErroEdicao.hidden = false;
    avisoErroEdicao.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function limparErroEdicao() {
    avisoErroEdicao.hidden = true;
    avisoErroEdicao.textContent = "";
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
    avisoEdicao.textContent = "";
    if (permissao === "nenhuma") avisoEdicao.textContent = "Você pode consultar esta demanda, mas não tem permissão para editá-la.";
    if (permissao === "status") avisoEdicao.textContent = "Você pode alterar apenas o status desta demanda.";
}

// Quando o projeto muda, também mudam os usuários que podem ser atribuídos.
async function carregarResponsaveisEdicao(responsavelSelecionado = "") {
    limparErroEdicao();
    campoResponsavel.replaceChildren(new Option("Sem responsável", ""));
    if (!campoProjeto.value || permissaoEdicao !== "completa") return;
    const projetoId = campoProjeto.value;
    const usuarios = await usuariosDoProjetoEdicao(projetoId);
    if (campoProjeto.value !== projetoId) return;
    usuarios.forEach(usuario => campoResponsavel.add(new Option(usuario.nome, String(usuario.id))));
    campoResponsavel.value = String(responsavelSelecionado || "");
    ajustarOpcaoSemResponsavel();
}

// Em andamento e em revisão, a demanda não pode ficar sem responsável.
function ajustarOpcaoSemResponsavel() {
    const opcaoSemResponsavel = campoResponsavel.querySelector('option[value=""]');
    if (opcaoSemResponsavel) {
        opcaoSemResponsavel.disabled = campoStatus.value === "Em andamento" || campoStatus.value === "Em revisão";
    }
}

// Mostra o status atual e as transições permitidas. Avançar exige responsável.
// Demandas finalizadas mostram seu estado somente para consulta.
function limitarStatus(statusAtual, permissao) {
    const finalizada = statusAtual === "Concluída" || statusAtual === "Cancelada";
    campoStatus.hidden = finalizada;
    statusFinal.hidden = !finalizada;
    statusFinal.textContent = finalizada ? statusAtual : "";
    if (finalizada) return;
    const proximos = {
        "Aberta": "Em andamento",
        "Em andamento": "Em revisão"
    };
    const selecionado = campoStatus.value;
    [...campoStatus.options].forEach(opcao => {
        const atual = opcao.value === statusAtual;
        const seguinte = permissao !== "nenhuma" &&
            (permissao === "completa" || statusAtual === "Aberta" || statusAtual === "Em andamento") &&
            opcao.value === proximos[statusAtual];
        const retornoRevisao = permissao === "completa" && statusAtual === "Em revisão" &&
            opcao.value === "Em andamento";
        opcao.disabled = !atual && !seguinte && !retornoRevisao;
    });
    campoStatus.value = [...campoStatus.options].some(opcao => opcao.value === selecionado && !opcao.disabled)
        ? selecionado : statusAtual;
    ajustarOpcaoSemResponsavel();
}

// Carrega os dados atuais pelo GET /demandas/:id/edicao e preenche o formulário.
// O backend acrescenta permissaoEdicao à demanda, calculada pelo perfil e pelo projeto.
async function iniciarEdicao() {
    limparErroEdicao();
    ajustarPermissao("nenhuma");
    avisoEdicao.textContent = "";
    try {
        if (!/^[1-9]\d*$/.test(idDaUrl || "") || !Number.isSafeInteger(demandaId)) {
            // Se estiver fora, a falha de conexão tem prioridade sobre o ID ausente/inválido.
            await verificarServidorEdicao();
            mostrarErroEdicao({ status: 400, message: "ID deve ser um número inteiro positivo" });
            return;
        }
        const demanda = await buscarDemandaEdicao(demandaId);
        const permissao = demanda.permissaoEdicao;
        statusOriginal = demanda.status;
        document.querySelector("#titulo-demanda").textContent = "Editar Demanda #" + demanda.id;
        campoTitulo.value = demanda.titulo;
        campoDescricao.value = demanda.descricao;
        campoTipo.value = demanda.tipo;
        campoPrioridade.value = demanda.prioridade;
        campoPrazo.value = demanda.prazoFinalizacao || "";
        prazoOriginal = campoPrazo.value;
        if (permissao === "completa") {
            const projetos = await projetosEdicao();
            campoProjeto.replaceChildren(new Option("Escolha um projeto", ""));
            projetos.forEach(projeto => campoProjeto.add(new Option(projeto.nome, String(projeto.id))));
            campoProjeto.value = String(demanda.projetoId);
        } else {
            campoProjeto.replaceChildren(new Option(demanda.nomeProjeto, String(demanda.projetoId)));
        }
        if (permissao !== "completa") {
            // Quem não pode atribuir responsável vê o nome atual, sem consultar a lista de usuários.
            campoResponsavel.replaceChildren(new Option(
                demanda.responsavelId === null ? "Sem responsável" : demanda.nomeResponsavel,
                demanda.responsavelId === null ? "" : String(demanda.responsavelId)
            ));
        }
        ajustarPermissao(permissao);
        if (demanda.status === "Concluída" || demanda.status === "Cancelada") {
            avisoEdicao.textContent = "Demandas concluídas ou canceladas não podem ser editadas.";
        }
        if (permissao === "completa") await carregarResponsaveisEdicao(demanda.responsavelId);
        limitarStatus(demanda.status, permissao);
        atualizarAvisoTitulo();
        atualizarAvisoDescricao();
    } catch (erro) {
        ajustarPermissao("nenhuma");
        avisoEdicao.textContent = "";
        mostrarErroEdicao(erro);
    }
}
campoProjeto.addEventListener("change", async () => {
    try {
        await carregarResponsaveisEdicao();
        limitarStatus(statusOriginal, permissaoEdicao);
    } catch (erro) {
        mostrarErroEdicao(erro);
    }
});
campoResponsavel.addEventListener("change", () => limitarStatus(statusOriginal, permissaoEdicao));
campoStatus.addEventListener("change", ajustarOpcaoSemResponsavel);
iniciarEdicao();
// Divs vazias do HTML onde as mensagens de erro serão escritas
const erroTitulo = document.querySelector("#erroTitulo");
const erroDescricao = document.querySelector("#erroDescricao");
const erroTipo = document.querySelector("#erroTipo");
const erroPrioridade = document.querySelector("#erroPrioridade");
const erroProjeto = document.querySelector("#erroProjeto");
const erroResponsavel = document.querySelector("#erroResponsavel");
const erroPrazo = document.querySelector("#erroPrazo");
const erroStatus = document.querySelector("#erroStatus");
const dicaPrazo = document.querySelector("#dica-prazo");
// Responsável e prazo são obrigatórios ao iniciar uma demanda.
// Arrays usados para limpar todos os erros de uma vez (ver limparErros).
// Título e descrição NÃO estão aqui: eles têm contador próprio (ver seção 3),
// que não pode ser apagado a cada envio.
const camposComErro = [
    campoTipo,
    campoPrioridade,
    campoProjeto,
    campoResponsavel,
    campoPrazo,
    campoStatus
];
const mensagensDeErro = [
    erroTipo,
    erroPrioridade,
    erroProjeto,
    erroResponsavel,
    erroPrazo,
    erroStatus
];

// 2) FUNÇÕES AUXILIARES

// Marca o campo como inválido e mostra a mensagem.
// "is-invalid" é uma classe do Bootstrap: deixa a borda vermelha e faz o
// ".invalid-feedback" que vem logo depois do campo ficar visível.
function mostrarErro(campo, elementoErro, mensagem) {
    campo.classList.add("is-invalid");
    elementoErro.classList.add("invalid-feedback");
    elementoErro.classList.remove("form-text");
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

// 3) CONTADORES DE CARACTERES (TÍTULO E DESCRIÇÃO)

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

// 4) VALIDAÇÃO NO ENVIO DO FORMULÁRIO

formulario.addEventListener("submit", async function (event) {
    // Impede o comportamento padrão (recarregar a página) para podermos validar antes
    event.preventDefault();
    limparErroEdicao();
    if (permissaoEdicao === "nenhuma") return;
    limparErros();
    if (permissaoEdicao === "status") {
        if ((campoStatus.value === "Em andamento" || campoStatus.value === "Em revisão") && !campoResponsavel.value) {
            mostrarErro(campoStatus, erroStatus, "Demandas em andamento ou em revisão precisam de responsável");
            return;
        }
        if (campoStatus.value !== statusOriginal && campoStatus.value === "Em andamento" && !campoPrazo.value) {
            mostrarErro(campoStatus, erroStatus, "A demanda precisa de responsável e prazo para ficar em andamento");
            return;
        }
        // Membro do projeto envia somente o status. Enviar outros campos seria recusado pelo PUT.
        dadosPendentes = { status: campoStatus.value };
        confirmacaoEdicao.show();
        return;
    }
    // Administrador e líder enviam o formulário completo após as validações existentes.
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
            mostrarErroEdicao(erro);
            formValido = false;
        }
    }
    // Status: obrigatório. O erro aparece no campo de status
    if (status === "") {
        mostrarErro(campoStatus, erroStatus, "Selecione um status");
        formValido = false;
    }
    if ((status === "Em andamento" || status === "Em revisão") && !campoResponsavel.value) {
        mostrarErro(campoResponsavel, erroResponsavel, "Demandas em andamento ou em revisão precisam de responsável");
        formValido = false;
    }
    if (status !== statusOriginal && status === "Em andamento" && !prazo) {
        mostrarErro(campoPrazo, erroPrazo, "Informe um prazo antes de iniciar a demanda");
        formValido = false;
    }
    if (formValido) {
        dadosPendentes = {
            titulo, descricao, tipo, prioridade, projetoId: Number(projeto),
            responsavelId: campoResponsavel.value ? Number(campoResponsavel.value) : null,
            prazoFinalizacao: prazo || null, status
        };
        confirmacaoEdicao.show();
    }
});

botaoConfirmar.addEventListener("click", async () => {
    if (!dadosPendentes) return;
    limparErroEdicao();
    botaoConfirmar.disabled = true;
    botaoSalvar.disabled = true;
    try {
        await atualizarDemanda(demandaId, dadosPendentes);
        // o botão voltar dos detalhes não usa o histórico (lê a query da listagem no sessionStorage),
        // então aqui pode ser uma navegação comum
        window.location.href = "detalhes.html?id=" + encodeURIComponent(demandaId);
    } catch (erro) {
        confirmacaoEdicao.hide();
        mostrarErroEdicao(erro, true);
        botaoConfirmar.disabled = false;
        botaoSalvar.disabled = false;
    }
});


// 5) VALIDAÇÃO NO RESET DO FORMULÁRIO

formulario.addEventListener("reset", function (event) {
    // Limpa só o formulário; o ID e o estado original continuam orientando as validações.
    event.preventDefault();
    if (permissaoEdicao !== "completa") return;
    limparErroEdicao();
    limparErros();
    formulario.querySelectorAll("input, select").forEach(campo => campo.value = "");
    campoResponsavel.replaceChildren(new Option("Sem responsável", ""));
    ajustarOpcaoSemResponsavel();
    dadosPendentes = null;
    mostrarContadorInicial(campoTitulo, erroTitulo, MAXIMO_TITULO);
    mostrarContadorInicial(campoDescricao, erroDescricao, MAXIMO_DESCRICAO);
});
