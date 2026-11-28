# Problemas Urbanos — API (NestJS)

API de cadastro de usuário, login e envio de ocorrências urbanas com foto.
Plano completo em [`specs/plano-implementacao-backend.md`](specs/plano-implementacao-backend.md).

- **NestJS 11**, MySQL **sem ORM** (`mysql2/promise`, SQL parametrizado nos repositories)
- **MinIO** para as imagens (o banco guarda só a chave do objeto)
- **VLM** externa (FastAPI) que devolve a legenda da imagem; a validação por palavras-chave é feita aqui
- **JWT** + `bcrypt`, Swagger em `/docs`

## Rodando localmente

```bash
pnpm install
cp .env.example .env          # ajuste DB_*, JWT_SECRET e VLM_URL
docker compose up -d          # sobe o MinIO (API :9000, console :9001)
pnpm start:dev                # http://localhost:3000/docs
```

O **MySQL é fornecido externamente** e já deve ter o schema da seção 2 do plano
(`cep`, `usuario`, `problema`, `imagem`, `palavra_chave`). O bucket do MinIO é
criado automaticamente no boot.

### Docker da API

```bash
docker build -t problemas-api .
docker run --env-file .env -p 3000:3000 problemas-api
```

> Dentro de um container, `localhost` não aponta para o host: use
> `host.docker.internal` em `DB_HOST`, `MINIO_ENDPOINT` e `VLM_URL`, e defina
> `MINIO_PUBLIC_URL` com um endereço que o app mobile alcance.

## Rotas

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| `POST` | `/users` | — | Cadastro (`201`, `400`, `409`) |
| `POST` | `/auth/login` | — | Devolve `accessToken` (`200`, `400`, `401`) |
| `POST` | `/problems` | Bearer | Multipart com `imagem`, `latitude`, `longitude`, `cep`, `tipoProblema?` (`201`, `400`, `401`, `413`, `415`, `422`, `503`) |
| `GET` | `/health` | — | `{"status":"ok"}` |

## Estrutura

```
src/
├── config/        validação das variáveis de ambiente
├── database/      pool mysql2, query/execute/transaction
├── common/        enums, @CurrentUser, validador de CPF, transformers
├── cep/           CepRepository (INSERT IGNORE sob demanda; usado por users e problems)
├── users/         POST /users
├── auth/          POST /auth/login, JwtAuthGuard
├── storage/       wrapper do MinIO (upload, delete, URL assinada)
├── vision/        cliente HTTP da VLM + matcher de palavras-chave
└── problems/      POST /problems (orquestra VLM → matcher → MinIO → transação)
```

## Testes

```bash
pnpm test        # unitários (matcher, ProblemsService)
pnpm test:e2e    # smoke test sem infraestrutura (MinIO mockado)
```
