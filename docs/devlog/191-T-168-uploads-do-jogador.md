# 191 — Uploads do jogador

- **Data** 2026-12-08 · **T-168** · **REQ-233**, **REQ-234**, **D-186**, **D-193** · README §27 · spec 1.68 · CONTRATO v1.77 (FEAT-39 `acordado`) · status: aprovado pelo spec-reviewer

## Objetivo
O jogador envia avatar (`POST /player/avatars`) e fundo do mapa (`POST /player/map-backgrounds`); `GET /player/map-backgrounds` lista as capas das coleções (mais recente primeiro) e depois os envios; `GET /catalog/avatars` traz a galeria e os avatares enviados com `origin`/`ownerId`; o avatar enviado vale no `POST /parties` e protege o asset. Nenhuma dessas rotas depende do laboratório.

## Decisões (D-193)
- Casos de uso novos (`upload-player-image`, `list-catalog-avatars`, `list-map-backgrounds`) sobre a porta `PlayerUploadsRepository`; o `ListAvatarsUseCase` do Editor segue só com a galeria.
- `player_uploads` ganha `seq` (identity) para a ordem de envio.
- Cada POST gera um registro; toda imagem enviada conta como `inContent` (e avatar enviado em save, também `inSave`).
- Editor: `AvatarOption` da galeria passa a trazer `origin: 'gallery'` e `ownerId: null` (e2e de create/replace/list ajustados à forma do contrato).
- O filtro de exceções traduz 413/400 de upload também nas rotas `/player/*`.

## Passos e comandos
Red primeiro (testes de domínio e e2e), depois:
- `npx drizzle-kit generate --name player_uploads` → `0005_player_uploads.sql`.
- `npm test -- src/domain/catalog src/domain/campaign/application/use-cases/create-party src/infra/assets`
- `CONTENT_DIR=test/fixtures/content npm run test:e2e -- src/infra/http/controllers/create-player-avatar src/infra/http/controllers/create-map-background src/infra/http/controllers/list-map-backgrounds src/infra/database`

## Arquivos
- Domínio: `repositories/player-uploads-repository`, `use-cases/upload-player-image`, `list-catalog-avatars`, `list-map-backgrounds`, `create-party` (avatarIds).
- Infra: `schema/player-uploads.ts`, migração `0005`, `drizzle-player-uploads-repository.ts`, `database.module.ts`, `content.module.ts`, `http.module.ts`, `campaign.module.ts`, 3 controllers e `map-background-presenter`, `avatar-presenter`, `content-asset-usage.ts`, `all-exceptions-filter`.
- Testes: unitários dos 3 casos de uso, `create-party`, `content-asset-usage`; e2e dos 3 controllers (um sem laboratório) e do repositório Drizzle.

## Como verificar
Com o backend no ar: `curl -s -F file=@test/fixtures/assets/red-4x2.png http://localhost:3333/player/avatars` → 201 `{ "origin": "uploaded", "ownerId": null, ... }`; `curl -s http://localhost:3333/catalog/avatars` traz o enviado no fim.

## Problemas
- O e2e só usa a fixture se `CONTENT_DIR` não estiver definido no ambiente (o `.env` local aponta para outra pasta): rodar com `CONTENT_DIR=test/fixtures/content`. Preexistente.
- `REQ-31` (create-party e2e) falha por `paymentRestrictions` (preexistente, T-163).
- `file-content-store.test.ts` (4) e `load-content.test.ts` (1) falham porque a fixture versionada tem as coleções `123teste` e `xxx-123` (2026-12-01). Preexistente.
- Rodar vários e2e ao mesmo tempo que outro processo mexe no repositório gerou "Vitest failed to find the runner"; repetir sozinho passa.

## Checks
Tipos, guarda do domínio, prettier, ESLint (arquivos tocados) e build OK. Unitários relacionados 676/676; e2e dos controllers e do Drizzle afetados verdes.

## Ponte com o frontend
Sem aviso: o lado BE da FEAT-39 fecha na T-169 (preferências).

## Commit sugerido
`feat/player uploads (t-168)`
