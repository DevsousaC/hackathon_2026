# Plano de Implementação — Backend (NestJS + MySQL sem ORM + MinIO)

Base: `contrato-api.md` v0.1 (cadastro de usuário, login e envio de ocorrência).
Revisão 2: ajustado após a análise do `moondream_vlm.py`. A VLM passa a ser um serviço FastAPI separado que só gera a descrição da imagem.

## 1. Premissas e decisões já tomadas

| Tema | Decisão |
|---|---|
| Framework | NestJS, arquitetura padrão (módulos por feature: controller → service → repository). Sem hexagonal/CQRS/DDD. |
| Banco | MySQL 8, **sem ORM**. Driver `mysql2/promise` com SQL parametrizado escrito à mão nos repositories. |
| Imagens | MinIO (S3 compatível) via SDK `minio`. O banco guarda só a *chave do objeto*, nunca o binário. |
| VLM | Serviço **separado em Python/FastAPI**, adaptado do `moondream_vlm.py` e acessado por HTTP. Ele só **descreve** a imagem (legenda curta); não decide se é um problema. No Nest fica atrás de um `VisionService`. |
| Validação da imagem | O Nest compara a legenda devolvida pela VLM com uma lista de palavras-chave (tabela `palavra_chave`), como no fluxograma. Se nenhuma casar, a ocorrência é rejeitada (`422`). |
| CEP | O app envia o CEP, **obrigatório** em `POST /problems`. A tabela `cep` é populada sob demanda. |
| Resposta do envio | **Síncrona**: `201` (aprovado) ou `422` (rejeitado) na mesma requisição. |
| Auth | JWT (`@nestjs/jwt`) com guard próprio, como na documentação oficial do Nest. Senha com `bcrypt`. |

## 2. DER revisado

### O que mudou em relação ao DER original e por quê

1. **`problem_validado` + `problema_rua` viraram uma tabela só (`problema`).** No original as duas tinham `id_val_prob` (FK circular) numa relação 1:1. O campo `aprovado` virou a coluna `status`.
2. **Nova tabela `imagem`.** Guarda a referência do arquivo no MinIO (`object_key`, `mime_type`, `tamanho_bytes`) e se liga ao `problema`. Fica 1:N para permitir mais de uma foto por ocorrência no futuro (o contrato atual usa uma).
3. **`cep`:** removi o `rua` duplicado e juntei `rua`/`avenida` em `logradouro`. Os detalhes (logradouro, bairro, cidade, uf) são opcionais, porque o app só envia o número do CEP.
4. **Relação usuário–CEP:** era 1:1 no original, mas vários usuários moram no mesmo CEP. Agora é N:1.
5. **`usuario`:** adicionei `email` e `senha_hash` (necessários para login) e `created_at`. `id` agora é UUID.
6. **`problema`:** corrigi o typo `logintude` → `longitude`, adicionei `usuario_id` (quem enviou), `descricao_vlm` (a legenda devolvida pela VLM) e `created_at`.
7. **Nova tabela `palavra_chave`:** é o "banco de lista de palavras que se correlacionam com o problema" do seu fluxograma. Cada palavra aponta para um `tipo_problema`, então serve tanto para validar a imagem quanto para inferir o tipo.

### Diagrama

```mermaid
erDiagram
    CEP ||--o{ USUARIO : "mora em"
    CEP ||--o{ PROBLEMA : "localizado em"
    USUARIO ||--o{ PROBLEMA : "envia"
    PROBLEMA ||--o{ IMAGEM : "possui"

    CEP {
        char8 cep PK
        varchar logradouro "nullable"
        varchar bairro "nullable"
        varchar cidade "nullable"
        char2 uf "nullable"
    }
    USUARIO {
        char36 id PK
        varchar nome
        varchar email UK
        varchar senha_hash
        char11 cpf UK
        enum sexo "M, F, OUTRO (nullable)"
        smallint ano_nascimento
        char8 cep FK
        varchar numero_casa
        varchar complemento "nullable"
        datetime created_at
    }
    PROBLEMA {
        char36 id PK
        char36 usuario_id FK
        enum tipo_problema
        enum status
        decimal latitude
        decimal longitude
        char8 cep FK
        text descricao_vlm "nullable"
        datetime created_at
    }
    IMAGEM {
        char36 id PK
        char36 problema_id FK
        varchar object_key
        varchar mime_type
        int tamanho_bytes
        datetime created_at
    }
    PALAVRA_CHAVE {
        int id PK
        varchar palavra
        enum tipo_problema
    }
```

### DDL (migration `001_init.sql`)

```sql
CREATE TABLE cep (
  cep         CHAR(8)      NOT NULL,
  logradouro  VARCHAR(150) NULL,
  bairro      VARCHAR(100) NULL,
  cidade      VARCHAR(100) NULL,
  uf          CHAR(2)      NULL,
  PRIMARY KEY (cep)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE usuario (
  id              CHAR(36)     NOT NULL,
  nome            VARCHAR(150) NOT NULL,
  email           VARCHAR(255) NOT NULL,
  senha_hash      VARCHAR(255) NOT NULL,
  cpf             CHAR(11)     NOT NULL,
  sexo            ENUM('M','F','OUTRO') NULL,
  ano_nascimento  SMALLINT     NOT NULL,
  cep             CHAR(8)      NOT NULL,
  numero_casa     VARCHAR(20)  NOT NULL,
  complemento     VARCHAR(100) NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuario_email (email),
  UNIQUE KEY uq_usuario_cpf (cpf),
  CONSTRAINT fk_usuario_cep FOREIGN KEY (cep) REFERENCES cep (cep)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE problema (
  id             CHAR(36)      NOT NULL,
  usuario_id     CHAR(36)      NOT NULL,
  tipo_problema  ENUM('BURACO','PODA_ARVORE','ESGOTO_CEU_ABERTO','ENTULHO') NOT NULL,
  status         ENUM('PENDENTE','APROVADO','REJEITADO') NOT NULL DEFAULT 'APROVADO',
  latitude       DECIMAL(9,6)  NOT NULL,
  longitude      DECIMAL(9,6)  NOT NULL,
  cep            CHAR(8)       NOT NULL,
  descricao_vlm  TEXT          NULL,
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_problema_usuario (usuario_id),
  KEY idx_problema_cep (cep),
  KEY idx_problema_geo (latitude, longitude),
  CONSTRAINT fk_problema_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id),
  CONSTRAINT fk_problema_cep     FOREIGN KEY (cep)        REFERENCES cep (cep)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE imagem (
  id             CHAR(36)     NOT NULL,
  problema_id    CHAR(36)     NOT NULL,
  object_key     VARCHAR(255) NOT NULL,
  mime_type      VARCHAR(50)  NOT NULL,
  tamanho_bytes  INT UNSIGNED NOT NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_imagem_problema (problema_id),
  CONSTRAINT fk_imagem_problema FOREIGN KEY (problema_id) REFERENCES problema (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE palavra_chave (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  palavra        VARCHAR(60)  NOT NULL,
  tipo_problema  ENUM('BURACO','PODA_ARVORE','ESGOTO_CEU_ABERTO','ENTULHO') NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_palavra_tipo (palavra, tipo_problema)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### Carga inicial (migration `002_seed_palavra_chave.sql`)

Exemplo para começar. Ajuste depois de testar com fotos reais.

```sql
INSERT INTO palavra_chave (palavra, tipo_problema) VALUES
  ('pothole',           'BURACO'),
  ('hole',              'BURACO'),
  ('cracked road',      'BURACO'),
  ('damaged road',      'BURACO'),
  ('broken asphalt',    'BURACO'),
  ('fallen branch',     'PODA_ARVORE'),
  ('overgrown tree',    'PODA_ARVORE'),
  ('tree branches',     'PODA_ARVORE'),
  ('sewage',            'ESGOTO_CEU_ABERTO'),
  ('sewer',             'ESGOTO_CEU_ABERTO'),
  ('open drain',        'ESGOTO_CEU_ABERTO'),
  ('wastewater',        'ESGOTO_CEU_ABERTO'),
  ('debris',            'ENTULHO'),
  ('rubble',            'ENTULHO'),
  ('construction waste','ENTULHO'),
  ('pile of trash',     'ENTULHO');
```

Notas:

- UUIDs são gerados na aplicação com `crypto.randomUUID()`.
- Ocorrências rejeitadas (`422`) **não são gravadas** nem sobem para o MinIO. O valor `REJEITADO` no enum fica reservado para o futuro (auditoria ou fluxo assíncrono).
- O Moondream costuma devolver a legenda em **inglês**, então as palavras-chave precisam estar em inglês (ou nos dois idiomas). Confirme testando com suas fotos.
- Palavras soltas demais (`tree`, `trash`) aprovam qualquer foto que as contenha. Prefira expressões (`fallen branch`, `pile of trash`) e refine a lista com o uso.

## 3. Estrutura de pastas

```
src/
├── main.ts                    # ValidationPipe global, Swagger, prefixo, CORS
├── app.module.ts
├── config/                    # @nestjs/config + validação das variáveis de ambiente
├── database/
│   ├── database.module.ts     # provider do pool mysql2 (módulo global)
│   ├── database.service.ts    # query(), transaction(fn)
│   ├── migrate.ts             # runner de migrations
│   └── migrations/
│       └── 001_init.sql
├── common/
│   └── decorators/            # @CurrentUser()
├── users/
│   ├── users.module.ts
│   ├── users.controller.ts
│   ├── users.service.ts
│   ├── users.repository.ts    # SQL cru
│   └── dto/create-user.dto.ts
├── auth/
│   ├── auth.module.ts
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   ├── jwt-auth.guard.ts
│   └── dto/login.dto.ts
├── problems/
│   ├── problems.module.ts
│   ├── problems.controller.ts
│   ├── problems.service.ts    # orquestra o fluxo de envio
│   ├── problems.repository.ts
│   ├── cep.repository.ts
│   └── dto/create-problem.dto.ts
├── storage/
│   ├── storage.module.ts
│   └── storage.service.ts     # wrapper do MinIO (upload, delete, URL assinada)
└── vision/
    ├── vision.module.ts
    ├── vision.service.ts          # cliente HTTP do serviço VLM (devolve a legenda)
    ├── keywords.repository.ts     # lê a tabela palavra_chave
    └── problem-matcher.service.ts # compara legenda x palavras-chave
```

### Serviço VLM (pasta/repositório separado)

```
vlm/
├── app/
│   ├── main.py                # FastAPI: POST /describe e GET /health
│   └── moondream_client.py    # código aproveitado do moondream_vlm.py
├── requirements.txt           # fastapi, uvicorn, python-multipart, pillow, moondream, python-dotenv
├── Dockerfile                 # python:3.12-slim
└── .env.example               # MOONDREAM_API_KEY
```

## 4. Dependências

**Produção:** `@nestjs/config`, `@nestjs/jwt`, `@nestjs/swagger`, `@nestjs/axios` (+ `axios`), `@nestjs/platform-express`, `mysql2`, `minio`, `bcrypt`, `class-validator`, `class-transformer`.
**Dev:** `@types/bcrypt`, `@types/multer`, `supertest`, `@types/supertest` (o restante vem com o `nest new`).

**Infra local (`docker-compose.yml`):** `mysql:8`, `minio/minio` (API na `9000`, console na `9001`) e o serviço `vlm` (FastAPI na `8000`, acessível só pela rede interna do compose). No compose, o Nest usa `VLM_URL=http://vlm:8000`.

**Variáveis de ambiente (`.env.example`):**

```
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=app
DB_PASSWORD=app
DB_NAME=problemas_urbanos
JWT_SECRET=troque-isto
JWT_EXPIRES_IN=3600
MINIO_ENDPOINT=localhost
MINIO_PORT=9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=problemas
MINIO_USE_SSL=false
VLM_URL=http://localhost:8000
VLM_TIMEOUT_MS=15000
```

**Variáveis do serviço VLM (`vlm/.env`):**

```
MOONDREAM_API_KEY=sua-chave
```

## 5. Fases de implementação

Cada fase termina com algo que roda e pode ser testado.

### Fase 0 — Setup
- [ ] `nest new`, instalar dependências, `docker-compose.yml` (MySQL + MinIO), `.env.example`.
- [ ] `ConfigModule` global com validação das variáveis.
- [ ] `main.ts`: `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` e Swagger em `/docs`.

**Pronto quando:** `npm run start:dev` sobe e `/docs` abre (vazio).

### Fase 1 — Camada de banco (sem ORM)
- [ ] `DatabaseModule` global: provider que cria o `mysql.createPool(...)`.
- [ ] `DatabaseService` com `query(sql, params)` e `transaction(fn)` (pega conexão, `beginTransaction`, `commit`/`rollback`, `release`). Sempre use `?` nos placeholders, nunca concatene string.
- [ ] Runner de migrations: lê `migrations/*.sql` em ordem, controla o que já rodou numa tabela `schema_migrations(name, applied_at)`. Script `npm run migrate`.
- [ ] Escrever `001_init.sql` (DDL da seção 2) e `002_seed_palavra_chave.sql`.

**Pronto quando:** `npm run migrate` cria as 5 tabelas, carrega as palavras-chave iniciais e é idempotente (rodar duas vezes não quebra).

### Fase 2 — Usuários (`POST /users`)
- [ ] `CreateUserDto` com `class-validator` (e-mail válido, senha ≥ 8, CPF 11 dígitos, CEP 8 dígitos, `anoNascimento` inteiro, `sexo` no enum). Recomendado: validador custom de dígito verificador do CPF.
- [ ] `UsersRepository`: `findByEmail`, `create`.
- [ ] `UsersService.create`: faz hash da senha, abre transação (`INSERT IGNORE` no `cep` + `INSERT` no `usuario`) e traduz erro `ER_DUP_ENTRY` (errno 1062) em `ConflictException` (`409`).
- [ ] Controller retorna só `id`, `nome`, `email`, `createdAt`.
- [ ] Decorar com `@ApiTags`, `@ApiResponse` (201/400/409).

**Pronto quando:** cadastro funciona, duplicado dá `409`, senha e CPF nunca aparecem na resposta.

### Fase 3 — Auth (`POST /auth/login`)
- [ ] `LoginDto`, `AuthService.login` (busca por e-mail, `bcrypt.compare`, assina JWT com `sub = usuario.id`). Mensagem de erro igual para e-mail inexistente e senha errada (`401`).
- [ ] `JwtAuthGuard` (`CanActivate`) que valida o Bearer token e coloca `{ id }` em `request.user`.
- [ ] Decorator `@CurrentUser()` para ler o usuário no controller.
- [ ] `@ApiBearerAuth()` no Swagger.

**Pronto quando:** login devolve `accessToken` e uma rota com o guard responde `401` sem token.

### Fase 4 — Storage (MinIO)
- [ ] `StorageService` com `onModuleInit` que cria o bucket se não existir.
- [ ] Métodos: `upload(buffer, mimeType) → objectKey` (chave `problems/<uuid>.<ext>`), `delete(objectKey)` e `getUrl(objectKey)`.
- [ ] `getUrl` usa URL assinada (`presignedGetObject`, expiração curta). Alternativa: bucket com leitura pública, mais simples, porém qualquer pessoa com o link acessa.

**Pronto quando:** um teste manual sobe um arquivo e a URL gerada abre a imagem.

### Fase 5A — Serviço VLM (FastAPI, separado do Nest)

Aproveita o `moondream_vlm.py` e o expõe por HTTP. O serviço só devolve a legenda da imagem.

**O que mudar no arquivo atual:**

1. **`carregar_imagem`:** remover o ramo que baixa de URL (`urllib`). O serviço recebe o arquivo por upload, e aceitar URL arbitrária num serviço HTTP abre brecha para SSRF (alguém faz o serviço acessar endereços internos). A função passa a receber `bytes`: `Image.open(io.BytesIO(data)).convert("RGB")`. Se falhar, responde `400`.
2. **`descricao_imagem`:** hoje o `except` só dá `print` e a função devolve `None`. Deixe o erro propagar e trate no endpoint (`502` se a chamada ao Moondream falhar).
3. **`md.vl(api_key=...)`:** hoje roda no momento do `import`. Mova para o startup do app (`lifespan`) e falhe com mensagem clara se `MOONDREAM_API_KEY` não estiver definida.
4. **Endpoint com `def`, não `async def`:** o `caption()` é bloqueante. Com `def`, o FastAPI roda o endpoint numa thread e não trava o servidor.
5. **Limites:** recusar arquivo acima de 10 MB (`413`) e tipos que não sejam JPEG/PNG (`415`). Opcional: reduzir a imagem (ex.: lado maior de 1024 px) antes de enviar, para cair a latência.

**Contrato interno (Nest → VLM):**

| Rota | Entrada | Respostas |
|---|---|---|
| `POST /describe` | `multipart/form-data` com `imagem` | `200 {"caption": "..."}`, `400` imagem inválida, `413`, `415`, `502` falha ao chamar o Moondream |
| `GET /health` | nada | `200 {"status": "ok"}` |

Esqueleto do endpoint (você preenche os comentários):

```python
# vlm/app/main.py
from fastapi import FastAPI, File, UploadFile
from pydantic import BaseModel

app = FastAPI(title="VLM Service")

class DescribeResponse(BaseModel):
    caption: str

@app.post("/describe", response_model=DescribeResponse)
def describe(imagem: UploadFile = File(...)):
    data = imagem.file.read()
    # 1) validar tipo e tamanho  -> 415 / 413
    # 2) abrir com PIL            -> 400 se não for imagem válida
    # 3) chamar o caption         -> 502 se o Moondream falhar
    return DescribeResponse(caption=caption)
```

- [ ] Estrutura `vlm/` (seção 3), `requirements.txt`, `Dockerfile` e entrada no `docker-compose.yml`.
- [ ] Não publicar a porta `8000` para fora; só a rede interna do compose acessa.

**Pronto quando:** `curl -F "imagem=@foto.jpg" localhost:8000/describe` devolve a legenda e o `/docs` do FastAPI mostra o contrato.

### Fase 5B — Vision no Nest (cliente HTTP + palavras-chave)

- [ ] `VisionService.describe(buffer, mimeType)`: `POST` multipart para `${VLM_URL}/describe`, com timeout (`VLM_TIMEOUT_MS`). Devolve só `{ caption: string }`.
- [ ] Falha de rede, timeout ou `5xx`/`502` da VLM vira `ServiceUnavailableException` (`503`).
- [ ] `KeywordsRepository.findAll()`: lê `palavra_chave`. A lista é pequena, então carregue em memória no `onModuleInit`.
- [ ] `ProblemMatcherService.match(caption)`: normaliza a legenda (minúsculas, sem pontuação) e procura cada palavra-chave como palavra/expressão inteira. Devolve `{ matched: boolean; tipoSugerido?: TipoProblema; palavras: string[] }`. O tipo sugerido é o que teve mais palavras casadas.
- [ ] Testes unitários do matcher com legendas de exemplo (casa, não casa, empate entre tipos, expressão com mais de uma palavra).

**Pronto quando:** com o serviço VLM (ou um mock HTTP) no ar, o `VisionService` devolve a legenda e o matcher classifica corretamente os exemplos.

### Fase 6 — Problemas (`POST /problems`)
- [ ] `CreateProblemDto`: `latitude`, `longitude` (faixas válidas, vindos como string no multipart → `@Type(() => Number)`), `cep` (8 dígitos), `tipoProblema` (opcional).
- [ ] Controller com `@UseGuards(JwtAuthGuard)` e `@UseInterceptors(FileInterceptor('imagem', { limits: { fileSize: 10 * 1024 * 1024 } }))` (memória, sem gravar em disco). Validar tipo (JPEG/PNG) e tamanho com `ParseFilePipe` (`413`/`415`).
- [ ] `ProblemsService.create`, na ordem:
  1. `VisionService.describe(buffer)` devolve a `caption`; em seguida `ProblemMatcherService.match(caption)`. Se `matched` for `false`, lança `422` com `status: "REJEITADO"` (nada é gravado).
  2. Define o tipo: `dto.tipoProblema ?? match.tipoSugerido` (quando houve match, o tipo sugerido sempre existe).
  3. `StorageService.upload(buffer)`.
  4. Transação no banco: `INSERT IGNORE` em `cep`, `INSERT` em `problema` (com `descricao_vlm = caption`), `INSERT` em `imagem`.
  5. **Compensação:** se a transação falhar, `StorageService.delete(objectKey)` antes de relançar o erro (evita arquivo órfão).
  6. Monta a resposta com `imagemUrl = storage.getUrl(objectKey)`.
- [ ] Decorar o Swagger com `@ApiConsumes('multipart/form-data')` e o schema do arquivo.

**Pronto quando:** o fluxo completo funciona e os casos `201`, `400`, `401`, `413`, `415`, `422` e `503` respondem como no contrato.

### Fase 7 — Testes e fechamento
- [ ] Testes unitários dos services com repositories, storage e vision mockados (foco no `ProblemsService`: rejeição, compensação do upload, tipo inferido).
- [ ] Testes e2e com `supertest` contra MySQL e MinIO do docker-compose e VLM mockada: cadastro → login → envio.
- [ ] Conferir se o `/docs-json` bate com o `contrato-api.md` (campos, status, enums).
- [ ] `Dockerfile` (multi-stage) para o Nest e `README` com como subir tudo (`docker compose up` sobe MySQL, MinIO, VLM e API; depois `npm run migrate`).

## 6. Ajustes que este plano exige no contrato (`contrato-api.md`)

1. `POST /problems`: `cep` passa a ser **obrigatório** (antes opcional).
2. `POST /problems`: adicionar a resposta `503 Service Unavailable` (VLM indisponível).
3. `POST /problems`: `tipoProblema` continua opcional. Sem ele, o tipo vem das palavras-chave que casaram com a legenda. O `422` passa a significar que nenhuma palavra-chave casou.
4. Remover da descrição a frase "se omitido, o backend resolve a partir das coordenadas".
5. `imagemUrl` será uma URL assinada com validade curta (se optarmos por URL assinada na Fase 4).

## 7. Dúvidas em aberto

1. **Onde fica a checagem por palavras-chave:** o plano assume que fica no **Nest** (tabela `palavra_chave`, editável sem mexer no serviço Python). A alternativa é fazer dentro do FastAPI e devolver `{caption, isProblem, tipoSugerido}`. Confirme qual prefere.
2. **Idioma das palavras-chave:** o Moondream costuma legendar em inglês. Palavras em inglês, ou nos dois idiomas?
3. **Moondream em nuvem:** o `md.vl(api_key=...)` chama a API do Moondream, o que exige internet, chave e pode ter limite ou custo. Na prática é uma terceira dependência externa além de MySQL e MinIO. A alternativa é rodar o modelo localmente (mais pesado). Também vale testar se outros modos do Moondream (como perguntar direto à imagem se há um buraco) funcionam melhor que legenda + palavras-chave.
4. **URL da imagem:** URL assinada (mais segura, expira) ou bucket público (mais simples)? O plano assume assinada.
5. **Rejeitadas:** guardar um histórico das ocorrências rejeitadas (auditoria) ou descartar como no plano atual?
6. **Fora do escopo desta versão:** `GET /problems` (listagem para o mapa), `GET /problems/:id`, chatbot e modelo de previsão.
