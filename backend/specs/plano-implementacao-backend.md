# Plano de Implementação — Backend (NestJS + MySQL sem ORM + MinIO)

Revisão 3: alinhado ao banco real `hackathon_fatec` (`specs/hackathon_fatec.sql` + `specs/BD_HACKATHON.png`).
A revisão 2 assumia um schema próprio (UUIDs, tabela `problema`, enum de tipos). Esse schema foi descartado: o backend agora segue o banco fornecido, com os ajustes mínimos da seção 3.

## 1. Premissas e decisões

| Tema | Decisão |
|---|---|
| Framework | NestJS 11, módulos por feature (controller → service → repository). Sem hexagonal/CQRS/DDD. |
| Banco | MySQL 8 `hackathon_fatec`, **sem ORM**. `mysql2/promise` com SQL parametrizado (`?`) nos repositories. IDs `INT AUTO_INCREMENT` (lidos via `insertId`). |
| Coordenadas | Coluna `ocorrencias.coordenadas POINT SRID 4326` + `SPATIAL INDEX`. Tipo espacial **nativo** do MySQL 8: não precisa instalar extensão. |
| Imagens | MinIO (S3 compatível). `imagens.url` guarda a **chave do objeto**; a API devolve URL assinada. |
| VLM | Serviço separado em Python/FastAPI (adaptado do `moondream_vlm.py`), acessado por HTTP. Só **descreve** a imagem. |
| Validação da imagem | O Nest compara a legenda com a tabela `palavras_chave` (nova). Casou alguma → `aprovada`; nenhuma → `rejeitada`. |
| Tipo da ocorrência | **Escolhido pelo usuário** (`idTipoOcorr`, obrigatório), a partir de `GET /tipos-ocorrencia`. O tipo indicado pelas palavras-chave volta só como dica (`idTipoSugerido`). |
| Rejeitadas | **São gravadas** (imagem com `status_imagem = 'rejeitada'`), sem ordem de serviço. A API responde `422`. |
| Ordem de serviço | Ocorrência aprovada abre `ordem_servico` com `status_ordem = 'aberta'` na mesma transação. |
| Auth | Login por **CPF + senha** (nova coluna `usuarios.senha_hash`, bcrypt). JWT (`@nestjs/jwt`) com `sub = id_usuario`. |
| Resposta do envio | Síncrona: `201` (aprovada) ou `422` (rejeitada) na mesma requisição. |

## 2. Banco fornecido (`hackathon_fatec`)

| Tabela | Papel | Observações para o backend |
|---|---|---|
| `usuarios` | Cidadão que reporta | `cpf` UNIQUE; **sem senha nem e-mail** no dump; `usuarios.cep` não tem FK. `sexo CHAR(1)`. |
| `localidades` | CEP + endereço | PK `cep`. `ocorrencias.cep` tem FK para cá, então o CEP precisa existir antes de inserir a ocorrência. |
| `departamentos` | Órgão responsável | Só leitura (seed). |
| `tipos_ocorrencias` | Catálogo de tipos (10 no seed) | Cada tipo pertence a um departamento. Só leitura. |
| `imagens` | Foto da ocorrência | `url VARCHAR(500)`, `status_imagem` ∈ `pendente/aprovada/rejeitada` (CHECK). |
| `ocorrencias` | O problema reportado | FKs para usuário, tipo, localidade e imagem (`id_imagem` UNIQUE → 1:1). `descricao VARCHAR(100)`. **Sem coordenadas** no dump. |
| `ordem_servico` | Atendimento | 1:1 com ocorrência (`id_ocorrencia` UNIQUE). `status_ordem` ∈ `aberta/em_andamento/concluida/cancelada`. |

Divergência entre o diagrama e o dump: o PNG mostra `ocorrencias.validacao VARCHAR(10)`, que **não existe** no SQL. Não foi criada, porque o resultado da validação já fica em `imagens.status_imagem` (1:1 com a ocorrência).

## 3. Ajustes no banco (`db/001_ajustes_backend.sql`)

Rodar **uma vez** depois de importar o dump:

```bash
mysql -u root -p < specs/hackathon_fatec.sql
mysql -u root -p hackathon_fatec < db/001_ajustes_backend.sql
```

| # | Mudança | Por quê |
|---|---|---|
| 1 | `usuarios.senha_hash VARCHAR(255) NULL` | Login. Nullable porque os 10 usuários do seed não têm senha (não conseguem logar). |
| 2 | `ocorrencias.coordenadas POINT SRID 4326 NOT NULL` + `SPATIAL INDEX sp_ocorr_coordenadas` | Latitude/longitude do problema; o índice permite buscas por raio para o mapa. As 10 ocorrências do seed recebem pontos em Cotia/SP antes do `NOT NULL`. |
| 3 | `imagens.descricao_vlm VARCHAR(500) NULL` | Guarda a legenda da VLM (auditoria e ajuste das palavras-chave). |
| 4 | Nova tabela `palavras_chave (id_palavra, palavra, id_tipo_ocorr FK)` + carga inicial | O "banco de palavras que se correlacionam com o problema" do fluxograma, ligado a `tipos_ocorrencias`. |

### Coordenadas: cuidado com a ordem dos eixos

No SRID 4326 o MySQL usa por padrão a ordem **latitude, longitude**, ao contrário do WKT/GeoJSON comum (`x = longitude`). Para não inverter, o código sempre usa a ordem explícita:

```sql
-- escrever
ST_GeomFromText('POINT(-46.9196 -23.6036)', 4326, 'axis-order=long-lat')
-- ler
SELECT ST_Latitude(coordenadas) AS latitude, ST_Longitude(coordenadas) AS longitude FROM ocorrencias;
-- ocorrências num raio de 500 m (para o futuro GET do mapa)
SELECT id_ocorrencia FROM ocorrencias
 WHERE ST_Distance_Sphere(coordenadas, ST_GeomFromText(?, 4326, 'axis-order=long-lat')) <= 500;
```

### DER resultante

```mermaid
erDiagram
    USUARIOS ||--o{ OCORRENCIAS : "envia"
    LOCALIDADES ||--o{ OCORRENCIAS : "localizada em"
    TIPOS_OCORRENCIAS ||--o{ OCORRENCIAS : "classifica"
    DEPARTAMENTOS ||--o{ TIPOS_OCORRENCIAS : "responsável por"
    IMAGENS ||--|| OCORRENCIAS : "ilustra"
    OCORRENCIAS ||--o| ORDEM_SERVICO : "gera"
    TIPOS_OCORRENCIAS ||--o{ PALAVRAS_CHAVE : "reconhecido por"

    USUARIOS {
        int id_usuario PK
        char11 cpf UK
        varchar senha_hash "NOVO, nullable"
        varchar nome
        char8 cep
        char1 sexo
        varchar numero_casa
        varchar complemento
    }
    LOCALIDADES {
        char8 cep PK
        varchar logradouro
        varchar numeracao
        varchar cidade
        varchar bairro
        char2 UF
    }
    DEPARTAMENTOS {
        int id_departamento PK
        varchar nome_departamento UK
    }
    TIPOS_OCORRENCIAS {
        int id_tipo_ocorr PK
        int id_departamento FK
        varchar descricao_tipo
    }
    IMAGENS {
        int id_imagem PK
        varchar url "chave do objeto no MinIO"
        varchar status_imagem "pendente/aprovada/rejeitada"
        varchar descricao_vlm "NOVO"
    }
    OCORRENCIAS {
        int id_ocorrencia PK
        int id_usuario FK
        int id_tipo_ocorr FK
        char8 cep FK
        point coordenadas "NOVO, SRID 4326"
        int id_imagem FK "UNIQUE"
        varchar descricao
        datetime data_hora_criacao
    }
    ORDEM_SERVICO {
        int id_ordem_servico PK
        int id_ocorrencia FK "UNIQUE"
        varchar status_ordem
        datetime data_hora_criacao
    }
    PALAVRAS_CHAVE {
        int id_palavra PK
        varchar palavra
        int id_tipo_ocorr FK
    }
```

### Palavras-chave

- O Moondream legenda em **inglês**, então a carga inicial está em inglês (4 a 5 expressões por tipo).
- Prefira expressões (`fallen branch`, `pile of trash`) a palavras soltas (`tree`, `trash`), que aprovam quase qualquer foto.
- O matcher normaliza (minúsculas, sem acento/pontuação), procura palavra/expressão inteira e aceita plural simples (`pothole` → `potholes`).
- A lista fica em memória; mudanças na tabela exigem reiniciar a API (ou chamar `ProblemMatcherService.reload()`).
- Use `imagens.descricao_vlm` das ocorrências rejeitadas para refinar a lista.

## 4. Fluxo do envio (`POST /problems`)

```
app ──multipart──▶ JwtAuthGuard ─▶ ImageFilePipe (400/413/415)
                                      │
                    tipo existe? ─────┤ não → 400
                                      ▼
                         VLM /describe (503 se cair)
                                      ▼
                     matcher(legenda, palavras_chave)
                                      ▼
                         upload MinIO (sempre)
                                      ▼
   ┌──────────────── transação MySQL ────────────────┐
   │ INSERT IGNORE localidades(cep)                  │
   │ INSERT imagens(url=chave, status, descricao_vlm)│
   │ INSERT ocorrencias(..., coordenadas POINT)      │
   │ se aprovada: INSERT ordem_servico('aberta')     │
   └─────────────────────────────────────────────────┘
          │ falhou → remove objeto do MinIO e relança
          ▼
   aprovada → 201        rejeitada → 422 (já gravada)
```

## 5. Contrato da API

### `POST /users` → `201`
Entrada (JSON): `nome` (≤100), `cpf` (11 dígitos, dígito verificador validado), `senha` (8–72), `sexo?` (`M`/`F`/`O`), `cep` (8 dígitos), `numeroCasa` (≤10), `complemento?` (≤50).
Saída: `{ id, nome }`. Erros: `400`, `409` (CPF já cadastrado).

### `POST /auth/login` → `200`
Entrada: `{ cpf, senha }`. Saída: `{ accessToken, tokenType: "Bearer", expiresIn }`. Erros: `400`, `401` (mensagem igual para CPF inexistente, sem senha ou senha errada).

### `GET /tipos-ocorrencia` → `200`
Público. `[{ id, descricao, idDepartamento, departamento }]`, para o app montar o seletor.

### `POST /problems` (Bearer) → `201`
Entrada (`multipart/form-data`): `imagem` (JPEG/PNG ≤10 MB, tipo verificado pelos bytes), `latitude`, `longitude`, `cep`, `idTipoOcorr`, `descricao?` (≤100).

`201` (aprovada):
```json
{
  "id": 11, "idTipoOcorr": 2, "idTipoSugerido": 2,
  "latitude": -23.6036, "longitude": -46.9196, "cep": "06700000",
  "descricao": "Buraco grande na faixa da direita",
  "descricaoVlm": "A large pothole in the middle of the road.",
  "statusImagem": "aprovada",
  "ordemServico": { "id": 11, "status": "aberta" },
  "imagemUrl": "http://minio:9000/problemas/problems/<uuid>.jpg?X-Amz-...",
  "createdAt": "2026-11-28T21:00:00.000Z"
}
```

`422` (rejeitada; a ocorrência **fica gravada**):
```json
{
  "statusCode": 422, "statusImagem": "rejeitada",
  "message": "A imagem não parece mostrar um problema urbano reconhecido",
  "id": 12, "idTipoOcorr": 2, "idTipoSugerido": null,
  "latitude": -23.6036, "longitude": -46.9196, "cep": "06700000",
  "descricao": null, "descricaoVlm": "A cat sleeping on a sofa."
}
```

Outros: `400` (campos inválidos, `idTipoOcorr` inexistente, imagem ausente/corrompida), `401`, `413`, `415`, `503` (VLM indisponível).

## 6. Estrutura de pastas

```
db/
└── 001_ajustes_backend.sql     # ALTERs + palavras_chave (rodar sobre o dump)
src/
├── main.ts                     # ValidationPipe global, Swagger (/docs), CORS
├── app.module.ts
├── health.controller.ts        # GET /health
├── config/env.validation.ts    # valida as variáveis de ambiente
├── database/                   # pool mysql2: query, queryOne, execute, transaction
├── common/                     # enums de status, @CurrentUser, validador de CPF, transformers
├── localidades/                # INSERT IGNORE em localidades (FK de ocorrencias.cep)
├── tipos-ocorrencia/           # GET /tipos-ocorrencia + findById
├── users/                      # POST /users
├── auth/                       # POST /auth/login, JwtAuthGuard
├── storage/                    # MinIO: upload, delete, URL assinada
├── vision/                     # cliente HTTP da VLM, palavras_chave, matcher
└── problems/                   # POST /problems (orquestra o fluxo da seção 4)
```

Serviço VLM (repositório/pasta separado, fora deste projeto):

```
vlm/
├── app/main.py              # FastAPI: POST /describe e GET /health
├── app/moondream_client.py  # código aproveitado do moondream_vlm.py
├── requirements.txt
├── Dockerfile
└── .env.example             # MOONDREAM_API_KEY
```

## 7. Infra e configuração

- `docker-compose.yml`: só o **MinIO** (API `9000`, console `9001`). MySQL e VLM são externos.
- `Dockerfile` multi-stage da API (node:24-slim + pnpm).
- `.env.example`: `DB_*` (`DB_NAME=hackathon_fatec`), `JWT_SECRET`, `JWT_EXPIRES_IN`, `MINIO_*` (incluindo `MINIO_PUBLIC_URL`, o endereço que o celular alcança, usado para assinar a `imagemUrl`), `VLM_URL`, `VLM_TIMEOUT_MS`.

## 8. Serviço VLM (FastAPI)

Mudanças no `moondream_vlm.py` para virar serviço HTTP:

1. `carregar_imagem` recebe `bytes` (remover o download por URL: evita SSRF). Falhou ao abrir → `400`.
2. `descricao_imagem` deixa o erro propagar; o endpoint responde `502` se o Moondream falhar.
3. `md.vl(api_key=...)` vai para o startup (`lifespan`) e falha claro se `MOONDREAM_API_KEY` faltar.
4. Endpoint com `def` (não `async def`), porque o `caption()` é bloqueante.
5. Limites: `413` acima de 10 MB e `415` se não for JPEG/PNG.

| Rota | Entrada | Respostas |
|---|---|---|
| `POST /describe` | multipart com `imagem` | `200 {"caption": "..."}`, `400`, `413`, `415`, `502` |
| `GET /health` | — | `200 {"status": "ok"}` |

No Nest, falha de rede, timeout ou `5xx` vira `503`, e `400` da VLM vira `400`.

## 9. Status das fases

| Fase | Status |
|---|---|
| 0. Setup (Nest, config, Swagger, ValidationPipe) | ✅ |
| 1. Camada de banco sem ORM | ✅ (sem migrations; o banco vem do dump + `db/001_ajustes_backend.sql`) |
| 2. `POST /users` | ✅ |
| 3. `POST /auth/login` (CPF + senha) + guard | ✅ |
| 4. Storage MinIO | ✅ |
| 5A. Serviço VLM (FastAPI) | ⏳ fora deste repositório |
| 5B. Vision no Nest (cliente + matcher) | ✅ |
| 6. `POST /problems` + `GET /tipos-ocorrencia` | ✅ |
| 7. Testes | 🟡 unitários (matcher, `ProblemsService`) e smoke e2e sem infra. Falta o e2e completo contra MySQL + MinIO com VLM mockada. |

## 10. Dúvidas em aberto

1. **Tipo escolhido × tipo sugerido:** hoje a imagem é aprovada se casar **qualquer** palavra-chave, mesmo que de outro tipo. Exigir que case uma palavra do tipo escolhido deixa a validação mais rígida, mas aumenta as rejeições. Decidir depois de testar com fotos reais.
2. **Usuários do seed:** não têm `senha_hash`. Precisam de um fluxo para definir senha ou podem ficar só como dados de exemplo?
3. **`localidades`:** CEPs novos entram só com o número. Vale preencher logradouro/bairro/cidade via ViaCEP?
4. **Status `pendente`:** não é usado no fluxo síncrono. Fica reservado para um fluxo assíncrono futuro.
5. **Fora do escopo desta versão:** `GET /problems` (mapa por raio usando o índice espacial), atualização de `ordem_servico` pelos departamentos, chatbot e modelo de previsão.
