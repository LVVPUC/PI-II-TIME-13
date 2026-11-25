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

// erros vindos da API ou do servidor
// os erros de formato (e-mail inválido, senha sem maiúscula...) continuam embaixo dos campos
const avisoErro = document.getElementById("erro-login");

function mostrarErroLogin(erro) {
    // no login o 401 não é "sessão expirada" como nas outras telas: é o próprio
    // "E-mail e/ou senha incorretos.", então mostra a mensagem em vez de ir para o login
    // 400 e 401 trazem mensagem útil do backend.
    // Qualquer outro erro (500 ou fetch sem resposta, que não tem status) é servidor fora.
    const erroDoCliente = [400, 401].includes(erro.status);
    avisoErro.textContent = erroDoCliente ? erro.message : "Não foi possível conectar ao servidor.";
    avisoErro.hidden = false;
}

function limparErroLogin() {
    avisoErro.hidden = true;
    avisoErro.textContent = "";
}

formulario.addEventListener("submit",function(event){
    // sem isso o navegador envia o formulario e recarrega a pagina
    event.preventDefault();
    // apaga os erros da tentativa anterior antes de conferir de novo
    limparErros();
    limparErroLogin();
    // comeca valendo true, qualquer erro troca para false
    let formularioValido = true;
    // validity guarda o resultado das regras que estao no HTML:
    // valueMissing -> campo com required esta vazio
    // typeMismatch -> o texto nao e um e-mail (type="email")
    // patternMismatch -> o texto nao segue o pattern (no e-mail: falta o ponto depois do @)
    // tooShort -> tem menos caracteres que o minlength
    if (campoUsuario.validity.valueMissing) {
        mostrarErro(campoUsuario, erroUsuario, "Informe o seu usuário.");
        formularioValido = false;
    }
    // || = "ou": entra se qualquer uma das duas regras falhar, as duas tem a mesma mensagem
    else if (campoUsuario.validity.typeMismatch || campoUsuario.validity.patternMismatch) {
        mostrarErro(campoUsuario, erroUsuario, "Digite um e-mail válido, como usuario@equipe.com");
        formularioValido = false;
    }
    // pega o que a pessoa digitou na hora do clique
    const senha = campoSenha.value;
    const possuiMaiuscula = /[A-Z]/.test(senha);
    const possuiMinuscula = /[a-z]/.test(senha);
    const possuiNumero = /[0-9]/.test(senha);
    const possuiEspecial = /[_!@]/.test(senha);

    /*
    aqui os if sao separados, entao todos sao conferidos.
    cada regra que falha acrescenta uma linha no fim do texto com +=
    o innerText transforma ela em linha nova na tela.
    */
    let faltaNaSenha = "";

    if (campoSenha.validity.tooShort) {
        // se mudar o minlength no index.html (tela de login), mude o numero aqui tambem
        faltaNaSenha += "\n• pelo menos 8 caracteres";
    }
    // o maximo e conferido aqui, e nao pelo validity: o tooLong so funciona com maxlength
    // no HTML, e o maxlength bloquearia a digitacao antes de o erro poder aparecer
    if (senha.length > 64) {
        faltaNaSenha += "\n• no máximo 64 caracteres";
    }
    if (!possuiMaiuscula) {
        faltaNaSenha += "\n• uma letra maiúscula";
    }
    if (!possuiMinuscula) {
        faltaNaSenha += "\n• uma letra minúscula";
    }
    if (!possuiNumero) {
        faltaNaSenha += "\n• um número";
    }
    if (!possuiEspecial) {
        faltaNaSenha += "\n• um caractere especial: _ ! ou @";
    }
    // campo vazio tem mensagem propria; se nao estiver vazio e faltar algo, mostra a lista
    if (campoSenha.validity.valueMissing) {
        mostrarErro(campoSenha, erroSenha, "Informe a sua senha.");
        formularioValido = false;
    } else if (faltaNaSenha !== "") {
        mostrarErro(campoSenha, erroSenha, "A senha precisa ter:" + faltaNaSenha);
        formularioValido = false;
    }
    // formato certo: agora quem confere se o e-mail e a senha existem e o servidor
    if (formularioValido) {
        login(campoUsuario.value, senha);
    }
});

// manda e-mail e senha para o servidor (o fetch fica no apiLogin.js) e decide o que fazer com a resposta
async function login(email, senha) {
    try {
        // se o servidor responder erro (400, 401, 500), o loginApi lança um erro com o status
        await loginApi(email, senha);
        // login certo: o navegador já guardou o cookie, pode ir para o dashboard
        window.location.href = "pages/dashboard.html";
    } catch (erro) {
        // senha errada ou campos faltando: mostra a mensagem do servidor;
        // servidor desligado (fetch sem resposta) ou 500: "Não foi possível conectar ao servidor."
        mostrarErroLogin(erro);
    }
}
