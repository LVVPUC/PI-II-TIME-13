// Autor: Leonardo Varela Vacari

// Seleciona os elementos do HTML
const form = document.querySelector('#form-comentario');

const campoComentario = document.querySelector('#campo-comentario');
const aviso = document.querySelector('#aviso');
const statusDemanda = document.getElementById('status-demanda');
const botaoConcluir = document.getElementById('botao-concluir');
const botaoCancelar = document.getElementById('botao-cancelar');
const botaoEditar = document.getElementById('botao-editar');

const MINIMO = 20;
const MAXIMO = 300;

// Devolve a mensagem de erro do comentário, ou null se estiver tudo certo
// Usa trim() pra espaços no começo/fim não contarem como caracteres
function validar(valor) {
    const tamanho = valor.trim().length;

    if (tamanho === 0) {
        return "Escreva um comentário antes de enviar";
    }
    if (tamanho < MINIMO) {
        return `Mínimo: ${MINIMO} caracteres - [${tamanho}]`;
    }
    if (tamanho > MAXIMO) {
        return `Máximo: ${MAXIMO} caracteres - [${tamanho}]`;
    }
    return null; 
}

// Mostra o erro, ou o contador quando o comentário está válido
function atualizarAviso() {
    const valor = campoComentario.value;
    const erro = validar(valor);

    // is-invalid e do Bootstrap: deixa a mensagem (invalid-feedback) visivel
    if (erro !== null) {
        campoComentario.classList.add("is-invalid");
        aviso.textContent = erro;
        aviso.className = "invalid-feedback";
    } else {
        campoComentario.classList.remove("is-invalid");
        aviso.textContent = `${valor.trim().length}/${MAXIMO}`;
        aviso.className = "mensagem";
    }
}

// Some com a mensagem e a borda vermelha
function limparAviso() {
    campoComentario.classList.remove("is-invalid");
    aviso.textContent = "";
    aviso.className = "";
}

// Conforme o usuário digita no campo vai atualizando a mensagem de erro
campoComentario.addEventListener('input', atualizarAviso);

// Se o campo estiver vazio e fora do foco tira as mensagens e o erro (indica que o usuário não vai comentar)
campoComentario.addEventListener('blur', () => {
    if (campoComentario.value.trim().length === 0) {
        limparAviso();
    }
});

form.addEventListener('submit', (event) => {
    // Impede o envio do formulário se o comentário não for válido
    if (validar(campoComentario.value) !== null) {
        event.preventDefault();
        atualizarAviso();
    }
});

// Lê o status uma vez só pra usar nas regras dos botões abaixo (operador ternário)
const statusAtual = statusDemanda ? statusDemanda.textContent.trim() : "";

// Concluir: só habilitado em revisão (não pode pular etapas do fluxo)
if (botaoConcluir) {
    if (statusAtual !== "Em revisão") {
        botaoConcluir.disabled = true;
    } else {
        botaoConcluir.disabled = false;
    }
}

// Demanda finalizada: não pode mais cancelar nem editar
if (statusAtual === "Concluída" || statusAtual === "Cancelada") {
    if (botaoCancelar) {
        botaoCancelar.disabled = true;
    }
    if (botaoEditar) {
        /* pelo fato de botaoEditar ser um link é necessário desabilitar a página que ele referencia */
        botaoEditar.removeAttribute('href');
        botaoEditar.setAttribute('aria-disabled', 'true'); /* avisa os leitores de tela que o link está desabilitado */
        botaoEditar.classList.add('disabled');
    }
}
