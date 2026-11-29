-- =====================================================================
-- Dados de demonstração para o mapa (opcional, só para o hackathon).
-- Rodar depois de db/002. Cria 5 cidadãos e 14 ocorrências em Cotia/SP:
--   A) 6 buracos na mesma rua relatados por 5 pessoas  → prioridade 5
--   B) 4 relatos de lixo da MESMA pessoa               → prioridade 1
--   C) uma esquina com 4 problemas de tipos diferentes → cluster misto
-- Senha de todos os cidadãos de demonstração: cidadao@2026
-- =====================================================================

-- O script tem acentos: força o cliente a enviar em UTF-8.
SET NAMES utf8mb4;

USE `hackathon_fatec`;

INSERT INTO `usuarios` (`id_usuario`,`cpf`,`senha_hash`,`papel`,`nome`,`cep`,`sexo`,`numero_casa`,`complemento`) VALUES
  (101,'11144477735','$2b$10$q3JTIh4MuqYNLTTo8Ed9Fum3BTObSOu9Bp6tNyFv9WncZAcwRKeGq','CIDADAO','Joana Prado','06700000','F','10',NULL),
  (102,'12345678909','$2b$10$q3JTIh4MuqYNLTTo8Ed9Fum3BTObSOu9Bp6tNyFv9WncZAcwRKeGq','CIDADAO','Marcos Teles','06700010','M','10',NULL),
  (103,'98765432100','$2b$10$q3JTIh4MuqYNLTTo8Ed9Fum3BTObSOu9Bp6tNyFv9WncZAcwRKeGq','CIDADAO','Lúcia Ramos','06700020','F','10',NULL),
  (104,'24681357928','$2b$10$q3JTIh4MuqYNLTTo8Ed9Fum3BTObSOu9Bp6tNyFv9WncZAcwRKeGq','CIDADAO','Rafael Nunes','06700030','M','10',NULL),
  (105,'13579246828','$2b$10$q3JTIh4MuqYNLTTo8Ed9Fum3BTObSOu9Bp6tNyFv9WncZAcwRKeGq','CIDADAO','Sônia Brito','06700040','F','10',NULL);

INSERT INTO `imagens` (`id_imagem`,`url`,`status_imagem`,`descricao_vlm`) VALUES
  (101,'https://exemplo.com/img/demo-101.jpg','aprovada','a large pothole in the road'),
  (102,'https://exemplo.com/img/demo-102.jpg','aprovada','a pothole on a damaged road'),
  (103,'https://exemplo.com/img/demo-103.jpg','aprovada','potholes in the asphalt'),
  (104,'https://exemplo.com/img/demo-104.jpg','aprovada','a hole in the road with water'),
  (105,'https://exemplo.com/img/demo-105.jpg','aprovada','a pothole in the street'),
  (106,'https://exemplo.com/img/demo-106.jpg','aprovada','a pothole on the road'),
  (107,'https://exemplo.com/img/demo-107.jpg','aprovada','garbage bags on the sidewalk'),
  (108,'https://exemplo.com/img/demo-108.jpg','aprovada','a pile of trash'),
  (109,'https://exemplo.com/img/demo-109.jpg','aprovada','garbage on the street'),
  (110,'https://exemplo.com/img/demo-110.jpg','aprovada','trash bags next to a wall'),
  (111,'https://exemplo.com/img/demo-111.jpg','aprovada','a street light at night'),
  (112,'https://exemplo.com/img/demo-112.jpg','aprovada','a traffic light that is off'),
  (113,'https://exemplo.com/img/demo-113.jpg','aprovada','a broken sidewalk'),
  (114,'https://exemplo.com/img/demo-114.jpg','aprovada','construction debris on the street');

INSERT INTO `ocorrencias` (`id_ocorrencia`,`id_usuario`,`id_tipo_ocorr`,`cep`,`coordenadas`,`id_imagem`,`descricao`,`data_hora_criacao`) VALUES
  (101,101,2,'06700010',ST_GeomFromText('POINT(-46.918 -23.605)',4326,'axis-order=long-lat'),101,'Buraco enorme perto do ponto de ônibus','2026-11-10 08:00:00'),
  (102,102,2,'06700010',ST_GeomFromText('POINT(-46.9179 -23.6052)',4326,'axis-order=long-lat'),102,'Buraco na faixa da direita','2026-11-10 09:00:00'),
  (103,103,2,'06700010',ST_GeomFromText('POINT(-46.9182 -23.6048)',4326,'axis-order=long-lat'),103,'Carro caiu no buraco','2026-11-10 10:00:00'),
  (104,104,2,'06700010',ST_GeomFromText('POINT(-46.9177 -23.6051)',4326,'axis-order=long-lat'),104,NULL,'2026-11-11 11:00:00'),
  (105,105,2,'06700010',ST_GeomFromText('POINT(-46.9181 -23.6053)',4326,'axis-order=long-lat'),105,'Buraco aumentando','2026-11-11 12:00:00'),
  (106,101,2,'06700010',ST_GeomFromText('POINT(-46.91785 -23.60495)',4326,'axis-order=long-lat'),106,'De novo o mesmo buraco','2026-11-11 13:00:00'),
  (107,102,3,'06700030',ST_GeomFromText('POINT(-46.923 -23.608)',4326,'axis-order=long-lat'),107,'Lixo acumulado','2026-11-12 14:00:00'),
  (108,102,3,'06700030',ST_GeomFromText('POINT(-46.9231 -23.6081)',4326,'axis-order=long-lat'),108,'Lixo de novo','2026-11-12 15:00:00'),
  (109,102,3,'06700030',ST_GeomFromText('POINT(-46.9229 -23.6079)',4326,'axis-order=long-lat'),109,'Ninguém recolhe o lixo','2026-11-12 16:00:00'),
  (110,102,3,'06700030',ST_GeomFromText('POINT(-46.92285 -23.60805)',4326,'axis-order=long-lat'),110,NULL,'2026-11-13 17:00:00'),
  (111,103,1,'06700050',ST_GeomFromText('POINT(-46.915 -23.601)',4326,'axis-order=long-lat'),111,'Poste apagado na esquina','2026-11-13 08:00:00'),
  (112,104,5,'06700050',ST_GeomFromText('POINT(-46.9151 -23.6011)',4326,'axis-order=long-lat'),112,'Semáforo desligado','2026-11-13 09:00:00'),
  (113,105,9,'06700050',ST_GeomFromText('POINT(-46.9149 -23.60095)',4326,'axis-order=long-lat'),113,'Calçada quebrada','2026-11-14 10:00:00'),
  (114,101,10,'06700050',ST_GeomFromText('POINT(-46.9152 -23.60105)',4326,'axis-order=long-lat'),114,'Entulho jogado','2026-11-14 11:00:00');

INSERT INTO `ordem_servico` (`id_ordem_servico`,`id_ocorrencia`,`status_ordem`,`data_hora_criacao`) VALUES
  (101,101,'aberta','2026-11-10 08:00:00'),
  (102,102,'aberta','2026-11-10 09:00:00'),
  (103,103,'em_andamento','2026-11-10 10:00:00'),
  (104,104,'aberta','2026-11-11 11:00:00'),
  (105,105,'aberta','2026-11-11 12:00:00'),
  (106,106,'aberta','2026-11-11 13:00:00'),
  (107,107,'aberta','2026-11-12 14:00:00'),
  (108,108,'aberta','2026-11-12 15:00:00'),
  (109,109,'aberta','2026-11-12 16:00:00'),
  (110,110,'aberta','2026-11-13 17:00:00'),
  (111,111,'aberta','2026-11-13 08:00:00'),
  (112,112,'em_andamento','2026-11-13 09:00:00'),
  (113,113,'aberta','2026-11-14 10:00:00'),
  (114,114,'aberta','2026-11-14 11:00:00');

-- id_usuario 11 = gestor criado em db/002
INSERT INTO `ordem_servico_historico` (`id_ordem_servico`,`status_anterior`,`status_novo`,`id_usuario`,`observacao`,`data_hora`) VALUES
  (101,NULL,'aberta',101,'Aberta no envio da ocorrência','2026-11-10 08:00:00'),
  (102,NULL,'aberta',102,'Aberta no envio da ocorrência','2026-11-10 09:00:00'),
  (103,NULL,'aberta',103,'Aberta no envio da ocorrência','2026-11-10 10:00:00'),
  (103,'aberta','em_andamento',11,'Equipe a caminho','2026-11-10 11:30:00'),
  (104,NULL,'aberta',104,'Aberta no envio da ocorrência','2026-11-11 11:00:00'),
  (105,NULL,'aberta',105,'Aberta no envio da ocorrência','2026-11-11 12:00:00'),
  (106,NULL,'aberta',101,'Aberta no envio da ocorrência','2026-11-11 13:00:00'),
  (107,NULL,'aberta',102,'Aberta no envio da ocorrência','2026-11-12 14:00:00'),
  (108,NULL,'aberta',102,'Aberta no envio da ocorrência','2026-11-12 15:00:00'),
  (109,NULL,'aberta',102,'Aberta no envio da ocorrência','2026-11-12 16:00:00'),
  (110,NULL,'aberta',102,'Aberta no envio da ocorrência','2026-11-13 17:00:00'),
  (111,NULL,'aberta',103,'Aberta no envio da ocorrência','2026-11-13 08:00:00'),
  (112,NULL,'aberta',104,'Aberta no envio da ocorrência','2026-11-13 09:00:00'),
  (112,'aberta','em_andamento',11,'Equipe a caminho','2026-11-13 10:30:00'),
  (113,NULL,'aberta',105,'Aberta no envio da ocorrência','2026-11-14 10:00:00'),
  (114,NULL,'aberta',101,'Aberta no envio da ocorrência','2026-11-14 11:00:00');
