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
(`cep`, `usuario`, `problema`, `imagem`, `palavra_chave`), mais o
[`003_status_e_historico.sql`](src/database/migrations/003_status_e_historico.sql)
(papel de gestor e histórico de status). O bucket do MinIO é criado
automaticamente no boot.

Para tornar alguém gestor (o novo papel vale a partir do próximo login):

```sql
UPDATE usuario SET papel = 'GESTOR' WHERE email = 'gestor@prefeitura.gov.br';
```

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
| `PATCH` | `/problems/:id/status` | Bearer, gestor | Body `{ status, observacao? }` (`200`, `400`, `401`, `403`, `404`, `409`) |
| `GET` | `/problems/:id/historico` | Bearer | Histórico de status da ocorrência (`200`, `400`, `401`, `404`) |
| `GET` | `/health` | — | `{"status":"ok"}` |

### Fluxo de status

```
APROVADO ──► EM_ANALISE ──► EM_ANDAMENTO ──► RESOLVIDO
   │              │
   └──────────────┴──► REJEITADO
```

Toda ocorrência nasce `APROVADO` (a IA validou a foto). Só o gestor muda o
status; cada mudança, inclusive a criação, fica em `problema_status_historico`
com quem mudou e uma observação opcional. `RESOLVIDO` e `REJEITADO` são finais;
qualquer outra mudança responde `409`.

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
