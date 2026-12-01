# 142 — T-130: Avatar no grupo

- **ID** — T-130 · **Data** — 2026-12-01 · **Status** — aguardando revisão · **Contrato** — v1.36 (sem mudança) · **Spec** — v1.33 → v1.34

## Objetivo
`avatarId` no membro do grupo (REQ-202, REQ-203, D-166 e): escolhido no `POST /parties`, gravado no save, devolvido no `GET`; saves antigos lidos com `null`.

## Decisões
- `PartyMember.avatarId` opcional nas props, normalizado para `null` em `create` (ajudantes, simulação e saves antigos sem mudança nos chamadores).
- A validação fica em `Party.create` (junto dos demais problemas de REQ-17), na ordem `name`, `characterName`, `playerClass`, `avatarId`, `aiHelperCount`. Ausente → `null`; não texto (inclusive `null`) → `notString`; texto fora da galeria → `unknownAvatar`.
- `CreatePartyUseCase` recebe a porta `AvatarCatalog` e passa a lista de ids ao agregado; só consulta a porta quando `avatarId` é texto.
- O save grava `avatarId` sempre (também `null`); o schema do mapper aceita a chave ausente (REQ-203). Sem migração.
- Snapshots exatos atualizados com `avatarId: null`: `drizzle-party-mapper.test.ts` (state v11) e e2e REQ-31 de `create-party`.

## Arquivos
- `src/domain/campaign/enterprise/entities/party-member/index.ts`, `party/index.ts`, `application/use-cases/create-party/index.ts` (+ teste).
- `src/infra/database/drizzle/mappers/drizzle-party-mapper.ts` (+ teste), `http/presenters/party-presenter/index.ts`, `http/campaign.module.ts`.
- e2e: `controllers/create-party/index.controller.e2e-spec.ts`, `controllers/get-party/index.controller.e2e-spec.ts`.
- `test/repositories/in-memory-avatar-catalog.ts`; spec e devlog.

## Como verificar
```
npx vitest run src/domain/campaign/application/use-cases/create-party src/infra/database/drizzle/mappers/drizzle-party-mapper.test.ts
CONTENT_DIR=test/fixtures/content npm run test:e2e -- src/infra/http/controllers/create-party src/infra/http/controllers/get-party src/infra/http/controllers/list-avatars src/infra/http/controllers/list-parties
```

## Checks (2026-12-01)
- domain-guard, typecheck, eslint, format:check e build: OK.
- Unitários (`src/domain/campaign`, mappers, presenters): 1144 passando; 17 falhas **anteriores** (iguais no `main`): saves antigos dos testes do mapper com as chaves `aiSimulation*`/`aiTarget*` que o schema estrito recusa, e REQ-56 de `take-party-action`.
- E2E: 50/50 com `CONTENT_DIR=test/fixtures/content`. Sem a variável, o e2e herda o `CONTENT_DIR` do `.env`/`.env.test` do autor (o setup usa `??=`) e falham os cenários que dependem da fixture, inclusive o da T-129.

## Ponte com o frontend
Nenhuma ainda (FE valida a FEAT-34 inteira na T-132).

## Commit sugerido
`feat/avatar in party`
