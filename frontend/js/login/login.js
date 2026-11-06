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

// manda e-mail e senha para o servidor (POST /login) e decide o que fazer com a resposta
async function login(email, senha) {
    try {
        // 1. manda o pedido e espera a resposta
        // location.hostname e o host que esta na barra (127.0.0.1 ou localhost): usar o mesmo
        // no servidor faz o cookie do login ir e voltar
        const resposta = await fetch(`http://${location.hostname}:3000/login`, {
            method: "POST",
            // credentials: "include" deixa o navegador guardar o cookie do login que vem na resposta
            credentials: "include",
            // avisa o servidor que o corpo e JSON
            headers: { "Content-Type": "application/json" },
            // JSON.stringify transforma o objeto em texto, que e o que viaja pela rede
            body: JSON.stringify({ email: email, senha: senha })
        });

        // 2. abre o JSON que o servidor mandou
        // deu certo: { id, nome, email, perfil } | deu errado: { status, erro, mensagem }
        const dados = await resposta.json();

        // 3. resposta.ok e true so para status 200 a 299: 400 e 401 caem aqui
        if (!resposta.ok) {
            // a mensagem vem pronta do servidor (ex.: "E-mail e/ou senha incorretos.")
            mostrarErro(campoSenha, erroSenha, dados.mensagem);
            return;
        }

        // 4. login certo: o navegador ja guardou o cookie, pode ir para o dashboard
        window.location.href = "pages/dashboard.html";
    } catch (erro) {
        // 5. o fetch so cai aqui quando nem consegue falar com o servidor (desligado, porta errada)
        mostrarErro(campoSenha, erroSenha, "Não foi possível conectar ao servidor.");
    }
}
