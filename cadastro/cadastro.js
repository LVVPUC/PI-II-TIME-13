//Autor: Felipe Piva Silva - 26006616


//Declaração de variáveis pegando o valor do Forn
const formulario=document.querySelector("#form-cadastro");
const campoTitulo=document.querySelector("#titulo")
const campoDescricao=document.querySelector("#descricao")
const campoTipo=document.querySelector("#select-tipo")
const campoPrioridade=document.querySelector("#select-prioridade")
const campoProjeto=document.querySelector("#select-projeto")

//Declarando as variáveis de erro para enviar para a div do HTML
const erroTitulo = document.querySelector("#erroTitulo");
const erroDescricao = document.querySelector("#erroDescricao");
const erroTipo = document.querySelector("#erroTipo");
const erroPrioridade = document.querySelector("#erroPrioridade");
const erroProjeto = document.querySelector("#erroProjeto");

//Array com os campos das variáveis
const camposComErro = [
    campoTitulo,
    campoDescricao,
    campoTipo,
    campoPrioridade,
    campoProjeto,
];

//Array com os campos dos erros
const mensagensDeErro = [
    erroTitulo,
    erroDescricao,
    erroTipo,
    erroPrioridade,
    erroProjeto,
];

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
}

formulario.addEventListener("submit", function(event){
    event.preventDefault();
    limparErros();

    const titulo = campoTitulo.value.trim();
    const descricao = campoDescricao.value.trim();
    const tipo = campoTipo.value;
    const prioridade = campoPrioridade.value;
    const projeto = campoProjeto.value;

    let formValido=true;

    if (titulo === ""){
        mostrarErro(campoTitulo, erroTitulo, "Título é um campo obrigatório");
        formValido=false;
    }else if (titulo.length < 5){
        mostrarErro(campoTitulo, erroTitulo, "Título deve conter pelo menos 5 caracteres");
        formValido=false;
    }

    if (descricao===""){
        mostrarErro(campoDescricao, erroDescricao, "Descrição é um campo obrigatório");
        formValido=false;
    }else if (descricao.length < 10){
        mostrarErro(campoDescricao, erroDescricao, "Descrição deve conter pelo menos 10 caracteres");
        formValido=false;
    }

    if (tipo===""){
        mostrarErro(campoTipo, erroTipo, "Selecione um tipo");
        formValido=false;
    }
    
    if (prioridade === ""){
        mostrarErro(campoPrioridade, erroPrioridade, "Selecione uma prioridade");
        formValido=false;
    }

    if (projeto === ""){
        mostrarErro(campoProjeto, erroProjeto, "Selecione um projeto");
        formValido=false;
    }

    if (formValido) {
        window.location.href = "../gerenciamento_demandas/gerenciamento_demandas.html";
    }
});

//TO DO
//
//- Botar mensagem de quando cadastro der certo
//- Melhorar o design das caixas de erro
//- Mandar para o backend
//
//