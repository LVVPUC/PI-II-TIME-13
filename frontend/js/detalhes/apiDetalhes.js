// Autor: Leonardo Varela Vacari

const API_BASE_URL = `http://${location.hostname}:3000`;


async function tratarRespostaApi(resposta) {
    // 204 (concluir/cancelar) não tem corpo ha JSON para ler
    if (resposta.status === 204) {
        return null;
    }

    const dados = await resposta.json();

    if (!resposta.ok) {
        const erro = new Error(dados.mensagem || "Erro ao realizar a requisição");
        // guarda o codigo para a tela decidir o que fazer (ex.: 401 -> ir para o login)
        erro.status = resposta.status;
        throw erro;
    }

    return dados;
}

// Todas as rotas desta tela exigem login. O frontend e o backend ficam em portas diferentes,
// e o fetch nao envia cookies para outra origem por padrao. Por isso cada chamada usa
// credentials: "include", que manda o cookie da sessao; sem ele o backend responde 401.
async function detalhesDemanda(id) {
    const resposta = await fetch(`${API_BASE_URL}/demandas/${encodeURIComponent(id)}`, {
        credentials: "include"
    });

    return tratarRespostaApi(resposta);
}

async function comentariosDemanda(id) {
    const resposta = await fetch(`${API_BASE_URL}/demandas/${encodeURIComponent(id)}/comentarios`, {
        credentials: "include"
    });

    return tratarRespostaApi(resposta);
}

async function inserirComentario(id, texto) {
    const resposta = await fetch(`${API_BASE_URL}/demandas/${encodeURIComponent(id)}/comentarios`, {
        method: "POST",
        headers: { "Content-Type": "application/json"},
        body: JSON.stringify( { texto }),
        credentials: "include"
    });

    return tratarRespostaApi(resposta);
}

async function historicoDemanda(id) {
    const resposta = await fetch(`${API_BASE_URL}/demandas/${encodeURIComponent(id)}/historico`, {
        credentials: "include"
    });

    return tratarRespostaApi(resposta);
}

async function concluirDemanda(id) {
    const resposta = await fetch(`${API_BASE_URL}/demandas/${encodeURIComponent(id)}/concluir`, {
        method: "PUT",
        credentials: "include"
    });

    return tratarRespostaApi(resposta);
}

async function cancelarDemanda(id) {
    const resposta = await fetch(`${API_BASE_URL}/demandas/${encodeURIComponent(id)}/cancelar`, {
        method: "PUT",
        credentials: "include"
    });

    return tratarRespostaApi(resposta);
}
