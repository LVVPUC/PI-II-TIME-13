// autor: Guilherme Luis da Silveira

const API_BASE_URL = `http://${location.hostname}:3000`;

async function tratarRespostaApi(resposta) {
    const dados = await resposta.json();

    if (!resposta.ok) {
        const erro = new Error(dados.mensagem || "Erro ao realizar a requisição");
        erro.status = resposta.status;
        throw erro;
    }

    return dados;
}

async function buscarDashboard() {
    const resposta = await fetch(`${API_BASE_URL}/dashboard`, {
        credentials: "include"
    });

    return tratarRespostaApi(resposta);
}