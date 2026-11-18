// autor: Vinicius Hegues Baiocco
// autor: Leonardo Varela Vacari

// servidor do PI-II: conecta ao banco Oracle, liga a sessao de login e registra as rotas de cada tela
// para rodar, rode dentro da pasta backend: npm start (compila o TypeScript para lib/ e liga o servidor)

// carrega o backend/.env para o process.env antes de qualquer outra coisa
import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import session from "express-session";
import { initPool, closePool } from "./db";

import rotaLogin from "./login";
import rotaDashboard from "./dashboard";
import rotaListagem from "./listagem";
import rotaDetalhes from "./detalhes";
import rotaCadastro from "./cadastro-edicao";

const app = express();

// porta vem do .env (PORT); se nao estiver definida, usa 3000
const porta = Number(process.env.PORT) || 3000;

// libera qualquer origem (Live Server em qualquer porta, outras ferramentas) a chamar esta API,
// combinado com o professor para a fase de desenvolvimento
// origin: true repete na resposta a origem que fez o pedido: com cookie o navegador nao aceita "*"
// credentials: true deixa o navegador enviar e receber o cookie do login
// um site de fora ate consegue chamar, mas o navegador nao manda o cookie de outro site (SameSite=Lax),
// entao ele cai no 401 das rotas protegidas
app.use(cors({
    origin: true,
    credentials: true
}));

// segredo que assina o cookie do login: sem ele a sessao nao funciona,
// entao o servidor para aqui com uma mensagem clara em vez de quebrar so no primeiro login
if (!process.env.SESSION_SECRET) {
    throw new Error("Variável faltando no backend/.env: SESSION_SECRET. Use o backend/exemplo.env como modelo.");
}

// sessao de login: o navegador guarda so um cookie com o numero da sessao,
// e o que importa (ex.: req.session.usuarioId) fica na memoria do servidor.
// por ficar na memoria, todo mundo e deslogado quando o servidor reinicia (ex.: ao salvar um .ts)
// sem prazo: o cookie vale ate fechar o navegador
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,              // so regrava a sessao se algo mudou
    saveUninitialized: false,   // so cria sessao (e cookie) para quem fez login
    // lax: o navegador so manda o cookie para o mesmo site (127.0.0.1:5501 e :3000 sao o mesmo site,
    // a porta nao conta). escrito aqui porque nem todo navegador aplica isso sozinho (o Firefox nao)
    cookie: { sameSite: "lax" }
}));

// o tipo do req.session (SessionData) vem do express-session e nao tem usuarioId:
// este bloco acrescenta o campo nesse tipo, para o TypeScript aceitar req.session.usuarioId.
// nao gera codigo nenhum, so serve para o TypeScript conferir, e vale para todos os arquivos
declare module "express-session" {
    interface SessionData {
        usuarioId: number;
    }
}

// permite ler o corpo das requisicoes em JSON (req.body), usado nos POST e PUT
app.use(express.json());

// quando alguem acessa http://localhost:3000/ o servidor responde essa mensagem
// req = o que chegou no servidor, res = a resposta que ele devolve
app.get("/", (req: Request, res: Response) => {
    res.send("Servidor do PI-II funcionando!");
});

// rotas de cada tela: precisam vir ANTES do 404 abaixo, porque o Express testa na ordem
// e o 404 responde qualquer requisicao que chegar nele
app.use(rotaLogin);
app.use(rotaDashboard);
app.use(rotaListagem);
app.use(rotaCadastro);
app.use(rotaDetalhes);

// rota que nao existe: devolve 404 no mesmo formato JSON das outras rotas
app.use((req: Request, res: Response) => {
    res.status(404).json({ status: 404, erro: "Not Found", mensagem: "Rota não encontrada" });
});

// erro inesperado (ex.: falha no banco): devolve 500 em JSON em vez de HTML
// precisa dos 4 parametros para o Express reconhecer como tratador de erro
app.use((erro: Error & { type?: string }, req: Request, res: Response, next: NextFunction) => {
    // corpo com JSON mal formado (ex.: {email:) e erro de quem enviou, entao e 400 e nao 500
    if (erro.type === "entity.parse.failed") {
        return res.status(400).json({ status: 400, erro: "Bad Request", mensagem: "JSON inválido no corpo da requisição" });
    }
    console.error(erro);
    return res.status(500).json({ status: 500, erro: "Internal Server Error", mensagem: "Erro interno do servidor" });
});

// primeiro abre o pool de conexoes com o Oracle, so depois liga o servidor
// assim nenhuma rota recebe requisicao sem o banco estar pronto
async function iniciar() {
    try {
        await initPool();
        console.log("Conectado ao banco Oracle");

        app.listen(porta, () => {
            console.log(`Servidor rodando em http://localhost:${porta}`);
        });
    } catch (erro) {
        console.error("Nao foi possivel conectar ao banco:", erro);
        process.exit(1);
    }
}

// ao encerrar (Ctrl+C = SIGINT, ou o tsc-watch reiniciando = SIGTERM),
// fecha o pool para devolver as conexoes ao Oracle antes de sair
async function encerrar() {
    console.log("Encerrando servidor...");
    await closePool();
    process.exit(0);
}

process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);

iniciar();
