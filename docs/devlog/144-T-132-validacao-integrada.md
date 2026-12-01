# 144 — T-132: validação integrada da FEAT-34

- **ID** — T-132 · **Data** — 2026-12-01 · **Status** — aguardando frontend (T-143) · **Contrato** — v1.36 → v1.37 · **Roadmap** — v1.27 → v1.28 · **Spec** — v1.35 → v1.36

## Objetivo
Marcar a FEAT-34 `implementado (BE)` e entregar ao frontend o necessário para a T-143 (validação contra o backend real).

## Decisões
- Sem mudança de formato. `CONTRACT_VERSION` (e o e2e do `/health`) sobe de 1.33 para 1.37; tinha ficado para trás nas v1.34 a v1.36.
- Validação com `CONTENT_DIR=test/fixtures/content` (galeria `test-avatar-a`, `test-avatar-b`). `content/base` não tem `avatars.json`: lá a galeria é `[]`.

## Passos
1. Pré-requisitos: T-128 a T-131 `[x]`.
2. e2e da FEAT-34 (64 testes) verdes com `CONTENT_DIR=test/fixtures/content`. Sem a variável, o `.env` local aponta para outro conteúdo e 7 falham (ambiente, não código).
3. CONTRATO v1.37, ROADMAP v1.28, spec v1.36, `contract-version.ts`.

## Arquivos
- `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-BACKEND.md`
- `src/infra/http/contract-version.ts`, `src/infra/http/controllers/health/index.controller.e2e-spec.ts`

## Como verificar
```
CONTENT_DIR=test/fixtures/content npm run test:e2e -- src/infra/http/controllers/create-party src/infra/http/controllers/get-party src/infra/http/controllers/list-avatars src/infra/http/controllers/take-party-action/index.breakdown src/infra/http/controllers/take-party-action/index.combat src/infra/http/controllers/health
```

## Ponte com o frontend
AVISO DE FRONTEND — FEAT-34 (CONTRATO v1.37, ROADMAP v1.28). Falta o `validado` da T-143 para fechar a T-132.

## Commit sugerido
`docs/t-132 feat-34 implemented (be)`
