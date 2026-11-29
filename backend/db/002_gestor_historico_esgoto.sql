-- =====================================================================
-- Gestor, histórico da ordem de serviço e tipo "Esgoto a céu aberto".
-- Rodar UMA vez, depois de db/001_ajustes_backend.sql:
--   mysql -u root -p hackathon_fatec < db/002_gestor_historico_esgoto.sql
-- Só acrescenta: nenhuma coluna ou linha da equipe é alterada ou apagada.
-- =====================================================================

-- O script tem acentos: força o cliente a enviar em UTF-8.
SET NAMES utf8mb4;

USE `hackathon_fatec`;

-- ---------------------------------------------------------------------
-- 1) usuarios.papel: todo cadastro nasce CIDADAO; GESTOR conduz as ordens
--    de serviço e promove/rebaixa outros usuários.
-- ---------------------------------------------------------------------
ALTER TABLE `usuarios`
  ADD COLUMN `papel` ENUM('CIDADAO','GESTOR') NOT NULL DEFAULT 'CIDADAO' AFTER `senha_hash`;

-- Primeiro gestor (credencial de demonstração, troque fora do hackathon):
--   CPF 529.982.247-25 · senha gestor@2026
INSERT INTO `usuarios` (`cpf`, `senha_hash`, `papel`, `nome`, `cep`, `sexo`, `numero_casa`, `complemento`)
VALUES ('52998224725', '$2b$10$UyqR67m6zBDNutOOtYHtauQxjU6VnhWOUWvvq/N5MlRqGlIQIVJaC', 'GESTOR',
        'Gestor Prefeitura', '06700000', NULL, '1', NULL);

-- ---------------------------------------------------------------------
-- 2) ordem_servico_historico: cada mudança de status da OS, com quem fez.
--    status_anterior NULL = abertura da OS.
-- ---------------------------------------------------------------------
CREATE TABLE `ordem_servico_historico` (
  `id_historico`     INT NOT NULL AUTO_INCREMENT,
  `id_ordem_servico` INT NOT NULL,
  `status_anterior`  VARCHAR(15) NULL,
  `status_novo`      VARCHAR(15) NOT NULL,
  `id_usuario`       INT NULL,
  `observacao`       VARCHAR(500) NULL,
  `data_hora`        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_historico`),
  KEY `fk_hist_ordem` (`id_ordem_servico`),
  KEY `fk_hist_usuario` (`id_usuario`),
  CONSTRAINT `fk_hist_ordem` FOREIGN KEY (`id_ordem_servico`) REFERENCES `ordem_servico` (`id_ordem_servico`),
  CONSTRAINT `fk_hist_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Ordens já existentes ganham o registro do status atual (autor desconhecido).
INSERT INTO `ordem_servico_historico` (`id_ordem_servico`, `status_anterior`, `status_novo`, `id_usuario`, `observacao`, `data_hora`)
SELECT `id_ordem_servico`, NULL, `status_ordem`, NULL, 'Registro importado do banco da equipe', `data_hora_criacao`
  FROM `ordem_servico`;

-- ---------------------------------------------------------------------
-- 3) Tipo "Esgoto a céu aberto" (departamento 4, Saneamento) e palavras.
-- ---------------------------------------------------------------------
INSERT INTO `tipos_ocorrencias` (`id_departamento`, `descricao_tipo`) VALUES (4, 'Esgoto a céu aberto');
SET @id_esgoto = LAST_INSERT_ID();

INSERT INTO `palavras_chave` (`palavra`, `id_tipo_ocorr`) VALUES
  ('open sewer', @id_esgoto), ('sewage', @id_esgoto), ('raw sewage', @id_esgoto),
  ('dirty water', @id_esgoto), ('wastewater', @id_esgoto);
