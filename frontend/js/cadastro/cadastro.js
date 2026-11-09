//Autor: Felipe Piva Silva - 26006616
// ============================================================
// 1) SELEÇÃO DOS ELEMENTOS DO HTML
// ============================================================
// Obs.: estas constantes guardam o ELEMENTO (o campo em si), não o valor digitado.
// O valor só é lido dentro do evento de submit, com ".value".
const formulario = document.querySelector("#form-cadastro");
const campoTitulo = document.querySelector("#titulo");
const campoDescricao = document.querySelector("#descricao");
const campoTipo = document.querySelector("#select-tipo");
const campoPrioridade = document.querySelector("#select-prioridade");
const campoProjeto = document.querySelector("#select-projeto");
const campoResponsavel = document.querySelector("#select-responsavel");
const campoPrazo = document.querySelector("#prazo-finalizacao");
const avisoCadastro = document.querySelector("#aviso-cadastro");
const botaoCadastrar = formulario.querySelector('button[type="submit"]');
// A API roda na porta 3000 do mesmo computador que abriu a página.
const apiCadastro = `http://${location.hostname}:3000`;
// Evita o envio antes de confirmar o login e carregar os projetos permitidos.
botaoCadastrar.disabled = true;

// Centraliza as chamadas à API. O cookie de sessão identifica quem está fazendo a requisição.
// Em respostas de erro, o backend envia { mensagem }; o throw leva esse texto ao catch da tela.
async function consultarCadastro(caminho, opcoes = {}) {
    const resposta = await fetch(apiCadastro + caminho, { credentials: "include", ...opcoes });
    if (!resposta.headers.get("content-type")?.includes("application/json")) {
        throw new Error("A rota " + apiCadastro + caminho + " respondeu HTTP " + resposta.status +
            " sem JSON. Confira o endereço do site e do backend.");
    }
    const dados = await resposta.json();
    if (!resposta.ok) throw new Error(dados.mensagem || "Não foi possível consultar o servidor");
    return dados;
}

// A lista depende do projeto selecionado: só participantes dele podem ser responsáveis.
// A opção vazia continua disponível porque o responsável é opcional no cadastro.
async function carregarResponsaveis() {
    campoResponsavel.replaceChildren(new Option("Sem responsável", ""));
    if (!campoProjeto.value) return;
    const projetoId = campoProjeto.value;
    try {
        const usuarios = await consultarCadastro("/projetos/" + projetoId + "/usuarios");
        // Se o usuário trocou de projeto enquanto a consulta rodava, ignora a resposta antiga.
        if (campoProjeto.value !== projetoId) return;
        usuarios.forEach(usuario => campoResponsavel.add(new Option(usuario.nome, String(usuario.id))));
    } catch (erro) {
        avisoCadastro.textContent = erro.message;
    }
}

// Busca o perfil e os projetos em paralelo. O bloqueio aqui orienta a interface;
// a autorização verdadeira também é conferida pelo backend no POST.
async function iniciarCadastro() {
    try {
        const [usuario, projetos] = await Promise.all([
            consultarCadastro("/usuarios/eu"),
            consultarCadastro("/projetos")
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
        avisoCadastro.textContent = erro.message;
    }
}
campoProjeto.addEventListener("change", carregarResponsaveis);
iniciarCadastro();
// Divs vazias do HTML onde as mensagens de erro serão escritas
const erroTitulo = document.querySelector("#erroTitulo");
const erroDescricao = document.querySelector("#erroDescricao");
const erroTipo = document.querySelector("#erroTipo");
const erroPrioridade = document.querySelector("#erroPrioridade");
const erroProjeto = document.querySelector("#erroProjeto");
const erroPrazo = document.querySelector("#erroPrazo");
const dicaPrazo = document.querySelector("#dica-prazo");
// Responsável e status ficam de fora de propósito:
// o responsável é opcional e o status é fixo ("Aberta", select desabilitado).
// O prazo também é opcional, mas quando preenchido é validado (ver seção 4).
// Arrays usados para limpar todos os erros de uma vez (ver limparErros).
// Título e descrição NÃO estão aqui: eles têm contador próprio (ver seção 3),
// que não pode ser apagado a cada envio.
const camposComErro = [
    campoTipo,
    campoPrioridade,
    campoProjeto,
    campoPrazo,
];
const mensagensDeErro = [
    erroTipo,
    erroPrioridade,
    erroProjeto,
    erroPrazo,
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
// Estado ao abrir a página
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
    limparErros();
    // trim() remove espaços das pontas, evitando que "     " passe como texto válido.
    const titulo = campoTitulo.value.trim();
    const descricao = campoDescricao.value.trim();
    const tipo = campoTipo.value;
    const prioridade = campoPrioridade.value;
    const projeto = campoProjeto.value;
    const prazo = campoPrazo.value; // vem como "AAAA-MM-DD" ou "" se estiver vazio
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
    // Como o formato é "AAAA-MM-DD", comparar as strings direto funciona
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
        // Impede dois cadastros por clique duplo enquanto o servidor processa o pedido.
        botaoCadastrar.disabled = true;
        avisoCadastro.textContent = "";
        try {
            const novaDemanda = await consultarCadastro("/demandas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                // Selects entregam texto; os IDs são números na API.
                // Campos opcionais vazios viram null, como nas colunas do banco.
                body: JSON.stringify({
                    titulo, descricao, tipo, prioridade, projetoId: Number(projeto),
                    responsavelId: campoResponsavel.value ? Number(campoResponsavel.value) : null,
                    prazoFinalizacao: prazo || null
                })
            });
            // O banco gera o ID. A resposta devolve esse ID para abrir a demanda criada.
            // PRÓXIMO PASSO: trocar o redirecionamento automático para edição por
            // um aviso de "Cadastro realizado com sucesso". Ao clicar em OK,
            // levar ao dashboard. Confirmar com a equipe a permissão de perfis
            // que podem cadastrar, mas talvez não possam editar.
            window.location.href = "edicao.html?id=" + novaDemanda.id;
        } catch (erro) {
            // A mensagem do backend aparece na própria página e permite tentar novamente.
            avisoCadastro.textContent = erro.message;
            botaoCadastrar.disabled = false;
        }
    }
});

// ============================================================
// 5) VALIDAÇÃO NO RESET DO FORMULÁRIO
// ============================================================
formulario.addEventListener("reset", function () {
    limparErros();

    // Aguarda o navegador restaurar os valores dos campos.
    setTimeout(function () {
        mostrarContadorInicial(campoTitulo, erroTitulo, MAXIMO_TITULO);
        mostrarContadorInicial(campoDescricao, erroDescricao, MAXIMO_DESCRICAO);
    }, 0);
});
