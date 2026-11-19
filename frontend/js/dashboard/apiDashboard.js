// autor: Guilherme Luis da Silveira

// chamada a API da tela de Dashboard: so faz o fetch do GET /dashboard e devolve os dados.


// mesmo host que abriu a pagina e porta 3000, para o cookie do login ir junto
const API_BASE_URL = `http://${location.hostname}:3000`;


// deu certo -> devolve o JSON; deu erro (401, 500...) -> lanca um Error
// com a mensagem da API e o codigo em erro.status (mesmo padrao do apiDetalhes.js)
async function tratarRespostaApi(resposta) {
    const dados = await resposta.json();

    if (!resposta.ok) {
        const erro = new Error(dados.mensagem || "Erro ao realizar a requisição");
        erro.status = resposta.status;
        throw erro;
    }

    return dados;
}

// GET /dashboard: credentials "include" manda o cookie do login; sem ele a rota responde 401
async function buscarDashboard() {
    const resposta = await fetch(`${API_BASE_URL}/dashboard`, {
        credentials: "include"
    });

    return tratarRespostaApi(resposta);
}