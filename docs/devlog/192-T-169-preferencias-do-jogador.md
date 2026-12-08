# 192 — Preferências do jogador

- **Data** 2026-12-08 · **T-169** · **REQ-235**, **D-186**, **D-194** · README §27 · spec 1.69 · CONTRATO v1.77 (FEAT-39 `acordado`) · status: aprovado pelo spec-reviewer

## Objetivo
`GET /player/preferences` e `PUT /player/preferences` (`{ mapBackgroundId: string | null }`): o jogador escolhe o fundo do mapa entre as capas e os fundos enviados (REQ-234); sem escolha vale a capa da coleção mais recente; escolha sumida volta ao padrão; a escolha persiste. Fecha o lado backend da FEAT-39.

## Decisões (D-194)
- Casos de uso `get-player-preferences` e `update-player-preferences` sobre `ListMapBackgroundsUseCase` e a porta `PlayerPreferencesRepository`.
- `player_preferences` (`id`, `owner_id` nulo, `map_background_id`); linha `local` por upsert.
- Forma do corpo conferida no domínio: `notString` / `unknownMapBackground`; inválido não muda nada.
- Escolha sumida: leitura com `mapBackgroundId: null` e a URL do padrão.

## Passos e comandos
Red primeiro (unitários e e2e), depois:
- `npm run db:generate -- --name player_preferences` → `0006_player_preferences.sql`.
- `npx vitest run src/domain/catalog/application/use-cases/get-player-preferences src/domain/catalog/application/use-cases/update-player-preferences`
- `CONTENT_DIR=test/fixtures/content npm run test:e2e -- src/infra/http/controllers/get-player-preferences src/infra/database`

## Arquivos
- Domínio: `repositories/player-preferences-repository`, `use-cases/get-player-preferences`, `use-cases/update-player-preferences`, `_errors/preferences-invalid-error`.
- Infra: `schema/player-preferences.ts`, migração `0006`, `drizzle-player-preferences-repository.ts`, `database.module.ts`, `http.module.ts`, `domain-error-status.ts`, 2 controllers, `player-preferences-presenter`.
- Testes: `test/repositories/in-memory-player-preferences-repository.ts`; unitários dos 2 casos de uso; e2e do controller e do repositório Drizzle.

## Como verificar
Com o backend no ar: `curl -s http://localhost:3333/player/preferences`; `curl -s -X PUT -H 'Content-Type: application/json' -d '{"mapBackgroundId":"nope"}' http://localhost:3333/player/preferences` → 400 `PREFERENCES_INVALID`.

## Problemas
- Preexistentes (iguais aos da T-168): `file-content-store.test.ts` (4) e `load-content.test.ts` (1) por causa da fixture versionada; e2e precisa de `CONTENT_DIR=test/fixtures/content` (com o `.env` local o `list-avatars` falha).
- O e2e do controller restaura a escolha para `null` no fim, porque o banco é compartilhado.

## Checks
Tipos, guarda do domínio, prettier, ESLint (arquivos tocados) e build OK. Unitários novos 17/17; e2e do controller e do Drizzle verdes.

## Ponte com o frontend
**AVISO DE FRONTEND — FEAT-39:** CONTRATO v1.78 (`implementado (BE)`) e ROADMAP v1.53 vão para o frontend; `CONTRACT_VERSION` passou de 1.75 para 1.78 (health e2e ajustado).

## Commit sugerido
`feat/player preferences (t-169)`
