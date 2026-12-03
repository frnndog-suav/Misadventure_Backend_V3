# 152 — T-151: lista do editor com filtros (FEAT-36)

- **ID** — T-151 · **Data** — 2026-12-03 · **Status** — aguardando revisão · **Contrato** — v1.46 (sem mudança) · **Spec** — v1.46 → v1.47

## Objetivo
`GET /lab/content/collections/:collectionId/cards` devolve `EditorCard[]` (REQ-212) e aceita os 8 filtros da mesa (REQ-213): `rarity`, `hasArt`, `zoneType`, `slot`, `itemCategory`, `enemyType`, `enemyCategory`, `classRestriction`.

## Decisões (D-179, já na spec)
- Os filtros são conferidos no caso de uso `list-editor-cards`, que é domínio puro. A razão nova é `unknownFilterValue`, com o texto "Valor de filtro desconhecido." em `src/infra/content/content-messages.ts`.
- A tabela `MESA_FILTERS` guarda `[nome, valores aceitos, predicado]` na ordem do contrato. Essa ordem define a de `details.fields`: primeiro `type`, `status` e `q`, depois os 8 filtros novos.
- Cada filtro olha um campo específico:
  - `zoneType`: só cartas `zone`.
  - `slot`: só `equipment`.
  - `itemCategory`: só `item`.
  - `enemyType` e `enemyCategory`: só `combatEvent` (missões e Carta de Dimensão ficam de fora).
  - `rarity` e `classRestriction`: qualquer carta que tenha o campo. Lista vazia em `classRestriction` não casa.
  - `hasArt`: compara `artAssetId != null`.
- O controller repassa cada parâmetro cru; o caso de uso trata o repetido (que chega como lista) e o vazio como inválidos. O presenter usa `EditorCardPresenter.toHTTP` com `PUBLIC_ASSETS_URL`.
- `TEditorCardSummary` e `toSummaryHTTP` foram removidos porque ficaram sem uso.

## Passos e comandos
1. Testes unitários primeiro (red): `npx vitest run src/domain/catalog/application/use-cases/list-editor-cards`.
2. Implementação: caso de uso, `TContentIssueReason`, mensagem pt-BR, controller e presenter.
3. E2E novo em `index.mesa.controller.e2e-spec.ts`. A coleção `mesa` é criada no teste, a partir de `fixture.blade-of-dusk` e `fixture.howling-wolves`, mais o upload de `test/fixtures/assets/red-4x2.png`. Os e2e de REQ-46 foram ajustados e `lab.module.e2e-spec.ts` ganhou a rota.
4. Rodar os e2e: `npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/list-editor-cards src/infra/http/lab.module.e2e-spec.ts`.

## Arquivos
- `src/domain/catalog/application/use-cases/list-editor-cards/index.ts` e `index.test.ts`
- `src/domain/catalog/enterprise/value-objects/content/index.ts`
- `src/infra/content/content-messages.ts`
- `src/infra/http/controllers/list-editor-cards/index.controller.ts`, `index.controller.e2e-spec.ts` e `index.mesa.controller.e2e-spec.ts` (novo)
- `src/infra/http/presenters/editor-card-presenter/index.ts`
- `src/infra/http/lab.module.e2e-spec.ts`
- `docs/SPEC-BACKEND.md`

## Como verificar
Com o backend no ar: `curl "http://localhost:3333/lab/content/collections/fixture/cards?rarity=rare&slot=weapon"` devolve `EditorCard[]`. `?rarity=mythic` → `400` com "Valor de filtro desconhecido.".

## Problemas
- O manto criado a partir de `fixture.blade-of-dusk` herdava `blocksShield: true`. Uma capa não pode bloquear o escudo, então o POST voltava `400`. O corpo do teste passou a enviar `blocksShield: false`.
- Falhas que já existiam (iguais com `git stash`):
  - 21 testes unitários (leitura de saves antigos, fixture com 30 cartas, REQ-41, REQ-49).
  - 75 erros de lint (scripts `test/*.cjs`).

## Checks
- `domain-guard`: OK.
- `typecheck`: OK.
- Lint dos arquivos tocados: OK.
- `prettier --check` dos arquivos tocados: OK.
- Unitários do caso de uso: 39 passam.
- E2E: 32 passam.
- `build`: OK.
- `spec-reviewer`: aprovado, sem bloqueantes.

## Ponte com o frontend
Sem aviso nesta tarefa. A T-152 marca `implementado (BE)` pelo `/contrato FEAT-36`. Ao fazer isso, atualizar também a tabela da FEAT-31 (`EditorCardSummary[]` → `EditorCard[]`), como sugeriu a revisão.

## Commit sugerido
`feat/t-151 editor card list with mesa filters`
