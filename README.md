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


## Como rodar o servidor (backend)
Precisa do **Node.js 24 (LTS)**. Confira com `node --version`.

```bash
cd backend
npm install      # só na primeira vez: baixa o Express e o TypeScript
npm start        # compila o TypeScript (src/ -> lib/) e liga o servidor; recompila sozinho ao salvar
```

Abra http://localhost:3000 no navegador. Deve aparecer *Servidor do PI-II funcionando!*. Para desligar, aperte `Ctrl + C` no terminal.
