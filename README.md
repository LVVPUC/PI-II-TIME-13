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


## O que o sistema faz
| Tela | Funcionalidades |
|---|---|
| **Login** (`index.html`) | Confere e-mail e senha no banco (a senha fica guardada com hash bcrypt) e cria uma sessão por cookie. As páginas internas mostram quem entrou, e o **Sair** encerra a sessão. |
| **Dashboard** | Total de demandas, críticas em aberto, próximas do prazo (próximos 7 dias), atrasadas, contagem por status, por prioridade e por tipo, e concluídas dentro e fora do prazo. Os cards abrem a lista de demandas correspondente num modal. |
| **Listagem** | Lista as demandas com filtros (status, prioridade, tipo, projeto e responsável), busca no título e na descrição (sem diferenciar maiúsculas e acentos) e ordenação por título, data de criação ou prazo. |
| **Cadastro** | Cria uma demanda. Os campos são validados no navegador e de novo no servidor; o prazo não pode estar no passado nem cair num feriado nacional (consulta à BrasilAPI), e o responsável precisa participar do projeto escolhido. |
| **Edição** | Edita a demanda: Administrador e Líder editam todos os campos; o Membro altera só o status. O status segue o fluxo *Aberta → Em andamento → Em revisão*, e demandas Em andamento ou Em revisão precisam ter responsável. Toda mudança de status, responsável, prioridade, prazo ou tipo é registrada no histórico. |
| **Detalhes** | Mostra os dados da demanda, os comentários (com envio de novos, de 20 a 300 caracteres) e o histórico de alterações. Permite **concluir** (a partir de Em revisão, com responsável e prazo) e **cancelar**. |

Em todas as telas, erros vindos do servidor aparecem num aviso no topo da página. Se o servidor estiver fora do ar, a tela avisa "Não foi possível conectar ao servidor." e os botões de ação ficam desabilitados.


## Perfis e permissões
As permissões são conferidas **no servidor**, em todas as rotas: esconder um botão na tela é só conforto, a proteção está no backend.

| Ação | Administrador | Líder de Projeto | Membro da Equipe |
|---|---|---|---|
| Ver demandas, comentários e histórico | todas | só dos projetos em que participa | só dos projetos em que participa |
| Comentar | sim | nos seus projetos | nos seus projetos |
| Criar demanda | sim | nos seus projetos | não |
| Editar demanda | todos os campos | todos os campos, nos seus projetos | só o status, nos seus projetos |
| Concluir e cancelar | sim | nos seus projetos | não |

"Participar" de um projeto é estar na tabela `Participa` do banco.


## Situação atual
- **Pronto:** as seis telas (login, dashboard, listagem, cadastro, edição e detalhes) integradas ao banco Oracle; login com sessão; permissões por perfil no backend; mensagens de erro padronizadas em todas as telas.
- **Não implementado:** cadastro de usuários, de projetos e de equipes (esses dados vêm do `database/dados_teste.sql`) e a recuperação de senha ("Esqueci minha senha").


## Estrutura do projeto
```
frontend/                 telas do sistema (HTML, CSS e JS)
├── index.html            tela de login (página inicial)
├── pages/                dashboard, listagem, cadastro, edição e detalhes
├── css/                  padrao.css (o que se repete em todas as telas) e um arquivo por tela
└── js/
    ├── sessao.js         usado por todas as páginas internas: mostra quem entrou e faz o Sair
    └── <tela>/           uma pasta por tela, com dois arquivos:
                          api<Tela>.js (as chamadas ao servidor) e <tela>.js (o comportamento da tela)
backend/                  servidor (Node.js + Express + TypeScript)
├── src/
│   ├── index.ts          liga o servidor: CORS, sessão, rotas e tratamento de erros
│   ├── db.ts             conexão com o Oracle (pool de conexões)
│   ├── autenticacao.ts   exigirLogin, exigirAdminOuLider e podeAcessarDemanda (protegem as rotas)
│   ├── login.ts          login, logout e usuários
│   ├── dashboard.ts      indicadores do dashboard
│   ├── listagem.ts       listagem com filtros
│   ├── cadastro-edicao.ts  projetos, cadastro e edição de demandas
│   ├── detalhes.ts       demanda, comentários, histórico, concluir e cancelar
│   └── dados.ts          tipos usados pela listagem
└── exemplo.env           modelo do arquivo de configuração
database/
├── script.sql            cria as tabelas e os perfis
└── dados_teste.sql       insere os dados de teste (usuários, projetos, equipes, demandas, comentários e histórico)
```


## Como rodar o projeto
Precisa do **Node.js 24 (LTS)** (confira com `node --version`) e de acesso a um banco **Oracle**. O cadastro e a edição com prazo consultam a BrasilAPI, então é preciso estar com internet.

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

A sessão fica na memória do servidor: quando ele reinicia, é preciso entrar de novo. Quem tenta abrir uma página interna sem ter entrado é mandado para o login.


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

Todas as rotas exigem login, menos `/login` e `/logout`. Sem login, respondem `401` com a mensagem *Faça login para continuar.* Sem permissão, respondem `403`.

| Método | Rota | Tela | O que faz | Quem pode |
|---|---|---|---|---|
| POST | `/login` | Login | confere e-mail e senha no banco, cria a sessão e devolve o usuário (sem a senha) | qualquer um |
| POST | `/logout` | Todas | encerra a sessão | qualquer um |
| GET | `/usuarios/eu` | Todas | devolve quem está logado | logado |
| GET | `/usuarios` | — | lista os usuários sem a senha (aceita `?perfil=`) | logado |
| GET | `/dashboard` | Dashboard | indicadores e listas de demandas que pedem atenção | logado (cada perfil vê só as demandas que pode) |
| GET | `/demandas` | Listagem | lista as demandas, com filtros, busca e ordenação pela query string | logado (cada perfil vê só as demandas que pode) |
| GET | `/projetos` | Cadastro / Edição | lista os projetos que o usuário pode usar | logado |
| GET | `/projetos/:id/usuarios` | Cadastro / Edição | lista os participantes do projeto (para escolher o responsável) | Administrador; Líder do projeto |
| POST | `/demandas` | Cadastro | cria uma demanda | Administrador; Líder no seu projeto |
| GET | `/demandas/:id/edicao` | Edição | devolve a demanda e o que o usuário pode editar nela | quem acessa a demanda |
| PUT | `/demandas/:id` | Edição | edita a demanda e registra o histórico | Administrador e Líder (tudo); Membro (só o status) |
| GET | `/demandas/:id` | Detalhes | devolve uma demanda | quem acessa a demanda |
| GET | `/demandas/:id/comentarios` | Detalhes | lista os comentários da demanda | quem acessa a demanda |
| POST | `/demandas/:id/comentarios` | Detalhes | adiciona um comentário | quem acessa a demanda |
| GET | `/demandas/:id/historico` | Detalhes | lista o histórico de alterações | quem acessa a demanda |
| PUT | `/demandas/:id/concluir` | Detalhes | conclui a demanda (a partir de Em revisão) | Administrador; Líder do projeto |
| PUT | `/demandas/:id/cancelar` | Detalhes | cancela a demanda | Administrador; Líder do projeto |

"Quem acessa a demanda" é o Administrador e quem participa do projeto dela.

### Testar uma rota protegida pelo terminal
Primeiro faça login guardando o cookie (`-c`), depois mande o cookie em cada rota (`-b`):
```bash
curl -c cookie.txt -X POST -H "Content-Type: application/json" \
     -d '{"email":"ana.souza@pi2.com","senha":"Admin@123"}' http://localhost:3000/login

curl -b cookie.txt http://localhost:3000/demandas
```
No frontend, todo `fetch` para o backend precisa de `credentials: "include"`, senão o cookie não vai junto e a rota responde 401.
