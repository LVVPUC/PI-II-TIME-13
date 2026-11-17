// Autor: Felipe Piva Silva - 26006616

// Elementos do formulário
const formulario = document.querySelector("#form-cadastro");
const campoTitulo = document.querySelector("#titulo");
const campoDescricao = document.querySelector("#descricao");
const campoTipo = document.querySelector("#select-tipo");
const campoPrioridade = document.querySelector("#select-prioridade");
const campoProjeto = document.querySelector("#select-projeto");
const campoResponsavel = document.querySelector("#select-responsavel");
const campoPrazo = document.querySelector("#prazo-finalizacao");
const avisoCadastro = document.querySelector("#aviso-cadastro");
const confirmacaoCadastro = document.querySelector("#confirmacao-cadastro");

const botaoCadastrar = formulario.querySelector('button[type="submit"]');

// Mensagens de validação
const erroTitulo = document.querySelector("#erroTitulo");
const erroDescricao = document.querySelector("#erroDescricao");
const erroTipo = document.querySelector("#erroTipo");
const erroPrioridade = document.querySelector("#erroPrioridade");
const erroProjeto = document.querySelector("#erroProjeto");
const erroPrazo = document.querySelector("#erroPrazo");
const dicaPrazo = document.querySelector("#dica-prazo");

// Título e descrição mantêm contadores próprios durante a validação.
const camposComErro = [campoTipo, campoPrioridade, campoProjeto, campoPrazo];
const mensagensDeErro = [erroTipo, erroPrioridade, erroProjeto, erroPrazo];

// Confirmação e carregamento inicial
document.querySelector("#ok-cadastro").addEventListener("click", () => {
    window.location.href = "dashboard.html";
});
confirmacaoCadastro.addEventListener("cancel", event => event.preventDefault());
// Evita o envio antes de confirmar o login e carregar os projetos permitidos.
botaoCadastrar.disabled = true;

// Erros de requisição
function mostrarErroCadastro(erro) {
    if (erro.status === 401) {
        window.location.href = "../index.html";
        return;
    }
    const mensagem = erro instanceof TypeError ? "Não foi possível conectar ao servidor. Tente novamente." : erro.message;
    avisoCadastro.textContent = mensagem;
    window.alert(mensagem);
}

// Dados do projeto e responsáveis
async function carregarResponsaveis() {
    campoResponsavel.replaceChildren(new Option("Sem responsável", ""));
    if (!campoProjeto.value) return;
    const projetoId = campoProjeto.value;
    try {
        const usuarios = await usuariosDoProjetoCadastro(projetoId);
        // Se o usuário trocou de projeto enquanto a consulta rodava, ignora a resposta antiga.
        if (campoProjeto.value !== projetoId) return;
        usuarios.forEach(usuario => campoResponsavel.add(new Option(usuario.nome, String(usuario.id))));
    } catch (erro) {
        mostrarErroCadastro(erro);
    }
}

// A autorização também é conferida pelo backend no POST.
async function iniciarCadastro() {
    try {
        const [usuario, projetos] = await Promise.all([
            usuarioAtualCadastro(),
            projetosCadastro()
        ]);
        if (usuario.perfil !== "Administrador" && usuario.perfil !== "Líder de Projeto") {
            avisoCadastro.textContent = "Seu perfil não permite criar demandas.";
            formulario.querySelectorAll("input, select, button").forEach(campo => campo.disabled = true);
            return;
        }
        campoProjeto.replaceChildren(new Option("Escolha um projeto", ""));
        projetos.forEach(projeto => campoProjeto.add(new Option(projeto.nome, String(projeto.id))));
        botaoCadastrar.disabled = false;
    } catch (erro) {
        mostrarErroCadastro(erro);
    }
}

campoProjeto.addEventListener("change", carregarResponsaveis);
iniciarCadastro();

// Exibição dos erros de campo
function mostrarErro(campo, elementoErro, mensagem) {
    campo.classList.add("is-invalid");
    elementoErro.innerText = mensagem;
}

function limparErros() {
    camposComErro.forEach(function (campo) {
        campo.classList.remove("is-invalid");
    });
    mensagensDeErro.forEach(function (elementoErro) {
        elementoErro.innerText = "";
    });
    dicaPrazo.classList.remove("oculto");
}

// Datas e feriados
function dataDeHoje() {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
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

// Validação de título e descrição
const MINIMO_TITULO = 5;
const MAXIMO_TITULO = 50;
const MINIMO_DESCRICAO = 10;
const MAXIMO_DESCRICAO = 200;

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

// O mesmo elemento mostra erro ou contador de caracteres.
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

function mostrarContadorInicial(campo, elementoErro, maximo) {
    campo.classList.remove("is-invalid");
    elementoErro.textContent = `0/${maximo}`;
    elementoErro.classList.remove("invalid-feedback");
    elementoErro.classList.add("form-text");
}

function atualizarAvisoTitulo() {
    atualizarAviso(campoTitulo, erroTitulo, "Título é um campo obrigatório", MINIMO_TITULO, MAXIMO_TITULO);
}

function atualizarAvisoDescricao() {
    atualizarAviso(campoDescricao, erroDescricao, "Descrição é um campo obrigatório", MINIMO_DESCRICAO, MAXIMO_DESCRICAO);
}
// Eventos dos contadores
campoTitulo.addEventListener("input", atualizarAvisoTitulo);
campoDescricao.addEventListener("input", atualizarAvisoDescricao);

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

// Validação e envio do formulário

formulario.addEventListener("submit", async function (event) {
    event.preventDefault();
    limparErros();

    const titulo = campoTitulo.value.trim();
    const descricao = campoDescricao.value.trim();
    const tipo = campoTipo.value;
    const prioridade = campoPrioridade.value;
    const projeto = campoProjeto.value;
    const prazo = campoPrazo.value;

    let formValido = true;

    // Textos obrigatórios
    if (validarTexto(titulo, "Título é um campo obrigatório", MINIMO_TITULO, MAXIMO_TITULO) !== null) {
        formValido = false;
    }
    atualizarAvisoTitulo();

    if (validarTexto(descricao, "Descrição é um campo obrigatório", MINIMO_DESCRICAO, MAXIMO_DESCRICAO) !== null) {
        formValido = false;
    }
    atualizarAvisoDescricao();
    // Campos de seleção obrigatórios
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
    // Datas no formato AAAA-MM-DD podem ser comparadas como texto.
    if (prazo !== "" && prazo < dataDeHoje()) {
        mostrarErro(campoPrazo, erroPrazo, "O prazo não pode ser uma data no passado");
        dicaPrazo.classList.add("oculto");
        formValido = false;
    }
    if (prazo !== "" && prazo >= dataDeHoje()) {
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
    if (formValido) {
        // Bloqueia envios duplicados até a resposta do servidor.
        botaoCadastrar.disabled = true;
        avisoCadastro.textContent = "";
        try {
            // IDs são números na API; campos opcionais vazios viram null.
            await cadastrarDemanda({
                titulo, descricao, tipo, prioridade, projetoId: Number(projeto),
                responsavelId: campoResponsavel.value ? Number(campoResponsavel.value) : null,
                prazoFinalizacao: prazo || null
            });
            confirmacaoCadastro.showModal();
        } catch (erro) {
            mostrarErroCadastro(erro);
            botaoCadastrar.disabled = false;
        }
    }
});


// Limpeza do formulário

formulario.addEventListener("reset", function () {
    limparErros();

    // Espera o navegador restaurar os valores antes de zerar os contadores.
    setTimeout(function () {
        mostrarContadorInicial(campoTitulo, erroTitulo, MAXIMO_TITULO);
        mostrarContadorInicial(campoDescricao, erroDescricao, MAXIMO_DESCRICAO);
    }, 0);
});
