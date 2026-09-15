// autor: Vinicius Hegues Baiocco

const formulario = document.querySelector("#form-login");
const campoUsuario = document.querySelector("#usuario");
const campoSenha = document.querySelector("#senha");
const erroUsuario = document.querySelector("#erro-usuario");
const erroSenha = document.querySelector("#erro-senha");

// is-invalid e do Bootstrap: deixa a mensagem (invalid-feedback) visivel
function mostrarErro(campo, elementoErro, mensagem) {
    campo.classList.add("is-invalid");
    elementoErro.innerText = mensagem;
}

function limparErros() {
    campoUsuario.classList.remove("is-invalid");
    campoSenha.classList.remove("is-invalid");
    erroUsuario.innerText = "";
    erroSenha.innerText = "";
}

formulario.addEventListener("submit",function(event){
    // sem isso o navegador envia o formulario e recarrega a pagina
    event.preventDefault();
    // apaga os erros da tentativa anterior antes de conferir de novo
    limparErros();
    // comeca valendo true, qualquer erro troca para false
    let formularioValido = true;
    // validity guarda o resultado das regras que estao no HTML:
    // valueMissing -> campo com required esta vazio
    // typeMismatch -> o texto nao e um e-mail (type="email")
    // tooShort -> tem menos caracteres que o minlength
    if (campoUsuario.validity.valueMissing) {
        mostrarErro(campoUsuario, erroUsuario, "Informe o seu usuário.");
        formularioValido = false;
    } else if (campoUsuario.validity.typeMismatch) {
        mostrarErro(campoUsuario, erroUsuario, "Digite um e-mail válido, como usuario@equipe.com.");
        formularioValido = false;
    }
    if (campoSenha.validity.valueMissing) {
        mostrarErro(campoSenha, erroSenha, "Informe a sua senha.");
        formularioValido = false;
    } else if (campoSenha.validity.tooShort) {
        // se mudar o minlength no login.html, mude o numero aqui tambem
        mostrarErro(campoSenha, erroSenha, "A senha deve ter pelo menos 6 caracteres.");
        formularioValido = false;
    }
    if (formularioValido) {
        window.location.href = "../dashboard/dashboard.html";
    }
});
