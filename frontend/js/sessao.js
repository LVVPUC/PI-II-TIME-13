// autor: Vinicius Hegues Baiocco

// usado pelas 5 paginas de dentro do sistema (pages/), por isso fica fora das pastas de cada tela:
// 1. ao abrir a pagina, pergunta ao servidor quem esta logado (GET /usuarios/eu)
//    e mostra o nome dessa pessoa no cabecalho
// 2. o link "Sair" do menu encerra a sessao no servidor (POST /logout) e volta para o login

// cuidado: os scripts de uma pagina dividem as mesmas variaveis,
// entao estes nomes nao podem se repetir no .js de nenhuma tela
const nomeUsuario = document.querySelector(".detalhes-usuario-botao");
const linkSair = document.querySelector(".detalhes-usuario-dropdown a");

async function conferirSessao() {
    try {
        // 1. pergunta "quem sou eu?"; credentials: "include" manda o cookie do login junto
        const resposta = await fetch(`http://${location.hostname}:3000/usuarios/eu`, {
            credentials: "include"
        });

        // 2. abre o JSON: { id, nome, email, perfil } ou { status, erro, mensagem }
        const dados = await resposta.json();

        // 3. 401: ninguem logado (nunca entrou, saiu, ou o servidor reiniciou)
        if (!resposta.ok) {
            console.warn("Ninguém logado: a página continua aberta (modo desenvolvimento).");
            // ANTES DA ENTREGA: descomentar a linha abaixo para mandar quem nao logou para o login
            window.location.href = "../index.html";
            return null;
        }

        // 4. tem alguem logado: troca o nome fixo do HTML pelo nome de quem entrou
        nomeUsuario.innerText = dados.nome;
        return dados;
    } catch (erro) {
        // 5. servidor desligado: a pagina continua aberta, bom para mexer so no visual
        console.warn("Servidor desligado: não foi possível conferir quem está logado.");
        return null;
    }
}

async function sair(event) {
    // sem isso o link iria direto para o login, sem avisar o servidor
    event.preventDefault();
    try {
        // risca a sessao no servidor: o cookie que o navegador tem deixa de valer
        await fetch(`http://${location.hostname}:3000/logout`, {
            method: "POST",
            credentials: "include"
        });
    } catch (erro) {
        // servidor desligado: as sessoes ja sumiram com ele, entao so segue para o login
    }
    window.location.href = "../index.html";
}

linkSair.addEventListener("click", sair);
// as telas que precisam de id/perfil do usuario fazem: const usuario = await sessaoAtual;
const sessaoAtual = conferirSessao();
