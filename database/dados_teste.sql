-- AUTOR: Vinicius Hegues Baiocco
-- Dados de teste do banco do PI-II

-- Regras seguidas pelos dados:
--   Os ids sao gerados pelo banco (IDENTITY), entao as chaves estrangeiras sao buscadas por valores
--     unicos: e-mail do usuario, nome do projeto e titulo da demanda
--   Participa: cada projeto tem um lider e a sua equipe; o Administrador nao participa (enxerga todos)
--   Todo responsavel de demanda participa do projeto dela, e todo comentario é de alguem da equipe
--     (ou do Administrador)
--   Historico: demandas Abertas nao tem alteracoes; nas demais, o status segue:
--     Aberta -> Em andamento -> Em revisao -> Concluida/Cancelada, feito por alguem do projeto,
--     e a ultima alteracao é igual a data_ultima_atualizacao da demanda
--   No historico, o campo "responsavel" guarda o id do usuario (como texto, buscado pelo e-mail)
--   e o "prazo" guarda AAAA-MM-DD
--   Senhas guardadas com hash bcrypt (custo 10); as senhas em texto, para fazer login, estao no README
--   As datas sao de outubro a dezembro/2026 (data de referencia: 03/12/2026, dia da apresentacao).
--     Nesse dia o dashboard mostra 4 demandas proximas do prazo (vencem em ate 7 dias) e 4 atrasadas;
--     em outro dia esses numeros mudam, porque o dashboard compara os prazos com a data de hoje


-- LIMPAR: apaga os dados de teste e reinicia os ids em 1
-- Tire os comentarios das linhas abaixo para usar.

-- DELETE FROM Historico;
-- DELETE FROM Comentario;
-- DELETE FROM Demanda;
-- DELETE FROM Participa;
-- DELETE FROM Projeto;
-- DELETE FROM Usuario;
-- ALTER TABLE Usuario    MODIFY id_usuario    GENERATED ALWAYS AS IDENTITY (START WITH 1);
-- ALTER TABLE Projeto    MODIFY id_projeto    GENERATED ALWAYS AS IDENTITY (START WITH 1);
-- ALTER TABLE Demanda    MODIFY id_demanda    GENERATED ALWAYS AS IDENTITY (START WITH 1);
-- ALTER TABLE Comentario MODIFY id_comentario GENERATED ALWAYS AS IDENTITY (START WITH 1);
-- ALTER TABLE Historico  MODIFY id_historico  GENERATED ALWAYS AS IDENTITY (START WITH 1);
-- COMMIT;


-- Usuario (7)

INSERT INTO Usuario (nome_usuario, email_usuario, senha_usuario, id_perfil) VALUES ('Ana Souza', 'ana.souza@pi2.com', '$2b$10$FGaiDRPTxcdvT99GoK5OouiTFSEsqLmW2P/ZaQi4.ato2vS2m48My', (SELECT id_perfil FROM Perfil WHERE tipo_perfil = 'Administrador'));
INSERT INTO Usuario (nome_usuario, email_usuario, senha_usuario, id_perfil) VALUES ('Carlos Lima', 'carlos.lima@pi2.com', '$2b$10$tpaXfi9u78Jyj4FFza3Zyei7bh8z8X451X6d2cVxauGj3Xc5p3gVi', (SELECT id_perfil FROM Perfil WHERE tipo_perfil = 'Líder de Projeto'));
INSERT INTO Usuario (nome_usuario, email_usuario, senha_usuario, id_perfil) VALUES ('Beatriz Alves', 'beatriz.alves@pi2.com', '$2b$10$kKmEB.wR8Io1wU4UI9G8le5oa016wlS1W9kYUzd6E0/qp5ZhEE88K', (SELECT id_perfil FROM Perfil WHERE tipo_perfil = 'Líder de Projeto'));
INSERT INTO Usuario (nome_usuario, email_usuario, senha_usuario, id_perfil) VALUES ('Diego Martins', 'diego.martins@pi2.com', '$2b$10$ItqjWlv6g7ij7BVIwfVv7.BbITG4MABjdOaOlFG/JPE/qS2tkUuvq', (SELECT id_perfil FROM Perfil WHERE tipo_perfil = 'Membro da Equipe'));
INSERT INTO Usuario (nome_usuario, email_usuario, senha_usuario, id_perfil) VALUES ('Fernanda Rocha', 'fernanda.rocha@pi2.com', '$2b$10$Hk6V36doDoQ9ngxhJ8bZuuQVRWk0kgf.pZwpdjTqXIs1Jsjx3tzzm', (SELECT id_perfil FROM Perfil WHERE tipo_perfil = 'Membro da Equipe'));
INSERT INTO Usuario (nome_usuario, email_usuario, senha_usuario, id_perfil) VALUES ('Gustavo Pereira', 'gustavo.pereira@pi2.com', '$2b$10$89gAUbDWV2trzu604CQSiusmOkYCb0BcrumEljHs3FzI659KjptIm', (SELECT id_perfil FROM Perfil WHERE tipo_perfil = 'Membro da Equipe'));
INSERT INTO Usuario (nome_usuario, email_usuario, senha_usuario, id_perfil) VALUES ('Helena Costa', 'helena.costa@pi2.com', '$2b$10$JsFkGn3X78BlrWhbNczJzuwIw/RJrhhN7cawKUjHSo/zf4j0aYE8O', (SELECT id_perfil FROM Perfil WHERE tipo_perfil = 'Membro da Equipe'));


-- Projeto (5)

INSERT INTO Projeto (nome_projeto) VALUES ('Portal do Cliente');
INSERT INTO Projeto (nome_projeto) VALUES ('App de Entregas');
INSERT INTO Projeto (nome_projeto) VALUES ('Migração de Banco');
INSERT INTO Projeto (nome_projeto) VALUES ('Site Institucional');
INSERT INTO Projeto (nome_projeto) VALUES ('Intranet Corporativa');


-- Participa (15)

-- Carlos Lima em Portal do Cliente
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'));
-- Diego Martins em Portal do Cliente
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'));
-- Fernanda Rocha em Portal do Cliente
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'));
-- Gustavo Pereira em Portal do Cliente
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'));
-- Beatriz Alves em App de Entregas
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'App de Entregas'));
-- Diego Martins em App de Entregas
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'App de Entregas'));
-- Gustavo Pereira em App de Entregas
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'App de Entregas'));
-- Carlos Lima em Migração de Banco
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Migração de Banco'));
-- Fernanda Rocha em Migração de Banco
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Migração de Banco'));
-- Gustavo Pereira em Migração de Banco
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Migração de Banco'));
-- Beatriz Alves em Site Institucional
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Site Institucional'));
-- Fernanda Rocha em Site Institucional
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Site Institucional'));
-- Gustavo Pereira em Site Institucional
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Site Institucional'));
-- Carlos Lima em Intranet Corporativa
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Intranet Corporativa'));
-- Helena Costa em Intranet Corporativa
INSERT INTO Participa (id_usuario, id_projeto) VALUES ((SELECT id_usuario FROM Usuario WHERE email_usuario = 'helena.costa@pi2.com'), (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Intranet Corporativa'));


-- Demanda (20)

INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Implementar autenticação de dois fatores', 'Adicionar segundo fator por e-mail no login do portal para reforçar a segurança.', 'Tarefa', 'Crítica', 'Aberta', DATE '2026-12-06', TIMESTAMP '2026-11-29 09:30:00', TIMESTAMP '2026-11-29 09:30:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Erro 500 ao finalizar pedido', 'O servidor retorna erro 500 em alguns pedidos pagos com cartão de crédito.', 'Defeito', 'Crítica', 'Aberta', DATE '2026-12-04', TIMESTAMP '2026-12-01 16:45:00', TIMESTAMP '2026-12-01 16:45:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'App de Entregas'), NULL);
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Falha no backup noturno', 'O job de backup termina com erro de espaço em disco todas as madrugadas.', 'Defeito', 'Crítica', 'Em andamento', DATE '2026-12-07', TIMESTAMP '2026-11-22 08:15:00', TIMESTAMP '2026-11-30 14:20:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Migração de Banco'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Revisar permissões de acesso', 'Auditar quem tem acesso de escrita às tabelas de produção.', 'Tarefa', 'Crítica', 'Em revisão', DATE '2026-12-08', TIMESTAMP '2026-11-16 10:00:00', TIMESTAMP '2026-12-01 11:05:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Migração de Banco'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Otimizar consulta de relatórios', 'A consulta mensal de vendas demora mais de 30 segundos; criar índices adequados.', 'Melhoria', 'Alta', 'Aberta', DATE '2027-01-03', TIMESTAMP '2026-11-27 13:00:00', TIMESTAMP '2026-11-27 13:00:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Migração de Banco'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Documentar endpoints da API', 'Descrever rotas, parâmetros e exemplos de resposta em JSON.', 'Documentação', 'Média', 'Aberta', NULL, TIMESTAMP '2026-11-25 09:00:00', TIMESTAMP '2026-11-25 09:00:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Corrigir acentuação nos e-mails automáticos', 'Caracteres especiais aparecem quebrados nas mensagens enviadas ao cliente.', 'Defeito', 'Baixa', 'Aberta', DATE '2027-01-18', TIMESTAMP '2026-11-30 15:30:00', TIMESTAMP '2026-11-30 15:30:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Exportar relatório em PDF', 'Permitir ao usuário baixar o relatório de pedidos em formato PDF.', 'Melhoria', 'Alta', 'Aberta', DATE '2026-11-30', TIMESTAMP '2026-11-26 11:40:00', TIMESTAMP '2026-11-26 11:40:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Migração de Banco'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Documentar restauração do banco', 'Escrever o passo a passo de restauração a partir do backup.', 'Documentação', 'Alta', 'Aberta', DATE '2026-12-23', TIMESTAMP '2026-11-28 10:10:00', TIMESTAMP '2026-11-28 10:10:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Migração de Banco'), NULL);
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Criar testes automatizados do login', 'Cobrir cenários de sucesso, senha incorreta e campos vazios.', 'Tarefa', 'Média', 'Aberta', NULL, TIMESTAMP '2026-11-23 14:00:00', TIMESTAMP '2026-11-23 14:00:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Tela de rastreamento de entrega', 'Exibir no mapa a posição atual do entregador em tempo real.', 'Tarefa', 'Alta', 'Em andamento', DATE '2026-12-17', TIMESTAMP '2026-11-15 09:20:00', TIMESTAMP '2026-12-01 17:10:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'App de Entregas'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Corrigir cálculo de frete', 'O valor do frete está sendo calculado com a distância errada em pedidos de longa distância.', 'Defeito', 'Alta', 'Em andamento', DATE '2026-11-27', TIMESTAMP '2026-11-12 08:00:00', TIMESTAMP '2026-11-29 10:30:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'App de Entregas'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Atualizar política de privacidade', 'Adequar o texto à LGPD e publicar a nova versão no site.', 'Documentação', 'Média', 'Em andamento', DATE '2026-12-01', TIMESTAMP '2026-11-19 10:00:00', TIMESTAMP '2026-11-26 16:00:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Site Institucional'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Botão de login sem foco por teclado', 'Ao navegar com Tab, o botão Entrar não recebe o foco visual.', 'Defeito', 'Baixa', 'Em revisão', DATE '2026-12-02', TIMESTAMP '2026-11-18 09:45:00', TIMESTAMP '2026-12-02 08:50:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Melhorar contraste das cores do dashboard', 'Ajustar as cores das barras para atender ao contraste mínimo de acessibilidade.', 'Melhoria', 'Média', 'Em revisão', DATE '2026-12-12', TIMESTAMP '2026-11-07 13:30:00', TIMESTAMP '2026-11-28 09:15:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Criar manual do usuário', 'Manual em PDF com as principais funcionalidades do portal.', 'Documentação', 'Baixa', 'Concluída', DATE '2026-11-17', TIMESTAMP '2026-10-12 09:00:00', TIMESTAMP '2026-11-16 15:00:00', TIMESTAMP '2026-11-16 15:00:00', (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Portal do Cliente'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Integrar gateway de pagamento', 'Integrar o gateway para pagamentos com cartão e Pix no aplicativo.', 'Tarefa', 'Alta', 'Concluída', DATE '2026-11-22', TIMESTAMP '2026-10-17 10:30:00', TIMESTAMP '2026-11-21 18:00:00', TIMESTAMP '2026-11-21 18:00:00', (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'App de Entregas'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Migrar tabelas de usuários', 'Mover as tabelas de usuários e perfis para o novo banco relacional.', 'Tarefa', 'Alta', 'Concluída', DATE '2026-11-27', TIMESTAMP '2026-10-19 08:30:00', TIMESTAMP '2026-11-29 12:00:00', TIMESTAMP '2026-11-29 12:00:00', (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Migração de Banco'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Remover módulo de notificações antigo', 'Módulo substituído pelo novo serviço de mensagens.', 'Tarefa', 'Baixa', 'Cancelada', NULL, TIMESTAMP '2026-10-28 11:00:00', TIMESTAMP '2026-11-05 09:00:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'App de Entregas'), NULL);
INSERT INTO Demanda (titulo_demanda, descricao_demanda, tipo_demanda, prioridade_demanda, status_demanda, prazo_demanda, data_criacao_demanda, data_ultima_atualizacao, data_conclusao_demanda, id_projeto, id_responsavel)
VALUES ('Redesenhar página inicial', 'Nova identidade visual cancelada por decisão da diretoria.', 'Melhoria', 'Média', 'Cancelada', DATE '2026-12-02', TIMESTAMP '2026-11-02 14:00:00', TIMESTAMP '2026-11-18 10:00:00', NULL, (SELECT id_projeto FROM Projeto WHERE nome_projeto = 'Site Institucional'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'));


-- Comentario (10)

INSERT INTO Comentario (texto_comentario, data_hora_comentario, id_usuario, id_demanda) VALUES ('Prioridade máxima: está afetando vendas.', TIMESTAMP '2026-12-01 17:00:00', (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'), (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Erro 500 ao finalizar pedido'));
INSERT INTO Comentario (texto_comentario, data_hora_comentario, id_usuario, id_demanda) VALUES ('Precisamos de um responsável ainda hoje.', TIMESTAMP '2026-12-02 08:30:00', (SELECT id_usuario FROM Usuario WHERE email_usuario = 'ana.souza@pi2.com'), (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Erro 500 ao finalizar pedido'));
INSERT INTO Comentario (texto_comentario, data_hora_comentario, id_usuario, id_demanda) VALUES ('Identifiquei que os logs antigos estão ocupando o disco.', TIMESTAMP '2026-11-30 14:25:00', (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'), (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Falha no backup noturno'));
INSERT INTO Comentario (texto_comentario, data_hora_comentario, id_usuario, id_demanda) VALUES ('Pode limpar os logs com mais de 30 dias.', TIMESTAMP '2026-11-30 15:10:00', (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'), (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Falha no backup noturno'));
INSERT INTO Comentario (texto_comentario, data_hora_comentario, id_usuario, id_demanda) VALUES ('Limpeza feita, vou monitorar o backup desta noite.', TIMESTAMP '2026-12-01 09:00:00', (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'), (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Falha no backup noturno'));
INSERT INTO Comentario (texto_comentario, data_hora_comentario, id_usuario, id_demanda) VALUES ('Fórmula corrigida, falta validar com casos de longa distância.', TIMESTAMP '2026-11-29 10:35:00', (SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'), (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Corrigir cálculo de frete'));
INSERT INTO Comentario (texto_comentario, data_hora_comentario, id_usuario, id_demanda) VALUES ('O prazo já venceu, consegue entregar até sexta?', TIMESTAMP '2026-12-02 16:20:00', (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'), (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Corrigir cálculo de frete'));
INSERT INTO Comentario (texto_comentario, data_hora_comentario, id_usuario, id_demanda) VALUES ('Correção enviada para revisão.', TIMESTAMP '2026-12-02 08:55:00', (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'), (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Botão de login sem foco por teclado'));
INSERT INTO Comentario (texto_comentario, data_hora_comentario, id_usuario, id_demanda) VALUES ('Integração concluída e testada em homologação.', TIMESTAMP '2026-11-21 17:50:00', (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'), (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Integrar gateway de pagamento'));
INSERT INTO Comentario (texto_comentario, data_hora_comentario, id_usuario, id_demanda) VALUES ('Cancelada conforme decisão da diretoria.', TIMESTAMP '2026-11-18 10:00:00', (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'), (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Redesenhar página inicial'));


-- Historico (35)

INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com')), TIMESTAMP '2026-11-22 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Falha no backup noturno'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-11-30 14:20:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Falha no backup noturno'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com')), TIMESTAMP '2026-11-16 10:05:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Revisar permissões de acesso'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-11-19 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Revisar permissões de acesso'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Em andamento', 'Em revisão', TIMESTAMP '2026-12-01 11:05:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Revisar permissões de acesso'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com')), TIMESTAMP '2026-11-15 10:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Tela de rastreamento de entrega'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-11-18 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Tela de rastreamento de entrega'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('prazo', '2026-12-07', '2026-12-17', TIMESTAMP '2026-12-01 17:10:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Tela de rastreamento de entrega'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com')), TIMESTAMP '2026-11-12 08:30:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Corrigir cálculo de frete'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-11-13 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Corrigir cálculo de frete'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('prioridade', 'Média', 'Alta', TIMESTAMP '2026-11-29 10:30:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Corrigir cálculo de frete'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com')), TIMESTAMP '2026-11-19 10:30:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Atualizar política de privacidade'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-11-26 16:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Atualizar política de privacidade'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com')), TIMESTAMP '2026-11-18 10:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Botão de login sem foco por teclado'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-11-23 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Botão de login sem foco por teclado'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Em andamento', 'Em revisão', TIMESTAMP '2026-12-02 08:50:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Botão de login sem foco por teclado'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com')), TIMESTAMP '2026-11-07 14:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Melhorar contraste das cores do dashboard'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-11-11 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Melhorar contraste das cores do dashboard'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Em andamento', 'Em revisão', TIMESTAMP '2026-11-28 09:15:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Melhorar contraste das cores do dashboard'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com')), TIMESTAMP '2026-10-12 09:30:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Criar manual do usuário'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-10-19 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Criar manual do usuário'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Em andamento', 'Em revisão', TIMESTAMP '2026-11-12 17:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Criar manual do usuário'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'diego.martins@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Em revisão', 'Concluída', TIMESTAMP '2026-11-16 15:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Criar manual do usuário'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com')), TIMESTAMP '2026-10-17 11:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Integrar gateway de pagamento'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-10-20 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Integrar gateway de pagamento'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Em andamento', 'Em revisão', TIMESTAMP '2026-11-20 16:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Integrar gateway de pagamento'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Em revisão', 'Concluída', TIMESTAMP '2026-11-21 18:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Integrar gateway de pagamento'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com')), TIMESTAMP '2026-10-19 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Migrar tabelas de usuários'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-10-21 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Migrar tabelas de usuários'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Em andamento', 'Em revisão', TIMESTAMP '2026-11-28 15:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Migrar tabelas de usuários'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'fernanda.rocha@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Em revisão', 'Concluída', TIMESTAMP '2026-11-29 12:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Migrar tabelas de usuários'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'carlos.lima@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Cancelada', TIMESTAMP '2026-11-05 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Remover módulo de notificações antigo'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('responsavel', NULL, TO_CHAR((SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com')), TIMESTAMP '2026-11-02 14:30:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Redesenhar página inicial'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Aberta', 'Em andamento', TIMESTAMP '2026-11-07 09:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Redesenhar página inicial'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'gustavo.pereira@pi2.com'));
INSERT INTO Historico (campo_alterado, valor_anterior, valor_novo, data_hora_alteracao, id_demanda, id_usuario) VALUES ('status', 'Em andamento', 'Cancelada', TIMESTAMP '2026-11-18 10:00:00', (SELECT id_demanda FROM Demanda WHERE titulo_demanda = 'Redesenhar página inicial'), (SELECT id_usuario FROM Usuario WHERE email_usuario = 'beatriz.alves@pi2.com'));

COMMIT;
