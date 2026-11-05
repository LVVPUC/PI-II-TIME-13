# PI-II-Time-13
O **Sistema de Acompanhamento de Demandas de Desenvolvimento** é uma aplicação web voltada para a organização, rastreamento e controle de atividades em projetos de software. A ferramenta permite registrar tarefas, defeitos (*bugs*), melhorias e documentações, acompanhando todo o seu ciclo de vida desde a abertura até a conclusão ou cancelamento.

O sistema organiza o fluxo de trabalho por meio de diferentes níveis de acesso (Administrador, Líder de Projeto e Membro da Equipe), permitindo atribuir responsáveis, definir prioridades e prazos, além de manter um histórico detalhado de alterações e comentários para apoiar o acompanhamento e a produtividade da equipe.

## Nome dos Integrantes:
1. Arthur de Souza Gimenes Antiqueira;
2. Felipe Piva Silva;
3. Guilherme Luis Da Silveira;
4. Leonardo Varela Vacari;
5. Vinicius Hegues Baiocco.


## Curso: Engenharia de Software 


## Componente Curricular: Projeto Integrador II


## Semestre / Ano: 2° Semestre 1° Ano


## Professora Orientadora: Renata Antonia Tadeu Arantes


## Estrutura do projeto
```
frontend/            telas do sistema (HTML, CSS e JS)
├── index.html       tela de login (página inicial)
├── pages/           dashboard, listagem, cadastro, edição e detalhes
├── css/  js/        estilos e scripts, um por tela
│                    js/sessao.js: usado por todas as páginas internas (mostra quem entrou e faz o Sair)
backend/             servidor (Node.js + Express + TypeScript)
├── src/             código TypeScript: index.ts (servidor), db.ts (banco), autenticacao.ts (protege as rotas)
│                    e uma rota por tela
├── exemplo.env      modelo do arquivo de configuração do banco
database/
├── script.sql       cria as tabelas e os perfis
└── dados_teste.sql  insere os dados de teste (usuários, projetos, demandas e comentários)
```


## Como rodar o projeto
Precisa do **Node.js 24 (LTS)** (confira com `node --version`) e de acesso a um banco **Oracle**.

### 1. Banco de dados
No banco Oracle (ex.: pelo SQL Developer), rode os dois scripts nesta ordem:
1. `database/script.sql`: cria as tabelas e os 3 perfis
2. `database/dados_teste.sql`: insere os dados de teste

As senhas dos usuários ficam guardadas com hash (bcrypt), nunca em texto.

Para recomeçar do zero, use o bloco **LIMPAR** que está comentado no início do `dados_teste.sql`.

### 2. Configuração (.env)
Dentro de `backend/`, copie o `exemplo.env` para um arquivo chamado `.env` e preencha com os dados do seu banco:
```
ORACLE_HOST=localhost
ORACLE_PORT=1521
ORACLE_SERVICE=XEPDB1
ORACLE_USER=seu_usuario
ORACLE_PASSWORD=sua_senha
PORT=3000
SESSION_SECRET=qualquer_texto_longo_e_aleatorio
```
- `ORACLE_SERVICE`: `XEPDB1` no Oracle XE e `FREEPDB1` no Oracle Free (o `FREE` também funciona, mas é o banco raiz; prefira o `FREEPDB1`).
- `SESSION_SECRET`: segredo que assina o cookie do login. Pode ser qualquer texto, desde que só você saiba. Não use o do `exemplo.env`: ele é público, e quem conhece o segredo consegue fabricar cookies de login válidos.

Sem o `SESSION_SECRET` ou alguma variável do Oracle, o servidor não liga e a mensagem diz qual falta. Se os dados do Oracle estiverem errados, ele liga, mas as rotas que usam o banco respondem 500 e o motivo (`ORA-...`) aparece no terminal.

O `.env` tem senha, então **não vai para o GitHub** (está no `.gitignore`). Cada um cria o seu.

### 3. Servidor (backend)
```bash
cd backend       # rode sempre dentro da pasta backend do código
npm install      # na primeira vez e sempre que o package.json mudar depois de um git pull
npm start        # compila o TypeScript (src/ -> lib/) e liga o servidor; recompila sozinho ao salvar
```
Ao ligar, aparecem *Conectado ao banco Oracle* e *Servidor rodando em http://localhost:3000*. Para desligar, aperte `Ctrl + C`.

### 4. Telas (frontend)
Abra o `frontend/index.html` com o **Live Server** do VS Code. A primeira tela é o login; depois de entrar, o sistema vai para o dashboard.

Ao entrar, o servidor cria uma sessão e o navegador guarda um cookie com ela: as páginas internas mostram quem entrou, e o **Sair** encerra a sessão. A sessão fica na memória do servidor, então quando ele reinicia é preciso entrar de novo.


## Usuários de teste
No banco as senhas estão com hash; abaixo estão em texto, para fazer o login.

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | ana.souza@pi2.com | Admin@123 |
| Líder de Projeto | carlos.lima@pi2.com | Lider@123 |
| Líder de Projeto | beatriz.alves@pi2.com | Lider@456 |
| Membro da Equipe | diego.martins@pi2.com | Membro@123 |
| Membro da Equipe | fernanda.rocha@pi2.com | Membro@456 |
| Membro da Equipe | gustavo.pereira@pi2.com | Membro@789 |
| Membro da Equipe | helena.costa@pi2.com | Membro@000 |


## Rotas da API
Todas em `http://localhost:3000`. Os erros seguem sempre o mesmo formato: `{ "status": 404, "erro": "Not Found", "mensagem": "..." }`.

Todas as rotas exigem login, menos `/login` e `/logout`. Sem login, respondem `401` com a mensagem *Faça login para continuar.*

| Método | Rota | Tela | O que faz |
|---|---|---|---|
| POST | `/login` | Login | confere e-mail e senha no banco, cria a sessão e devolve o usuário (sem a senha) |
| POST | `/logout` | Todas | encerra a sessão |
| GET | `/usuarios/eu` | Todas | devolve quem está logado |
| GET | `/usuarios` | Login | lista os usuários sem a senha (aceita `?perfil=`) |
| GET | `/dashboard` | Dashboard | indicadores e listas de demandas que pedem atenção |
| GET | `/demandas` | Listagem | lista as demandas, com filtros, busca e ordenação pela query string |
| GET | `/projetos` | Cadastro | lista os projetos |
| POST | `/demandas` | Cadastro | cria uma demanda |
| GET | `/demandas/:id` | Detalhes | devolve uma demanda |
| GET | `/demandas/:id/comentarios` | Detalhes | lista os comentários da demanda |
| POST | `/demandas/:id/comentarios` | Detalhes | adiciona um comentário |

### Testar uma rota protegida pelo terminal
Primeiro faça login guardando o cookie (`-c`), depois mande o cookie em cada rota (`-b`):
```bash
curl -c cookie.txt -X POST -H "Content-Type: application/json" \
     -d '{"email":"ana.souza@pi2.com","senha":"Admin@123"}' http://localhost:3000/login

curl -b cookie.txt http://localhost:3000/demandas
```
No frontend, todo `fetch` para o backend precisa de `credentials: "include"`, senão o cookie não vai junto e a rota responde 401.
