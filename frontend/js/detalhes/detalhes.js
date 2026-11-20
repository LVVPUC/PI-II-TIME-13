// Autor: Leonardo Varela Vacari


// Constantes e elementos do HTML 
const MINIMO = 20;
const MAXIMO = 300;

const form = document.querySelector('#form-comentario');
const campoComentario = document.querySelector('#campo-comentario');
const aviso = document.querySelector('#aviso');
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


// Funções utilitárias 

// "2026-08-10T14:20:00" ou "2026-09-14" -> "10/08/2026" ou "14/09/2026"
function formatarData(data, texto = "Não Atribuído") {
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


// Funções de tela 

function atualizarBotoes(status, prazo, perfil) {
    const finalizada = status === "Concluída" || status === "Cancelada";
    const temPrazo = prazo != null
    const podeGerenciar = perfil === "Administrador" || perfil === "Líder de Projeto";
    
    botaoConcluir.disabled = !podeGerenciar || status !== "Em revisão" || !temPrazo;
    botaoCancelar.disabled = !podeGerenciar || finalizada;
    
    // Editar: sem checagem de perfil, só bloqueia se já finalizada
    if (finalizada) {
        botaoEditar.removeAttribute('href');
        botaoEditar.setAttribute('aria-disabled', 'true');
        botaoEditar.classList.add('disabled');
    }
}

function preencherDemanda(demanda) {
    const prioridade = document.getElementById("prioridade-demanda");
    prioridade.textContent = demanda.prioridade;
    prioridade.classList.add(`prioridade-${paraClasse(demanda.prioridade)}`);
    
    const statusDemanda = document.getElementById('status-demanda');
    statusDemanda.textContent = demanda.status;
    statusDemanda.classList.add(`status-${paraClasse(demanda.status)}`);

    const prazoFinalizacao = document.getElementById("prazo-finalizacao");
    prazoFinalizacao.textContent = formatarData(demanda.prazoFinalizacao);
    
    // 'prazoFinalizacao' é o elemento HTML, não o valor da data.
    // Por isso, passamos demanda.prazoFinalizacao (o dado real) para formatarData().
    if (formatarData(demanda.prazoFinalizacao) === "Não Atribuído") {
        prazoFinalizacao.classList.add("sem-valor");
    }

    const dataConclusao = document.getElementById("data-conclusao");
    dataConclusao.textContent = formatarData(demanda.dataConclusao, "Não concluída");

    if (formatarData(demanda.dataConclusao, "Não conclúida") === "Não conclúida") {
        dataConclusao.classList.add("sem-valor")
    }

    const responsavel = document.getElementById("responsavel-demanda");
    
    if (demanda.nome_responsavel === null) {
        responsavel.textContent = "Não Atribuído";
        responsavel.classList.add("sem-valor");
    } else {
        responsavel.textContent = demanda.nome_responsavel;
    }
    

    document.getElementById("numero-demanda").textContent = `Demanda #${demandaId}`;
    document.getElementById("titulo-demanda").textContent = demanda.titulo;
    document.getElementById("descricao-demanda").textContent = demanda.descricao;
    document.getElementById("tipo-demanda").textContent = demanda.tipo;
    document.getElementById("data-criacao").textContent = formatarData(demanda.dataCriacao);
    document.getElementById("ultima-atualizacao").textContent = formatarData(demanda.dataAtualizacao);
    document.getElementById("projeto-demanda").textContent = demanda.nome_projeto;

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
        // 400 (sem id / id inválido), 403, 404, 500 ou servidor desligado:
        // 401: sessão expirada ou ninguém logado, vai direto para o login (sem alerta)
        if (erro.status === 401) {
            window.location.href = "../index.html";
            return;
        }
        // demais erros: avisa com um alerta do navegador e volta para o dashboard
        if ([400, 403, 404].includes(erro.status)) {
            alert(erro.message);
        } else {
            alert("Não foi possível conectar ao servidor. Tente novamente.");
        }
        window.location.href = "dashboard.html";
    }
}

async function carregarComentarios() {
    let comentarios;
    try {
        comentarios = await comentariosDemanda(demandaId);
    } catch (erro) {
        // 401: carregarDemanda já redireciona para o login
        if (erro.status === 401) {
            return;
        }
        if ([400, 403, 404].includes(erro.status)) {
            alert(erro.message);
        } else {
            alert("Não foi possível conectar ao servidor. Tente novamente.");
        }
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
        // 401: carregarDemanda já redireciona para o login
        if (erro.status === 401) {
            return;
        }
        if ([400, 403, 404].includes(erro.status)) {
            alert(erro.message);
        } else {
            alert("Não foi possível conectar ao servidor. Tente novamente.");
        }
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
    if (validar(campoComentario.value) !== null) {
        atualizarAviso();
        return;
    }
    // Se a API falhar, o await lança um erro e o reload() não é executado, ao fazer o catch deixar tentar de novo
    try {
        await inserirComentario(demandaId, campoComentario.value);
        window.location.reload();
    } catch (erro) {
        // 401: sessão expirada, vai direto para o login
        if (erro.status === 401) {
            window.location.href = "../index.html";
            return;
        }
        // o comentário continua no campo, então o usuário pode enviar novamente
        if ([400, 403, 404].includes(erro.status)) {
            alert(erro.message);
        } else {
            alert("Não foi possível conectar ao servidor. Tente novamente.");
        }
    }
});

// Modal concluir

// Botão concluir da página abre o modal
botaoConcluir.addEventListener('click', () => modalConcluir.show());

// Botão de confirmar que conclui a demanda realmente
btnConfirmarConcluir.addEventListener('click', async () => {
    btnConfirmarConcluir.disabled = true; // evita clique duplo enquanto a requisição está em andamento
    // Se a API falhar, o await lança um erro e o reload() não é executado, ao fazer o catch deixar tentar de novo
    try {
        await concluirDemanda(demandaId);
        window.location.reload();
    } catch (erro) {
        // 401: sessão expirada, vai direto para o login
        if (erro.status === 401) {
            window.location.href = "../index.html";
            return;
        }
        btnConfirmarConcluir.disabled = false; // reabilita o botão para tentar de novo
        if ([400, 403, 404, 409].includes(erro.status)) {
            alert(erro.message);
        } else {
            alert("Não foi possível conectar ao servidor. Tente novamente.");
        }
    }
});

// Modal cancelar 

// O botão cancelar da página abre o modal
botaoCancelar.addEventListener('click', () => modalCancelar.show());

// Botão de confirmar que cancela a demanda realmente
btnConfirmarCancelar.addEventListener('click', async () => {
    btnConfirmarCancelar.disabled = true; // evita clique duplo enquanto a requisição está em andamento
    // Se a API falhar, o await lança um erro e o reload() não é executado, ao fazer o catch deixar tentar de novo
    try {
        await cancelarDemanda(demandaId);
        window.location.reload();
    } catch (erro) {
        // 401: sessão expirada, vai direto para o login
        if (erro.status === 401) {
            window.location.href = "../index.html";
            return;
        }
        btnConfirmarCancelar.disabled = false; // reabilita o botão para tentar de novo
        if ([400, 403, 404, 409].includes(erro.status)) {
            alert(erro.message);
        } else {
            alert("Não foi possível conectar ao servidor. Tente novamente.");
        }
    }
});


// Inicialização
carregarDemanda();
carregarComentarios();
carregarHistorico();
