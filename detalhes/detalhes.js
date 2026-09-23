// Autor: Leonardo Varela Vacari

// Seleciona os elementos do HTML
const form = document.querySelector('#form-comentario');

const campoComentario = document.querySelector('#campo-comentario');
const aviso = document.querySelector('#aviso');
const statusDemanda = document.getElementById('status-demanda');
const botaoConcluir = document.getElementById('botao-concluir');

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

    if (erro !== null) {
        aviso.textContent = erro;
    } else {
        aviso.textContent = `${valor.trim().length}/${MAXIMO}`;
    }
    
    aviso.className = "mensagem";
}

// Some com a mensagem e a borda vermelha
function limparAviso() {
    campoComentario.classList.remove("is-invalid");
    aviso.textContent = "";
    aviso.className = "";
}

campoComentario.addEventListener('input', () => {
    // Limpa o erro do submit assim que a pessoa volta a digitar
    campoComentario.classList.remove("is-invalid");
    atualizarAviso();
});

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
        campoComentario.classList.add("is-invalid");
        atualizarAviso();
    }
});




if (statusDemanda && statusDemanda.textContent.trim() === "Em andamento") {
    if (botaoConcluir) {
         botaoConcluir.disabled = true;
    }
}

