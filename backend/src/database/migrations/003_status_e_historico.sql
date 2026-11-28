-- Fluxo de status das ocorrências (inspirado no Urbaniza) e papel de gestor.
-- Rodar depois de 001_init.sql e 002_seed_palavra_chave.sql (specs/plano-implementacao-backend.md).

ALTER TABLE usuario
  ADD COLUMN papel ENUM('CIDADAO','GESTOR') NOT NULL DEFAULT 'CIDADAO' AFTER complemento;

ALTER TABLE problema
  MODIFY status ENUM('PENDENTE','APROVADO','EM_ANALISE','EM_ANDAMENTO','RESOLVIDO','REJEITADO')
    NOT NULL DEFAULT 'APROVADO';

CREATE TABLE problema_status_historico (
  id               CHAR(36)     NOT NULL,
  problema_id      CHAR(36)     NOT NULL,
  status_anterior  ENUM('PENDENTE','APROVADO','EM_ANALISE','EM_ANDAMENTO','RESOLVIDO','REJEITADO') NULL,
  status_novo      ENUM('PENDENTE','APROVADO','EM_ANALISE','EM_ANDAMENTO','RESOLVIDO','REJEITADO') NOT NULL,
  observacao       VARCHAR(500) NULL,
  alterado_por     CHAR(36)     NOT NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_historico_problema (problema_id, created_at),
  CONSTRAINT fk_historico_problema FOREIGN KEY (problema_id) REFERENCES problema (id) ON DELETE CASCADE,
  CONSTRAINT fk_historico_usuario  FOREIGN KEY (alterado_por) REFERENCES usuario (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Ocorrências criadas antes desta migration ganham o registro inicial.
INSERT INTO problema_status_historico
  (id, problema_id, status_anterior, status_novo, alterado_por, created_at)
SELECT UUID(), p.id, NULL, p.status, p.usuario_id, p.created_at
  FROM problema p;
