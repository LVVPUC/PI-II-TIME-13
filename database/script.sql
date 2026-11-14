-- AUTOR: Todos do Projeto (Trabalho Banco de Dados)

-- Tabelas

CREATE TABLE Perfil (
    id_perfil    NUMBER GENERATED ALWAYS AS IDENTITY,
    tipo_perfil  VARCHAR2(30) NOT NULL,
    CONSTRAINT pk_perfil PRIMARY KEY (id_perfil),
    CONSTRAINT uq_perfil_tipo UNIQUE (tipo_perfil)
);

CREATE TABLE Usuario (
    id_usuario     NUMBER GENERATED ALWAYS AS IDENTITY,
    nome_usuario   VARCHAR2(100) NOT NULL,
    email_usuario  VARCHAR2(150) NOT NULL,
    senha_usuario  VARCHAR2(255) NOT NULL,  -- hash da senha (ex.: bcrypt)
    id_perfil      NUMBER NOT NULL,
    CONSTRAINT pk_usuario PRIMARY KEY (id_usuario),
    CONSTRAINT uq_usuario_email UNIQUE (email_usuario)
);

CREATE TABLE Projeto (
    id_projeto    NUMBER GENERATED ALWAYS AS IDENTITY,
    nome_projeto  VARCHAR2(100) NOT NULL,
    CONSTRAINT pk_projeto PRIMARY KEY (id_projeto),
    CONSTRAINT uq_projeto_nome UNIQUE (nome_projeto)
);

CREATE TABLE Participa (
    id_usuario  NUMBER NOT NULL,
    id_projeto  NUMBER NOT NULL,
    CONSTRAINT pk_participa PRIMARY KEY (id_usuario, id_projeto)
);

CREATE TABLE Demanda (
    id_demanda               NUMBER GENERATED ALWAYS AS IDENTITY,
    titulo_demanda           VARCHAR2(150)  NOT NULL,
    descricao_demanda        VARCHAR2(4000) NOT NULL,
    tipo_demanda             VARCHAR2(20)   NOT NULL,
    prioridade_demanda       VARCHAR2(10)   NOT NULL,
    status_demanda           VARCHAR2(20)   DEFAULT 'Aberta' NOT NULL,
    prazo_demanda            DATE,                                  -- pode ser definido depois
    data_criacao_demanda     TIMESTAMP DEFAULT (SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo') NOT NULL,
    data_ultima_atualizacao  TIMESTAMP DEFAULT (SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo') NOT NULL, -- atualizada pela trigger abaixo
    data_conclusao_demanda   TIMESTAMP,                             -- preenchida pelo servidor ao concluir
    id_projeto               NUMBER NOT NULL,
    id_responsavel           NUMBER,                                -- NULL = sem responsável
    CONSTRAINT pk_demanda PRIMARY KEY (id_demanda),
    CONSTRAINT ck_demanda_tipo CHECK (tipo_demanda IN ('Tarefa', 'Defeito', 'Melhoria', 'Documentação')),
    CONSTRAINT ck_demanda_prioridade CHECK (prioridade_demanda IN ('Baixa', 'Média', 'Alta', 'Crítica')),
    CONSTRAINT ck_demanda_status CHECK (status_demanda IN ('Aberta', 'Em andamento', 'Em revisão', 'Concluída', 'Cancelada'))
);

CREATE TABLE Comentario (
    id_comentario         NUMBER GENERATED ALWAYS AS IDENTITY,
    texto_comentario      VARCHAR2(4000) NOT NULL,
    data_hora_comentario  TIMESTAMP DEFAULT (SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo') NOT NULL,
    id_usuario            NUMBER NOT NULL,
    id_demanda            NUMBER NOT NULL,
    CONSTRAINT pk_comentario PRIMARY KEY (id_comentario)
);

CREATE TABLE Historico (
    id_historico         NUMBER GENERATED ALWAYS AS IDENTITY,
    campo_alterado       VARCHAR2(20) NOT NULL,
    valor_anterior       VARCHAR2(255),
    valor_novo           VARCHAR2(255),
    data_hora_alteracao  TIMESTAMP DEFAULT (SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo') NOT NULL,
    id_demanda           NUMBER NOT NULL,
    id_usuario           NUMBER NOT NULL,
    CONSTRAINT pk_historico PRIMARY KEY (id_historico),
    CONSTRAINT ck_historico_campo CHECK (campo_alterado IN ('status', 'responsavel', 'prioridade', 'prazo', 'tipo'))
);

-- Chaves estrangeiras
-- (sem ON DELETE: o Oracle bloqueia a exclusão de registros referenciados)

ALTER TABLE Usuario    ADD CONSTRAINT fk_usuario_perfil      FOREIGN KEY (id_perfil)      REFERENCES Perfil (id_perfil);
ALTER TABLE Participa  ADD CONSTRAINT fk_participa_usuario   FOREIGN KEY (id_usuario)     REFERENCES Usuario (id_usuario);
ALTER TABLE Participa  ADD CONSTRAINT fk_participa_projeto   FOREIGN KEY (id_projeto)     REFERENCES Projeto (id_projeto);
ALTER TABLE Demanda    ADD CONSTRAINT fk_demanda_projeto     FOREIGN KEY (id_projeto)     REFERENCES Projeto (id_projeto);
ALTER TABLE Demanda    ADD CONSTRAINT fk_demanda_responsavel FOREIGN KEY (id_responsavel) REFERENCES Usuario (id_usuario);
ALTER TABLE Comentario ADD CONSTRAINT fk_comentario_usuario  FOREIGN KEY (id_usuario)     REFERENCES Usuario (id_usuario);
ALTER TABLE Comentario ADD CONSTRAINT fk_comentario_demanda  FOREIGN KEY (id_demanda)     REFERENCES Demanda (id_demanda);
ALTER TABLE Historico  ADD CONSTRAINT fk_historico_demanda   FOREIGN KEY (id_demanda)     REFERENCES Demanda (id_demanda);
ALTER TABLE Historico  ADD CONSTRAINT fk_historico_usuario   FOREIGN KEY (id_usuario)     REFERENCES Usuario (id_usuario);

-- Trigger: atualiza data_ultima_atualizacao a cada UPDATE na demanda
-- (substitui o ON UPDATE CURRENT_TIMESTAMP do MySQL)

CREATE OR REPLACE TRIGGER trg_demanda_atualizacao
BEFORE UPDATE ON Demanda
FOR EACH ROW
BEGIN
    :NEW.data_ultima_atualizacao := SYSTIMESTAMP AT TIME ZONE 'America/Sao_Paulo';
END;
/

-- Dados iniciais

INSERT INTO Perfil (tipo_perfil) VALUES ('Administrador');
INSERT INTO Perfil (tipo_perfil) VALUES ('Líder de Projeto');
INSERT INTO Perfil (tipo_perfil) VALUES ('Membro da Equipe');

COMMIT;