-- MySQL dump 10.13  Distrib 8.4.6, for Win64 (x86_64)
--
-- Host: localhost    Database: hackathon_fatec
-- ------------------------------------------------------
-- Server version	8.0.41

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `hackathon_fatec`
--

/*!40000 DROP DATABASE IF EXISTS `hackathon_fatec`*/;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `hackathon_fatec` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `hackathon_fatec`;

--
-- Table structure for table `departamentos`
--

DROP TABLE IF EXISTS `departamentos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `departamentos` (
  `id_departamento` int NOT NULL AUTO_INCREMENT,
  `nome_departamento` varchar(50) NOT NULL,
  PRIMARY KEY (`id_departamento`),
  UNIQUE KEY `nome_departamento` (`nome_departamento`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `departamentos`
--

LOCK TABLES `departamentos` WRITE;
/*!40000 ALTER TABLE `departamentos` DISABLE KEYS */;
INSERT INTO `departamentos` VALUES (7,'Coleta de Lixo'),(8,'Defesa Civil'),(10,'Drenagem'),(1,'Iluminação Pública'),(2,'Limpeza Urbana'),(9,'Manutenção Predial'),(3,'Obras e Pavimentação'),(6,'Parques e Jardins'),(4,'Saneamento'),(5,'Trânsito');
/*!40000 ALTER TABLE `departamentos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `imagens`
--

DROP TABLE IF EXISTS `imagens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `imagens` (
  `id_imagem` int NOT NULL AUTO_INCREMENT,
  `url` varchar(500) DEFAULT NULL,
  `status_imagem` varchar(10) NOT NULL,
  PRIMARY KEY (`id_imagem`),
  CONSTRAINT `ck_status_imagem` CHECK ((`status_imagem` in (_cp850'pendente',_cp850'aprovada',_cp850'rejeitada')))
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `imagens`
--

LOCK TABLES `imagens` WRITE;
/*!40000 ALTER TABLE `imagens` DISABLE KEYS */;
INSERT INTO `imagens` VALUES (1,'https://exemplo.com/img/0001.jpg','aprovada'),(2,'https://exemplo.com/img/0002.jpg','aprovada'),(3,'https://exemplo.com/img/0003.jpg','aprovada'),(4,'https://exemplo.com/img/0004.jpg','aprovada'),(5,'https://exemplo.com/img/0005.jpg','aprovada'),(6,'https://exemplo.com/img/0006.jpg','aprovada'),(7,'https://exemplo.com/img/0007.jpg','aprovada'),(8,'https://exemplo.com/img/0008.jpg','aprovada'),(9,'https://exemplo.com/img/0009.jpg','aprovada'),(10,'https://exemplo.com/img/0010.jpg','aprovada');
/*!40000 ALTER TABLE `imagens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `localidades`
--

DROP TABLE IF EXISTS `localidades`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `localidades` (
  `cep` char(8) NOT NULL,
  `logradouro` varchar(100) DEFAULT NULL,
  `numeracao` varchar(50) DEFAULT NULL,
  `cidade` varchar(50) DEFAULT NULL,
  `bairro` varchar(50) DEFAULT NULL,
  `UF` char(2) DEFAULT NULL,
  PRIMARY KEY (`cep`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `localidades`
--

LOCK TABLES `localidades` WRITE;
/*!40000 ALTER TABLE `localidades` DISABLE KEYS */;
INSERT INTO `localidades` VALUES ('06700000','Rua das Flores','1 a 300','Cotia','Centro','SP'),('06700010','Avenida Principal','1 a 1200','Cotia','Jardim das Acácias','SP'),('06700020','Rua dos Ipês','10 a 500','Cotia','Vila Esperança','SP'),('06700030','Rua Alameda das Palmeiras','2 a 800','Cotia','Parque Primavera','SP'),('06700040','Avenida das Américas','100 a 900','Cotia','Jardim Bela Vista','SP'),('06700050','Rua do Comércio','1 a 250','Cotia','Vila Nova','SP'),('06700060','Rua Sete de Setembro','5 a 400','Cotia','Jardim Panorama','SP'),('06700070','Estrada Velha do Bosque','Km 1 a Km 3','Cotia','Vila Verde','SP'),('06700080','Rua das Hortênsias','20 a 600','Cotia','Parque Industrial','SP'),('06700090','Rua Professor Almeida','1 a 180','Cotia','Jardim Maria Helena','SP');
/*!40000 ALTER TABLE `localidades` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ocorrencias`
--

DROP TABLE IF EXISTS `ocorrencias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ocorrencias` (
  `id_ocorrencia` int NOT NULL AUTO_INCREMENT,
  `id_usuario` int NOT NULL,
  `id_tipo_ocorr` int NOT NULL,
  `cep` char(8) NOT NULL,
  `id_imagem` int NOT NULL,
  `descricao` varchar(100) DEFAULT NULL,
  `data_hora_criacao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_ocorrencia`),
  UNIQUE KEY `id_imagem` (`id_imagem`),
  KEY `fk_ocorr_usuario` (`id_usuario`),
  KEY `fk_ocorr_tipo` (`id_tipo_ocorr`),
  KEY `fk_ocorr_localidade` (`cep`),
  CONSTRAINT `fk_ocorr_imagem` FOREIGN KEY (`id_imagem`) REFERENCES `imagens` (`id_imagem`),
  CONSTRAINT `fk_ocorr_localidade` FOREIGN KEY (`cep`) REFERENCES `localidades` (`cep`),
  CONSTRAINT `fk_ocorr_tipo` FOREIGN KEY (`id_tipo_ocorr`) REFERENCES `tipos_ocorrencias` (`id_tipo_ocorr`),
  CONSTRAINT `fk_ocorr_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ocorrencias`
--

LOCK TABLES `ocorrencias` WRITE;
/*!40000 ALTER TABLE `ocorrencias` DISABLE KEYS */;
INSERT INTO `ocorrencias` VALUES (1,1,1,'06700000',1,'Poste sem luz há três dias','2026-11-02 08:15:00'),(2,2,2,'06700010',2,'Buraco grande na faixa da direita','2026-11-03 09:40:00'),(3,3,3,'06700020',3,'Sacos de lixo acumulados na esquina','2026-11-04 17:05:00'),(4,4,4,'06700030',4,'Água escorrendo pela calçada','2026-11-05 07:30:00'),(5,5,5,'06700040',5,'Semáforo piscando em amarelo','2026-11-06 12:20:00'),(6,6,6,'06700050',6,'Galho grosso caído sobre a rua','2026-11-07 06:55:00'),(7,7,7,'06700060',7,'Boca de lobo transbordando','2026-11-08 14:10:00'),(8,8,8,'06700070',8,'Árvore inclinada perto da cerca','2026-11-09 10:45:00'),(9,9,9,'06700080',9,'Placa da calçada quebrada','2026-11-10 16:25:00'),(10,10,10,'06700090',10,'Restos de obra jogados na via','2026-11-11 08:00:00');
/*!40000 ALTER TABLE `ocorrencias` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ordem_servico`
--

DROP TABLE IF EXISTS `ordem_servico`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ordem_servico` (
  `id_ordem_servico` int NOT NULL AUTO_INCREMENT,
  `id_ocorrencia` int NOT NULL,
  `status_ordem` varchar(15) NOT NULL,
  `data_hora_criacao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_ordem_servico`),
  UNIQUE KEY `id_ocorrencia` (`id_ocorrencia`),
  CONSTRAINT `fk_ordem_ocorrencia` FOREIGN KEY (`id_ocorrencia`) REFERENCES `ocorrencias` (`id_ocorrencia`),
  CONSTRAINT `ck_status_ordem` CHECK ((`status_ordem` in (_cp850'aberta',_cp850'em_andamento',_cp850'concluida',_cp850'cancelada')))
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ordem_servico`
--

LOCK TABLES `ordem_servico` WRITE;
/*!40000 ALTER TABLE `ordem_servico` DISABLE KEYS */;
INSERT INTO `ordem_servico` VALUES (1,1,'concluida','2026-11-02 10:00:00'),(2,2,'em_andamento','2026-11-03 11:30:00'),(3,3,'aberta','2026-11-04 18:00:00'),(4,4,'concluida','2026-11-05 08:45:00'),(5,5,'cancelada','2026-11-06 13:00:00'),(6,6,'em_andamento','2026-11-07 07:40:00'),(7,7,'aberta','2026-11-08 15:20:00'),(8,8,'aberta','2026-11-09 11:50:00'),(9,9,'concluida','2026-11-10 17:10:00'),(10,10,'em_andamento','2026-11-11 09:15:00');
/*!40000 ALTER TABLE `ordem_servico` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tipos_ocorrencias`
--

DROP TABLE IF EXISTS `tipos_ocorrencias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tipos_ocorrencias` (
  `id_tipo_ocorr` int NOT NULL AUTO_INCREMENT,
  `id_departamento` int NOT NULL,
  `descricao_tipo` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`id_tipo_ocorr`),
  KEY `fk_tipo_departamento` (`id_departamento`),
  CONSTRAINT `fk_tipo_departamento` FOREIGN KEY (`id_departamento`) REFERENCES `departamentos` (`id_departamento`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tipos_ocorrencias`
--

LOCK TABLES `tipos_ocorrencias` WRITE;
/*!40000 ALTER TABLE `tipos_ocorrencias` DISABLE KEYS */;
INSERT INTO `tipos_ocorrencias` VALUES (1,1,'Poste apagado'),(2,3,'Buraco na via'),(3,2,'Lixo acumulado'),(4,4,'Vazamento de água'),(5,5,'Semáforo com defeito'),(6,6,'Galho caído'),(7,10,'Bueiro entupido'),(8,6,'Árvore em risco'),(9,3,'Calçada danificada'),(10,2,'Entulho em via pública');
/*!40000 ALTER TABLE `tipos_ocorrencias` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `id_usuario` int NOT NULL AUTO_INCREMENT,
  `cpf` char(11) DEFAULT NULL,
  `nome` varchar(100) DEFAULT NULL,
  `cep` char(8) DEFAULT NULL,
  `sexo` char(1) DEFAULT NULL,
  `numero_casa` varchar(10) DEFAULT NULL,
  `complemento` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `cpf` (`cpf`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios`
--

LOCK TABLES `usuarios` WRITE;
/*!40000 ALTER TABLE `usuarios` DISABLE KEYS */;
INSERT INTO `usuarios` VALUES (1,'10000000001','Ana Souza','06700000','F','45','Casa 2'),(2,'10000000002','Bruno Lima','06700010','M','120',NULL),(3,'10000000003','Carla Mendes','06700020','F','7','Fundos'),(4,'10000000004','Diego Ferreira','06700030','M','310',NULL),(5,'10000000005','Elaine Rocha','06700040','F','S/N',NULL),(6,'10000000006','Felipe Araújo','06700050','M','88','Apto 12'),(7,'10000000007','Gabriela Nunes','06700060','F','15-A',NULL),(8,'10000000008','Henrique Dias','06700070','M','200',NULL),(9,'10000000009','Isabela Torres','06700080','F','64','Bloco B'),(10,'10000000010','João Pereira','06700090','M','9',NULL);
/*!40000 ALTER TABLE `usuarios` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-28 20:29:34
