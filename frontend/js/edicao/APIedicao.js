// Autor: Felipe Piva Silva - 26006616

// Configuração da API
const API_EDICAO_URL = `http://${location.hostname}:3000`;

// Tratamento das respostas
async function tratarRespostaEdicao(resposta) {
    // O status 204 não possui corpo para converter.
    if (resposta.status === 204) return null;

    const dados = await resposta.json();
    if (!resposta.ok) {
        const erro = new Error(dados.mensagem || "Erro ao realizar a requisição");
        // A tela usa o status HTTP para identificar uma sessão expirada.
        erro.status = resposta.status;
        throw erro;
    }
    return dados;
}

// Consultas para preencher o formulário
async function projetosEdicao() {
    const resposta = await fetch(`${API_EDICAO_URL}/projetos`, {
        credentials: "include"
    });
    return tratarRespostaEdicao(resposta);
}

async function usuariosDoProjetoEdicao(projetoId) {
    const resposta = await fetch(`${API_EDICAO_URL}/projetos/${encodeURIComponent(projetoId)}/usuarios`, {
        credentials: "include"
    });
    return tratarRespostaEdicao(resposta);
}

async function buscarDemandaEdicao(id) {
    const resposta = await fetch(`${API_EDICAO_URL}/demandas/${encodeURIComponent(id)}`, {
        credentials: "include"
    });
    return tratarRespostaEdicao(resposta);
}

// Gravação da demanda
// Membros responsáveis enviam apenas o status.
async function atualizarDemanda(id, dados) {
    const resposta = await fetch(`${API_EDICAO_URL}/demandas/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
        credentials: "include"
    });
    return tratarRespostaEdicao(resposta);
}
