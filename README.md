# hackathon_2026 — Problemas Urbanos

O cidadão fotografa um problema de rua; uma IA descreve a foto e palavras-chave validam e
classificam a ocorrência; o gestor público acompanha no mapa onde os problemas se concentram e
quantas pessoas cada um afeta, e conduz a ordem de serviço até a conclusão.

| Pasta | O que é |
|---|---|
| [`backend/`](backend/) | API NestJS + MySQL + MinIO, com Docker Compose ([README](backend/README.md)) |

```bash
cd backend
docker compose up -d --build   # API em http://localhost:3000/docs
```
