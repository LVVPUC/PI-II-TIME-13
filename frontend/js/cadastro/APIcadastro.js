//Autor: Felipe Piva Silva - 26006616
// Chamadas à API da tela de cadastro de demandas.
// Usa o host da página para funcionar tanto em localhost quanto em outro computador da rede.
const API_CADASTRO_URL = `http://${location.hostname}:3000`;

// Converte respostas da API em dados ou erros que a tela pode exibir.
async function tratarRespostaCadastro(resposta) {
    // Respostas 204 não têm JSON no corpo.
    if (resposta.status === 204) return null;

    const dados = await resposta.json();
    if (!resposta.ok) {
        const erro = new Error(dados.mensagem || "Erro ao realizar a requisição");
        // O cadastro usa o status 401 para encaminhar uma sessão expirada ao login.
        erro.status = resposta.status;
        throw erro;
    }
    return dados;
}

// Consulta o perfil para habilitar o cadastro apenas aos usuários autorizados.
async function usuarioAtualCadastro() {
    const resposta = await fetch(`${API_CADASTRO_URL}/usuarios/eu`, {
        // Envia o cookie que identifica a sessão no backend.
        credentials: "include"
    });
    return tratarRespostaCadastro(resposta);
}

// Preenche a lista de projetos disponíveis para o usuário logado.
async function projetosCadastro() {
    const resposta = await fetch(`${API_CADASTRO_URL}/projetos`, {
        credentials: "include"
    });
    return tratarRespostaCadastro(resposta);
}

// Um responsável só pode ser escolhido entre os participantes do projeto.
async function usuariosDoProjetoCadastro(projetoId) {
    const resposta = await fetch(`${API_CADASTRO_URL}/projetos/${encodeURIComponent(projetoId)}/usuarios`, {
        credentials: "include"
    });
    return tratarRespostaCadastro(resposta);
}

// Envia os campos validados pelo formulário; o banco gera o ID da nova demanda.
async function cadastrarDemanda(dados) {
    const resposta = await fetch(`${API_CADASTRO_URL}/demandas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
        credentials: "include"
    });
    return tratarRespostaCadastro(resposta);
}
