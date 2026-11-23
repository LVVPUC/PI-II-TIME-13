// Autor: Vinicius Hegues Baiocco

// Chamadas da tela de login para a API (o login.js cuida da tela e chama estas funções)

// location.hostname é o host que está na barra (127.0.0.1 ou localhost): usar o mesmo
// no servidor faz o cookie do login ir e voltar
const API_BASE_URL = `http://${location.hostname}:3000`;

async function tratarRespostaApi(resposta) {
    // deu certo: { id, nome, email, perfil } | deu errado: { status, erro, mensagem }
    const dados = await resposta.json();

    // resposta.ok é true só para status 200 a 299: 400 e 401 caem aqui
    if (!resposta.ok) {
        const erro = new Error(dados.mensagem || "Erro ao realizar a requisição");
        // guarda o código para a tela decidir o que mostrar (ex.: 401 -> e-mail e/ou senha incorretos)
        erro.status = resposta.status;
        throw erro;
    }

    return dados;
}

// O frontend e o backend ficam em portas diferentes, e o fetch não guarda nem envia cookies
// de outra origem por padrão. credentials: "include" deixa o navegador guardar o cookie
// da sessão que vem na resposta do login; sem ele, as outras telas responderiam 401.
async function loginApi(email, senha) {
    const resposta = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        credentials: "include",
        // avisa o servidor que o corpo é JSON
        headers: { "Content-Type": "application/json" },
        // JSON.stringify transforma o objeto em texto, que é o que viaja pela rede
        body: JSON.stringify({ email: email, senha: senha })
    });

    return await tratarRespostaApi(resposta);
}
