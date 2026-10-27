/**
 * Autor: Leonardo Varela Vacari
 *
 * Observações:
 *  - Data de referência dos testes: 2026-10-16 ("hoje").
 *  - Critério sugerido para "em aberto": status diferente de Concluída e Cancelada.
 *    (Para críticas em aberto prioridade Crítica + status Aberta.)
 *  - Critério sugerido para "próximas do prazo": prazo entre hoje e hoje + 7 dias,
 *    em demandas que não estejam Concluídas nem Canceladas.
 *  - "Atrasada" não é status: é calculada (prazo anterior a hoje e status diferente
 *    de Concluída e Cancelada). Concluída fora do prazo: dataConclusao posterior ao prazo.
 *  - As senhas seguem as regras da tela de login (8+ caracteres, maiúscula, minúscula,
 *    número e um de _ ! @); senha fora da regra é recusada pelo login.js antes de chegar ao servidor.
 *  - As senhas estão em texto puro apenas porque são dados de teste.
 *    Nunca devolver o campo "senha" nas respostas da API.
 */


export type PerfilUsuario = "Administrador" | "Líder de Projeto" | "Membro da Equipe";
export type TipoDemanda = "Tarefa" | "Defeito" | "Melhoria" | "Documentação";
export type PrioridadeDemanda = "Crítica" | "Alta" | "Média" | "Baixa";
export type StatusDemanda = "Aberta" | "Em andamento" | "Em revisão" | "Concluída" | "Cancelada";

export interface Usuario {
    id: number,
    nome: string,
    email: string,
    senha: string,
    perfil: PerfilUsuario
}

export interface Projeto {
    id: number,
    nome: string,
    descricao: string,
    liderId: number
}

export interface Demanda {
    id: number,
    titulo: string,
    descricao: string,
    tipo: TipoDemanda,
    prioridade: PrioridadeDemanda,
    status: StatusDemanda,
    projetoId: number,
    responsavelId: number | null, // pode ficar em branco
    dataCriacao: string,                 
    dataAtualizacao: string,             
    prazoFinalizacao: string | null,
    dataConclusao: string | null         // preenchida pelo servidor quando o status virar Concluída; null nas demais
}

export interface Comentario {
    id: number,
    demandaId: number,
    usuarioId: number,
    texto: string,
    dataHora: string        
}

// Usuários

export let usuarios: Usuario[] = [
    { id: 1, nome: "Ana Souza",       email: "ana.souza@pi2.com",       senha: "Admin@123", perfil: "Administrador" },
    { id: 2, nome: "Carlos Lima",     email: "carlos.lima@pi2.com",     senha: "Lider@123", perfil: "Líder de Projeto" },
    { id: 3, nome: "Beatriz Alves",   email: "beatriz.alves@pi2.com",   senha: "Lider@456", perfil: "Líder de Projeto" },
    { id: 4, nome: "Diego Martins",   email: "diego.martins@pi2.com",   senha: "Membro@123", perfil: "Membro da Equipe" },
    { id: 5, nome: "Fernanda Rocha",  email: "fernanda.rocha@pi2.com",  senha: "Membro@456", perfil: "Membro da Equipe" },
    { id: 6, nome: "Gustavo Pereira", email: "gustavo.pereira@pi2.com", senha: "Membro@789", perfil: "Membro da Equipe" },
    { id: 7, nome: "Helena Costa",    email: "helena.costa@pi2.com",    senha: "Membro@000", perfil: "Membro da Equipe" } // sem demandas atribuídas
];

// Projetos

export let projetos: Projeto[] = [
    { id: 1, nome: "Portal do Cliente",       descricao: "Portal web para acompanhamento de pedidos pelos clientes.", liderId: 2 },
    { id: 2, nome: "App de Entregas",         descricao: "Aplicativo móvel para gestão e rastreio de entregas.",      liderId: 3 },
    { id: 3, nome: "Migração de Banco",       descricao: "Migração e otimização da base de dados corporativa.",       liderId: 2 },
    { id: 4, nome: "Site Institucional",      descricao: "Renovação do site institucional da empresa.",               liderId: 3 },
    { id: 5, nome: "Intranet Corporativa",    descricao: "Intranet interna (projeto novo, ainda sem demandas).",      liderId: 2 } // projeto vazio
];

// Demandas

export let demandas: Demanda[] = [
    // Críticas em aberto (Crítica + Aberta)
    {
        id: 1,
        titulo: "Implementar autenticação de dois fatores",
        descricao: "Adicionar segundo fator por e-mail no login do portal para reforçar a segurança.",
        tipo: "Tarefa", prioridade: "Crítica", status: "Aberta",
        projetoId: 1, responsavelId: 4,
        dataCriacao: "2026-10-12T09:30:00", dataAtualizacao: "2026-10-12T09:30:00",
        prazoFinalizacao: "2026-10-19",
        dataConclusao: null
    },
    {
        id: 2,
        titulo: "Erro 500 ao finalizar pedido",
        descricao: "O servidor retorna erro 500 em alguns pedidos pagos com cartão de crédito.",
        tipo: "Defeito", prioridade: "Crítica", status: "Aberta",
        projetoId: 2, responsavelId: null,
        dataCriacao: "2026-10-14T16:45:00", dataAtualizacao: "2026-10-14T16:45:00",
        prazoFinalizacao: "2026-10-17",
        dataConclusao: null
    },

    // Crítica fora de Aberta (diferencia os critérios de em aberto)
    {
        id: 3,
        titulo: "Falha no backup noturno",
        descricao: "O job de backup termina com erro de espaço em disco todas as madrugadas.",
        tipo: "Defeito", prioridade: "Crítica", status: "Em andamento",
        projetoId: 3, responsavelId: 5,
        dataCriacao: "2026-10-05T08:15:00", dataAtualizacao: "2026-10-13T14:20:00",
        prazoFinalizacao: "2026-10-20",
        dataConclusao: null
    },
    {
        id: 4,
        titulo: "Revisar permissões de acesso",
        descricao: "Auditar quem tem acesso de escrita às tabelas de produção.",
        tipo: "Tarefa", prioridade: "Crítica", status: "Em revisão",
        projetoId: 3, responsavelId: 2,
        dataCriacao: "2026-09-29T10:00:00", dataAtualizacao: "2026-10-14T11:05:00",
        prazoFinalizacao: "2026-10-21",
        dataConclusao: null
    },

    // Abertas de outras prioridades
    {
        id: 5,
        titulo: "Otimizar consulta de relatórios",
        descricao: "A consulta mensal de vendas demora mais de 30 segundos; criar índices adequados.",
        tipo: "Melhoria", prioridade: "Alta", status: "Aberta",
        projetoId: 3, responsavelId: 6,
        dataCriacao: "2026-10-10T13:00:00", dataAtualizacao: "2026-10-10T13:00:00",
        prazoFinalizacao: "2026-11-15",
        dataConclusao: null
    },
    {
        id: 6,
        titulo: "Documentar endpoints da API",
        descricao: "Descrever rotas, parâmetros e exemplos de resposta em JSON.",
        tipo: "Documentação", prioridade: "Média", status: "Aberta",
        projetoId: 1, responsavelId: 5,
        dataCriacao: "2026-10-08T09:00:00", dataAtualizacao: "2026-10-08T09:00:00",
        prazoFinalizacao: null,                                  // sem prazo
        dataConclusao: null
    },
    {
        id: 7,
        titulo: "Corrigir acentuação nos e-mails automáticos",
        descricao: "Caracteres especiais aparecem quebrados nas mensagens enviadas ao cliente.",
        tipo: "Defeito", prioridade: "Baixa", status: "Aberta",
        projetoId: 1, responsavelId: 6,
        dataCriacao: "2026-10-13T15:30:00", dataAtualizacao: "2026-10-13T15:30:00",
        prazoFinalizacao: "2026-12-01",
        dataConclusao: null
    },
    {
        id: 8,
        titulo: "Exportar relatório em PDF",
        descricao: "Permitir ao usuário baixar o relatório de pedidos em formato PDF.",
        tipo: "Melhoria", prioridade: "Alta", status: "Aberta",
        projetoId: 3, responsavelId: 2,
        dataCriacao: "2026-10-09T11:40:00", dataAtualizacao: "2026-10-09T11:40:00",
        prazoFinalizacao: "2026-10-16",                          // vence hoje
        dataConclusao: null
    },
    {
        id: 9,
        titulo: "Documentar restauração do banco",
        descricao: "Escrever o passo a passo de restauração a partir do backup.",
        tipo: "Documentação", prioridade: "Alta", status: "Aberta",
        projetoId: 3, responsavelId: null,
        dataCriacao: "2026-10-11T10:10:00", dataAtualizacao: "2026-10-11T10:10:00",
        prazoFinalizacao: "2026-11-05",
        dataConclusao: null
    },
    {
        id: 10,
        titulo: "Criar testes automatizados do login",
        descricao: "Cobrir cenários de sucesso, senha incorreta e campos vazios.",
        tipo: "Tarefa", prioridade: "Média", status: "Aberta",
        projetoId: 1, responsavelId: 4,
        dataCriacao: "2026-10-06T14:00:00", dataAtualizacao: "2026-10-06T14:00:00",
        prazoFinalizacao: null,
        dataConclusao: null
    },

    // Em andamento
    {
        id: 11,
        titulo: "Tela de rastreamento de entrega",
        descricao: "Exibir no mapa a posição atual do entregador em tempo real.",
        tipo: "Tarefa", prioridade: "Alta", status: "Em andamento",
        projetoId: 2, responsavelId: 4,
        dataCriacao: "2026-09-28T09:20:00", dataAtualizacao: "2026-10-14T17:10:00",
        prazoFinalizacao: "2026-10-30",
        dataConclusao: null
    },
    {
        id: 12,
        titulo: "Corrigir cálculo de frete",
        descricao: "O valor do frete está sendo calculado com a distância errada em pedidos de longa distância.",
        tipo: "Defeito", prioridade: "Alta", status: "Em andamento",
        projetoId: 2, responsavelId: 4,
        dataCriacao: "2026-09-25T08:00:00", dataAtualizacao: "2026-10-12T10:30:00",
        prazoFinalizacao: "2026-10-10",                          // atrasada
        dataConclusao: null
    },
    {
        id: 13,
        titulo: "Atualizar política de privacidade",
        descricao: "Adequar o texto à LGPD e publicar a nova versão no site.",
        tipo: "Documentação", prioridade: "Média", status: "Em andamento",
        projetoId: 4, responsavelId: 5,
        dataCriacao: "2026-10-02T10:00:00", dataAtualizacao: "2026-10-09T16:00:00",
        prazoFinalizacao: "2026-10-23",                          // exatamente hoje + 7 dias
        dataConclusao: null
    },

    // Em revisão
    {
        id: 14,
        titulo: "Botão de login sem foco por teclado",
        descricao: "Ao navegar com Tab, o botão Entrar não recebe o foco visual.",
        tipo: "Defeito", prioridade: "Baixa", status: "Em revisão",
        projetoId: 1, responsavelId: 6,
        dataCriacao: "2026-10-01T09:45:00", dataAtualizacao: "2026-10-15T08:50:00",
        prazoFinalizacao: "2026-10-22",
        dataConclusao: null
    },
    {
        id: 15,
        titulo: "Melhorar contraste das cores do dashboard",
        descricao: "Ajustar as cores das barras para atender ao contraste mínimo de acessibilidade.",
        tipo: "Melhoria", prioridade: "Média", status: "Em revisão",
        projetoId: 1, responsavelId: 5,
        dataCriacao: "2026-09-20T13:30:00", dataAtualizacao: "2026-10-11T09:15:00",
        prazoFinalizacao: "2026-10-25",
        dataConclusao: null
    },

    // Concluídas
    {
        id: 16,
        titulo: "Criar manual do usuário",
        descricao: "Manual em PDF com as principais funcionalidades do portal.",
        tipo: "Documentação", prioridade: "Baixa", status: "Concluída",
        projetoId: 1, responsavelId: 4,
        dataCriacao: "2026-08-25T09:00:00", dataAtualizacao: "2026-09-29T15:00:00",
        prazoFinalizacao: "2026-09-30",
        dataConclusao: "2026-09-29T15:00:00"
    },
    {
        id: 17,
        titulo: "Integrar gateway de pagamento",
        descricao: "Integrar o gateway para pagamentos com cartão e Pix no aplicativo.",
        tipo: "Tarefa", prioridade: "Alta", status: "Concluída",
        projetoId: 2, responsavelId: 6,
        dataCriacao: "2026-08-30T10:30:00", dataAtualizacao: "2026-10-04T18:00:00",
        prazoFinalizacao: "2026-10-05",
        dataConclusao: "2026-10-04T18:00:00"
    },
    {
        id: 18,
        titulo: "Migrar tabelas de usuários",
        descricao: "Mover as tabelas de usuários e perfis para o novo banco relacional.",
        tipo: "Tarefa", prioridade: "Alta", status: "Concluída",
        projetoId: 3, responsavelId: 5,
        dataCriacao: "2026-09-01T08:30:00", dataAtualizacao: "2026-10-12T12:00:00",
        prazoFinalizacao: "2026-10-10",
        dataConclusao: "2026-10-12T12:00:00"
    },

    // Canceladas
    {
        id: 19,
        titulo: "Remover módulo de notificações antigo",
        descricao: "Módulo substituído pelo novo serviço de mensagens.",
        tipo: "Tarefa", prioridade: "Baixa", status: "Cancelada",
        projetoId: 2, responsavelId: null,
        dataCriacao: "2026-09-10T11:00:00", dataAtualizacao: "2026-09-18T09:00:00",
        prazoFinalizacao: null,
        dataConclusao: null
    },
    {
        id: 20,
        titulo: "Redesenhar página inicial",
        descricao: "Nova identidade visual cancelada por decisão da diretoria.",
        tipo: "Melhoria", prioridade: "Média", status: "Cancelada",
        projetoId: 4, responsavelId: 6,
        dataCriacao: "2026-09-15T14:00:00", dataAtualizacao: "2026-10-01T10:00:00",
        prazoFinalizacao: "2026-10-15",                        
        dataConclusao: null
    }
];

// Comentários

export let comentarios: Comentario[] = [
    { id: 1, demandaId: 2,  usuarioId: 3, texto: "Prioridade máxima: está afetando vendas.",                       dataHora: "2026-10-14T17:00:00" },
    { id: 2, demandaId: 2,  usuarioId: 1, texto: "Precisamos de um responsável ainda hoje.",                       dataHora: "2026-10-15T08:30:00" },
    { id: 3, demandaId: 3,  usuarioId: 5, texto: "Identifiquei que os logs antigos estão ocupando o disco.",       dataHora: "2026-10-13T14:25:00" },
    { id: 4, demandaId: 3,  usuarioId: 2, texto: "Pode limpar os logs com mais de 30 dias.",                       dataHora: "2026-10-13T15:10:00" },
    { id: 5, demandaId: 3,  usuarioId: 5, texto: "Limpeza feita, vou monitorar o backup desta noite.",             dataHora: "2026-10-14T09:00:00" },
    { id: 6, demandaId: 12, usuarioId: 4, texto: "Fórmula corrigida, falta validar com casos de longa distância.", dataHora: "2026-10-12T10:35:00" },
    { id: 7, demandaId: 12, usuarioId: 3, texto: "O prazo já venceu, consegue entregar até sexta?",                dataHora: "2026-10-15T16:20:00" },
    { id: 8, demandaId: 14, usuarioId: 6, texto: "Correção enviada para revisão.",                                 dataHora: "2026-10-15T08:55:00" },
    { id: 9, demandaId: 17, usuarioId: 6, texto: "Integração concluída e testada em homologação.",                 dataHora: "2026-10-04T17:50:00" },
    { id: 10, demandaId: 20, usuarioId: 3, texto: "Cancelada conforme decisão da diretoria.",                      dataHora: "2026-10-01T10:00:00" }
];
