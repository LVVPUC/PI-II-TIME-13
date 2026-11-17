// Autor: Felipe Piva Silva - 26006616

// Configuração da API
const API_CADASTRO_URL = `http://${location.hostname}:3000`;

// Tratamento das respostas
async function tratarRespostaCadastro(resposta) {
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

// Consultas para preencher e autorizar o formulário
async function usuarioAtualCadastro() {
    const resposta = await fetch(`${API_CADASTRO_URL}/usuarios/eu`, {
        credentials: "include"
    });
    return tratarRespostaCadastro(resposta);
}

async function projetosCadastro() {
    const resposta = await fetch(`${API_CADASTRO_URL}/projetos`, {
        credentials: "include"
    });
    return tratarRespostaCadastro(resposta);
}

async function usuariosDoProjetoCadastro(projetoId) {
    const resposta = await fetch(`${API_CADASTRO_URL}/projetos/${encodeURIComponent(projetoId)}/usuarios`, {
        credentials: "include"
    });
    return tratarRespostaCadastro(resposta);
}

// Gravação da demanda
async function cadastrarDemanda(dados) {
    const resposta = await fetch(`${API_CADASTRO_URL}/demandas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
        credentials: "include"
    });
    return tratarRespostaCadastro(resposta);
}
