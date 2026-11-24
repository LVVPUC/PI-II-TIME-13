// Autor: Arthur De Souza

// chamada a API da tela de Listagem: so faz o fetch do GET /demandas e devolve os dados.
// a tela (listagem.js) fica em outro arquivo, igual nas outras telas.

// mesmo host que abriu a pagina e porta 3000, para o cookie do login ir junto
const API_BASE_URL = `http://${location.hostname}:3000`;


// deu certo -> devolve o JSON; deu erro (400, 401, 500...) -> lanca um Error
// com a mensagem da API e o codigo em erro.status (mesmo padrao do apiDashboard.js e do apiDetalhes.js)
async function tratarRespostaApi(resposta) {
    const dados = await resposta.json();

    if (!resposta.ok) {
        const erro = new Error(dados.mensagem || "Erro ao realizar a requisição");
        erro.status = resposta.status;
        throw erro;
    }

    return dados;
}

// GET /demandas: monta a query string so com o que foi preenchido (busca, filtros e ordenacao)
// credentials "include" manda o cookie do login; sem ele a rota responde 401
async function buscarDemandas(filtros) {
    const parametros = new URLSearchParams();
    for (const nome in filtros) {
        if (filtros[nome] !== "") {
            parametros.set(nome, filtros[nome]);
        }
    }

    const resposta = await fetch(`${API_BASE_URL}/demandas?${parametros.toString()}`, {
        credentials: "include"
    });

    return tratarRespostaApi(resposta);
}