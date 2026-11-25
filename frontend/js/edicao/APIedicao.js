//Autor: Felipe Piva Silva - 26006616
// Chamadas à API da tela de edição de demandas.
// O endereço acompanha o host da página; o backend escuta na porta 3000.
const API_EDICAO_URL = `http://${location.hostname}:3000`;

// Entrega o JSON à tela ou lança um erro com a mensagem e o código HTTP.
async function tratarRespostaEdicao(resposta) {
    // Uma resposta 204 indica sucesso sem corpo para converter em JSON.
    if (resposta.status === 204) return null;

    const dados = await resposta.json();
    if (!resposta.ok) {
        const erro = new Error(dados.mensagem || "Erro ao realizar a requisição");
        // A tela usa o status 401 para voltar ao login quando a sessão expira.
        erro.status = resposta.status;
        throw erro;
    }
    return dados;
}

// Confere a conexão mesmo quando a URL de edição está sem um ID válido.
// A rota raiz não exige login nem consulta o banco.
async function verificarServidorEdicao() {
    const resposta = await fetch(`${API_EDICAO_URL}/`);
    if (!resposta.ok) throw new Error("Não foi possível conectar ao servidor.");
}

// Lista os projetos que podem aparecer no formulário de edição.
async function projetosEdicao() {
    const resposta = await fetch(`${API_EDICAO_URL}/projetos`, {
        // Todas as rotas desta tela exigem o cookie de sessão.
        credentials: "include"
    });
    return tratarRespostaEdicao(resposta);
}

// Atualiza as opções de responsável quando o projeto selecionado muda.
async function usuariosDoProjetoEdicao(projetoId) {
    const resposta = await fetch(`${API_EDICAO_URL}/projetos/${encodeURIComponent(projetoId)}/usuarios`, {
        credentials: "include"
    });
    return tratarRespostaEdicao(resposta);
}

// Lê a demanda pelo ID da URL e obtém também a permissão de edição.
async function buscarDemandaEdicao(id) {
    const resposta = await fetch(`${API_EDICAO_URL}/demandas/${encodeURIComponent(id)}/edicao`, {
        credentials: "include"
    });
    return tratarRespostaEdicao(resposta);
}

// Salva os dados editados; para membros participantes do projeto, o corpo contém só o status.
async function atualizarDemanda(id, dados) {
    const resposta = await fetch(`${API_EDICAO_URL}/demandas/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
        credentials: "include"
    });
    return tratarRespostaEdicao(resposta);
}
