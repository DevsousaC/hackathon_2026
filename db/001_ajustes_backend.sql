-- =====================================================================
-- Ajustes no banco `hackathon_fatec` exigidos pelo backend.
-- Rodar UMA vez, depois de importar specs/hackathon_fatec.sql:
--   mysql -u root -p hackathon_fatec < db/001_ajustes_backend.sql
--
-- Coordenadas: o MySQL 8 já tem tipos espaciais nativos (não precisa
-- instalar extensão). Usamos POINT com SRID 4326 (WGS 84, o mesmo do GPS).
-- ATENÇÃO à ordem dos eixos: no SRID 4326 o MySQL usa latitude-longitude
-- por padrão. Para não errar, sempre escreva/leia assim:
--   escrever: ST_GeomFromText('POINT(<lon> <lat>)', 4326, 'axis-order=long-lat')
--   ler:      ST_Latitude(coordenadas), ST_Longitude(coordenadas)
-- =====================================================================

USE `hackathon_fatec`;

-- ---------------------------------------------------------------------
-- 1) usuarios: senha para o login (CPF + senha).
--    Nullable porque os usuários do seed não têm senha (não conseguem
--    logar até definirem uma).
-- ---------------------------------------------------------------------
ALTER TABLE `usuarios`
  ADD COLUMN `senha_hash` VARCHAR(255) NULL AFTER `cpf`;

-- ---------------------------------------------------------------------
-- 2) ocorrencias: coordenadas geográficas + índice espacial.
--    A coluna nasce NULL, os registros existentes recebem coordenadas em
--    Cotia/SP e só então vira NOT NULL (o SPATIAL INDEX exige NOT NULL e
--    SRID fixo).
-- ---------------------------------------------------------------------
ALTER TABLE `ocorrencias`
  ADD COLUMN `coordenadas` POINT SRID 4326 NULL AFTER `cep`;

UPDATE `ocorrencias` o
JOIN (
  SELECT 1 AS id, -46.919600 AS lon, -23.603600 AS lat UNION ALL
  SELECT 2,  -46.921800, -23.605100 UNION ALL
  SELECT 3,  -46.917300, -23.601900 UNION ALL
  SELECT 4,  -46.923400, -23.607800 UNION ALL
  SELECT 5,  -46.915900, -23.609200 UNION ALL
  SELECT 6,  -46.925100, -23.600700 UNION ALL
  SELECT 7,  -46.913600, -23.604400 UNION ALL
  SELECT 8,  -46.927700, -23.611300 UNION ALL
  SELECT 9,  -46.911200, -23.598500 UNION ALL
  SELECT 10, -46.920900, -23.612600
) c ON c.id = o.id_ocorrencia
SET o.coordenadas = ST_GeomFromText(CONCAT('POINT(', c.lon, ' ', c.lat, ')'), 4326, 'axis-order=long-lat');

ALTER TABLE `ocorrencias`
  MODIFY COLUMN `coordenadas` POINT SRID 4326 NOT NULL,
  ADD SPATIAL INDEX `sp_ocorr_coordenadas` (`coordenadas`);

-- ---------------------------------------------------------------------
-- 3) imagens: legenda devolvida pela VLM.
--    `url` passa a guardar a CHAVE do objeto no MinIO
--    (ex.: problems/<uuid>.jpg); a API gera uma URL assinada na resposta.
--    Valores que já começam com http(s) (seed) são devolvidos como estão.
-- ---------------------------------------------------------------------
ALTER TABLE `imagens`
  ADD COLUMN `descricao_vlm` VARCHAR(500) NULL AFTER `status_imagem`;

-- ---------------------------------------------------------------------
-- 4) palavras_chave: lista de palavras que, se aparecerem na legenda da
--    VLM, validam a imagem. Cada palavra aponta para um tipo de ocorrência
--    (o tipo com mais palavras casadas é devolvido como sugestão).
--    O Moondream legenda em inglês, por isso as palavras estão em inglês.
--    Prefira expressões ("fallen branch") a palavras soltas ("tree").
-- ---------------------------------------------------------------------
CREATE TABLE `palavras_chave` (
  `id_palavra`    INT NOT NULL AUTO_INCREMENT,
  `palavra`       VARCHAR(60) NOT NULL,
  `id_tipo_ocorr` INT NOT NULL,
  PRIMARY KEY (`id_palavra`),
  UNIQUE KEY `uq_palavra_tipo` (`palavra`, `id_tipo_ocorr`),
  KEY `fk_palavra_tipo` (`id_tipo_ocorr`),
  CONSTRAINT `fk_palavra_tipo` FOREIGN KEY (`id_tipo_ocorr`) REFERENCES `tipos_ocorrencias` (`id_tipo_ocorr`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- IDs dos tipos conforme o seed de tipos_ocorrencias.
INSERT INTO `palavras_chave` (`palavra`, `id_tipo_ocorr`) VALUES
  -- 1 Poste apagado
  ('street light', 1), ('streetlight', 1), ('lamp post', 1), ('light pole', 1),
  -- 2 Buraco na via
  ('pothole', 2), ('hole in the road', 2), ('cracked road', 2), ('damaged road', 2), ('broken asphalt', 2),
  -- 3 Lixo acumulado
  ('garbage', 3), ('trash bags', 3), ('garbage bags', 3), ('pile of trash', 3), ('litter', 3),
  -- 4 Vazamento de água
  ('water leak', 4), ('leaking water', 4), ('burst pipe', 4), ('flooded sidewalk', 4),
  -- 5 Semáforo com defeito
  ('traffic light', 5), ('traffic signal', 5),
  -- 6 Galho caído
  ('fallen branch', 6), ('broken branch', 6), ('tree branch', 6),
  -- 7 Bueiro entupido
  ('storm drain', 7), ('clogged drain', 7), ('sewer', 7), ('manhole', 7),
  -- 8 Árvore em risco
  ('leaning tree', 8), ('fallen tree', 8), ('uprooted tree', 8), ('dead tree', 8),
  -- 9 Calçada danificada
  ('damaged sidewalk', 9), ('broken sidewalk', 9), ('cracked sidewalk', 9), ('broken pavement', 9),
  -- 10 Entulho em via pública
  ('debris', 10), ('rubble', 10), ('construction waste', 10), ('construction debris', 10);
