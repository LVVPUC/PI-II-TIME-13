// Autor: Leonardo Varela Vacari

// Constantes e elementos do HTML 
const MINIMO = 20;
const MAXIMO = 300;

const form = document.getElementById('form-comentario');
const campoComentario = document.getElementById('campo-comentario');
const botaoComentar = document.getElementById('btn-comentar');
const aviso = document.getElementById('aviso');
const botaoConcluir = document.getElementById('botao-concluir');
const botaoCancelar = document.getElementById('botao-cancelar');
const botaoEditar = document.getElementById('botao-editar');
const listaComentarios = document.getElementById('lista-comentarios');
const listaHistorico = document.getElementById('lista-historico');

const demandaId = new URLSearchParams(location.search).get("id");

// Cria o objeto do Bootstrap que controla o modal (#modal-concluir do detalhes.html).
const modalConcluir = new bootstrap.Modal(document.getElementById('modal-concluir'));
const btnConfirmarConcluir = document.getElementById('btn-confirmar-concluir');

// Funciona igual ao de concluir, só que para o #modal-cancelar e a rota de cancelar.
const modalCancelar = new bootstrap.Modal(document.getElementById('modal-cancelar'));
const btnConfirmarCancelar = document.getElementById('btn-confirmar-cancelar');

// Mensagem de erro em vermelho no topo da página (#erro-detalhes do detalhes.html)
const avisoErro = document.getElementById('erro-detalhes');


// Funções utilitárias 

// "2026-08-10T14:20:00" ou "2026-09-14" -> "10/08/2026" ou "14/09/2026"
function formatarData(data, texto = "Não atribuído") {
    if (!data) {
        return texto;
    }

    // Pega apenas a parte da data ("2026-09-14") e separa em [ano, mes, dia]
    const [ano, mes, dia] = data.slice(0, 10).split('-');

    return `${dia}/${mes}/${ano}`;
}

function formatarDataHora(data, texto = "Sem horário registrado") {
    if (!data) {
        return texto;
    }
    
    // Aqui o regex é necessário pois o split só aceita um separador por vez
    const [ano, mes, dia, hora, minuto] = data.slice(0, 16).split(/[-T:]/);

    return `${dia}/${mes}/${ano} ${hora}:${minuto}`
}

// "Em revisão" -> "em-revisao", "Crítica" -> "critica" (bate com as classes do padrao.css)
function paraClasse(texto) {
    return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replaceAll(" ", "-");
}

function negrito (texto) {
    const strong = document.createElement('strong');
    strong.textContent = texto;
    return strong;
}


// Validação do comentário

// Devolve a mensagem de erro do comentário, ou null se estiver tudo certo
// Usa trim() pra espaços no começo/fim não contarem como caracteres
function validar(valor) {
    const tamanho = valor.trim().length;
    
    if (tamanho === 0) {
        return "Escreva um comentário antes de enviar";
    }
    if (tamanho < MINIMO) {
        return `Mínimo: ${MINIMO} caracteres - [${tamanho}]`;
    }
    if (tamanho > MAXIMO) {
        return `Máximo: ${MAXIMO} caracteres - [${tamanho}]`;
    }
    return null;
}

// Mostra o erro, ou o contador quando o comentário está válido
function atualizarAviso() {
    const valor = campoComentario.value;
    const erro = validar(valor);
    
    // is-invalid e do Bootstrap: deixa a mensagem (invalid-feedback) visivel
    if (erro !== null) {
        campoComentario.classList.add("is-invalid");
        aviso.textContent = erro;
        aviso.className = "invalid-feedback";
    } else {
        campoComentario.classList.remove("is-invalid");
        aviso.textContent = `${valor.trim().length}/${MAXIMO}`;
        aviso.className = "mensagem";
    }
}

// Some com a mensagem e a borda vermelha
function limparAviso() {
    campoComentario.classList.remove("is-invalid");
    aviso.textContent = "";
    aviso.className = "";
}


// Tratamento de erros

// Mostra o erro em vermelho no topo da página, sem redirecionar nem bloquear a tela.
// 400, 403, 404 e 409 trazem uma mensagem útil do backend; qualquer outro erro (500 ou fetch sem resposta,
// que não tem status) é tratado como servidor fora.
function mostrarErroDetalhes(erro) {
    // 401: sessão expirada ou ninguém logado, vai direto para o login (sem mensagem)
    if (erro.status === 401) {
        window.location.href = "../index.html";
        return;
    }

    const erroDoCliente = [400, 403, 404, 409].includes(erro.status);
    avisoErro.textContent = erroDoCliente ? erro.message : "Não foi possível conectar ao servidor.";
    avisoErro.hidden = false;

    // Servidor fora: não dá para concluir, cancelar, editar nem comentar
    if (!erroDoCliente) {
        desabilitarBotoesAcao();
        desabilitarComentario();
    }
    
    avisoErro.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// Some com a mensagem de erro anterior (chamado antes de uma nova ação)
function limparErroDetalhes() {
    avisoErro.hidden = true;
    avisoErro.textContent = "";
}


// Funções de tela

// O Editar é um <a>, que não tem "disabled": tira o href e usa a classe do Bootstrap
function desabilitarEditar() {
    botaoEditar.removeAttribute('href');
    botaoEditar.setAttribute('aria-disabled', 'true');
    botaoEditar.classList.add('disabled');
}

function desabilitarBotoesAcao() {
    botaoConcluir.disabled = true;
    botaoCancelar.disabled = true;
    desabilitarEditar();
}

// Servidor fora: não dá para enviar comentário (o campo e o botão ficam desabilitados).
// Fica separada do desabilitarBotoesAcao porque aquela também roda em demanda finalizada,
// e comentar em demanda concluída ou cancelada continua permitido
function desabilitarComentario() {
    campoComentario.disabled = true;
    botaoComentar.disabled = true;
}

function atualizarBotoes(status, prazo, perfil) {
    const finalizada = status === "Concluída" || status === "Cancelada";
    const temPrazo = prazo != null
    const podeGerenciar = perfil === "Administrador" || perfil === "Líder de Projeto";

    // Finalizada: nenhuma ação é permitida
    if (finalizada) {
        desabilitarBotoesAcao();
        return;
    }

    // Editar: sem checagem de perfil, fica habilitado enquanto não finalizada
    botaoConcluir.disabled = !podeGerenciar || status !== "Em revisão" || !temPrazo;
    botaoCancelar.disabled = !podeGerenciar;
}

function preencherDemanda(demanda) {
    // Conteúdo principal
    document.getElementById("numero-demanda").textContent = `Demanda #${demandaId}`;
    document.getElementById("titulo-demanda").textContent = demanda.titulo;
    document.getElementById("descricao-demanda").textContent = demanda.descricao;

    // Informações laterais
    const responsavel = document.getElementById("responsavel-demanda");

    if (demanda.nome_responsavel === null) {
        responsavel.textContent = "Não atribuído";
        responsavel.classList.add("sem-valor");
    } else {
        responsavel.textContent = demanda.nome_responsavel;
    }

    const prioridade = document.getElementById("prioridade-demanda");
    prioridade.textContent = demanda.prioridade;
    prioridade.classList.add(`prioridade-${paraClasse(demanda.prioridade)}`);

    const statusDemanda = document.getElementById('status-demanda');
    statusDemanda.textContent = demanda.status;
    statusDemanda.classList.add(`status-${paraClasse(demanda.status)}`);

    document.getElementById("data-criacao").textContent = formatarData(demanda.dataCriacao);
    document.getElementById("ultima-atualizacao").textContent = formatarData(demanda.dataAtualizacao);

    const prazoFinalizacao = document.getElementById("prazo-finalizacao");
    prazoFinalizacao.textContent = formatarData(demanda.prazoFinalizacao);

    // 'prazoFinalizacao' é o elemento HTML, não o valor da data.
    // Por isso, passamos demanda.prazoFinalizacao (o dado real) para formatarData().
    if (formatarData(demanda.prazoFinalizacao) === "Não atribuído") {
        prazoFinalizacao.classList.add("sem-valor");
    }

    document.getElementById("data-conclusao").textContent = formatarData(demanda.dataConclusao, "-");

    document.getElementById("projeto-demanda").textContent = demanda.nome_projeto;
    document.getElementById("tipo-demanda").textContent = demanda.tipo;

    // leva o id para a tela de edição
    botaoEditar.href = `edicao.html?id=${encodeURIComponent(demandaId)}`;
}


// Funções de carregamento (API)

async function carregarDemanda() {
    try {
        const demanda = await detalhesDemanda(demandaId);
        const usuario = await sessaoAtual; // vem do sessao.js (null se ninguém logado)
        preencherDemanda(demanda);
        atualizarBotoes(demanda.status, demanda.prazoFinalizacao, usuario?.perfil);
        campoComentario.value = ''; // Caso o tenha comentário registrado no campo, ao dar reload na página limpa o campo
    } catch (erro) {
        // 400 (sem id / id inválido), 401, 403, 404, 500 ou servidor desligado
        mostrarErroDetalhes(erro);
    }
}

async function carregarComentarios() {
    let comentarios;
    try {
        comentarios = await comentariosDemanda(demandaId);
    } catch (erro) {
        mostrarErroDetalhes(erro);
        return;
    }

    // Ao recarregar depois de um POST, os comentários não ficam duplicados
    listaComentarios.replaceChildren();

    if (comentarios.length === 0) {
        const vazio = document.createElement('p');
        vazio.textContent = "Nenhum comentário registrado";
        listaComentarios.append(vazio);
        return; // Retorna para não cair no for
    }

    for (const comentario of comentarios) {
        const article = document.createElement('article');
        article.className = "detalhes-comentario";

        const metadadoComentario = document.createElement('p');
        metadadoComentario.textContent = `${comentario.nome_usuario} - ${formatarDataHora(comentario.data)}`;

        const textoComentario = document.createElement('p');
        // textcontent ao inves de innerHTML pois alguém poderia enviar <script>
        textoComentario.textContent = `${comentario.comentario}`;

        article.append(metadadoComentario, textoComentario);
        listaComentarios.append(article);
    }
}

async function carregarHistorico() {
    let historico;
    try {
        historico = await historicoDemanda(demandaId);
    } catch (erro) {
        mostrarErroDetalhes(erro);
        return;
    }

    if (historico.length === 0) {
        const vazio = document.createElement('p');
        vazio.textContent = "Nenhuma alteração registrada";
        listaHistorico.append(vazio);
        return; // Retorna para não cair no for
    }

    for (const alteracao of historico) {

        const textoAlteracao = document.createElement('li');
        const data = formatarData(alteracao.data);
        // Array com as partes da frase, na ordem em que aparecem na tela.
        // Mistura strings (texto puro) e elementos <strong> (retornados por negrito()).
        let partes;

        if (alteracao.campo_alterado === "responsavel") {
            const anterior = alteracao.valor_anterior ?? "Sem Responsável";
            const novo = alteracao.valor_novo ?? "Sem Responsável";
            // [texto, <strong>anterior</strong>, texto, <strong>novo</strong>]
            partes = [" atribuiu o responsável de ", negrito(anterior), " para ", negrito(novo)];
        } else if (alteracao.campo_alterado === "status") {
            partes = [" alterou o status de ", negrito(alteracao.valor_anterior), " para ", negrito(alteracao.valor_novo)];
        } else if (alteracao.campo_alterado === "prioridade") {
            partes = [" alterou a prioridade de ", negrito(alteracao.valor_anterior), " para ", negrito(alteracao.valor_novo)];
        } else if (alteracao.campo_alterado === "prazo") {
            partes = [" alterou o prazo de ", negrito(formatarData(alteracao.valor_anterior, "Sem Prazo")), " para ", negrito(formatarData(alteracao.valor_novo, "Sem Prazo"))];
        } else if (alteracao.campo_alterado === "tipo") {
            partes = [" alterou o tipo de ", negrito(alteracao.valor_anterior), " para ", negrito(alteracao.valor_novo)];
        }

        // O "..." (spread) abre o array e passa cada item como argumento separado do append,
        // como se fosse append(nome, texto, strong, texto, strong, data).
        // O append aceita strings (viram texto) e elementos (são inseridos como estão).
        textoAlteracao.append(negrito(alteracao.nome_usuario), ...partes, ` - ${data}`);
        listaHistorico.append(textoAlteracao);
    }
}


// Eventos

// Campo de comentário 

// Conforme o usuário digita no campo vai atualizando a mensagem de erro
campoComentario.addEventListener('input', atualizarAviso);

// Se o campo estiver vazio e fora do foco tira as mensagens e o erro (indica que o usuário não vai comentar)
campoComentario.addEventListener('blur', () => {
    if (campoComentario.value.trim().length === 0) {
        limparAviso();
    }
});

// Ao clicar no campo, reavalia em vez de manter o estado antigo:
// vazio -> limpa o erro (usuário vai começar a escrever)
// com texto -> mostra o erro ou o contador conforme o conteúdo atual
campoComentario.addEventListener('focus', () => {
    if (campoComentario.value.trim().length === 0) {
        limparAviso();
    } else {
        atualizarAviso();
    }
});

// Envio do comentário

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    limparErroDetalhes();
    if (validar(campoComentario.value) !== null) {
        atualizarAviso();
        return;
    }
    // Se a API falhar, o await lança um erro e o reload() não é executado, ao fazer o catch deixar tentar de novo
    try {
        await inserirComentario(demandaId, campoComentario.value);
        window.location.reload();
    } catch (erro) {
        // 400 (texto recusado pelo backend): a mensagem aparece junto do campo, como a validação do front
        if (erro.status === 400) {
            campoComentario.classList.add("is-invalid");
            aviso.textContent = erro.message;
            aviso.className = "invalid-feedback";
            return;
        }
        // o comentário continua no campo, então o usuário pode enviar novamente
        mostrarErroDetalhes(erro);
    }
});

// Modal concluir

// Botão concluir da página abre o modal
botaoConcluir.addEventListener('click', () => modalConcluir.show());

// Botão de confirmar que conclui a demanda realmente
btnConfirmarConcluir.addEventListener('click', async () => {
    btnConfirmarConcluir.disabled = true; // evita clique duplo enquanto a requisição está em andamento
    limparErroDetalhes();
    // Se a API falhar, o await lança um erro e o reload() não é executado, ao fazer o catch deixar tentar de novo
    try {
        await concluirDemanda(demandaId);
        window.location.reload();
    } catch (erro) {
        btnConfirmarConcluir.disabled = false; // reabilita o botão para tentar de novo
        modalConcluir.hide(); // fecha a confirmação para a mensagem aparecer na página
        mostrarErroDetalhes(erro);
    }
});

// Modal cancelar 

// O botão cancelar da página abre o modal
botaoCancelar.addEventListener('click', () => modalCancelar.show());

// Botão de confirmar que cancela a demanda realmente
btnConfirmarCancelar.addEventListener('click', async () => {
    btnConfirmarCancelar.disabled = true; // evita clique duplo enquanto a requisição está em andamento
    limparErroDetalhes();
    // Se a API falhar, o await lança um erro e o reload() não é executado, ao fazer o catch deixar tentar de novo
    try {
        await cancelarDemanda(demandaId);
        window.location.reload();
    } catch (erro) {
        btnConfirmarCancelar.disabled = false; // reabilita o botão para tentar de novo
        modalCancelar.hide();
        mostrarErroDetalhes(erro);
    }
});


// Inicialização
carregarDemanda();
carregarComentarios();
carregarHistorico();
// Botão voltar: leva à listagem com os filtros, busca e ordenação que ela tinha antes.
// A listagem grava essa query no sessionStorage (chave "queryListagem"). Não usamos history.back()
// porque ele só volta uma entrada: depois de passar pela edição, essa entrada seria outra tela de detalhes ou a edição.
document.getElementById('btn-voltar').addEventListener('click', (e) => {
    // Cancela o href fixo ("listagem.html"), que abriria a listagem sem a query
    e.preventDefault();

    let query = '';
    try {
        query = sessionStorage.getItem('queryListagem') || '';
    } catch (erro) {
        // sessionStorage bloqueado: abre a listagem sem filtros
    }
    window.location.href = 'listagem.html' + query;
});
