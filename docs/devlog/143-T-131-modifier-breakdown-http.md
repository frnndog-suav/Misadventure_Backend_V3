# 143 — T-131: `modifierBreakdown` no HTTP

- **ID** — T-131 · **Data** — 2026-12-01 · **Status** — aguardando revisão · **Contrato** — v1.36 (sem mudança) · **Spec** — v1.34 → v1.35

## Objetivo
Expor `PlayerState.modifierBreakdown` (REQ-204, REQ-205) no `POST /parties`, `GET /parties/:id` e nas respostas de ação, dentro e fora de combate.

## Decisões
- Fora de combate: o presenter monta uma única entrada (`modifierInput`) e a usa em `effectiveModifiers` e `modifierBreakdown` (D-166 c).
- Em combate: `Party.combatPlayerModifierBreakdown(cards, statusSourceName)` reaproveita a entrada de `combatPlayer` (extraída em `combatModifierInput`/`combatEquipment`), com os status condicionais e sem o Poder do golpe, igual a `combatPlayerModifiers`.
- Rótulo do status (D-166 d): nome da carta de origem pelo catálogo. `findPartyCards` passou a carregar `statuses[].sourceCardId` (antes o consumível já gasto não estava no mapa e o rótulo saía como id).
- Snapshot exato do REQ-31 de `create-party` atualizado com `modifierBreakdown`.

## Arquivos
- `src/domain/campaign/enterprise/entities/party/index.ts`
- `src/infra/http/presenters/party-presenter/index.ts`
- e2e: `take-party-action/index.breakdown.controller.e2e-spec.ts` (novo), `take-party-action/index.combat.controller.e2e-spec.ts`, `create-party/index.controller.e2e-spec.ts`
- spec e devlog.

## Como verificar
```
CONTENT_DIR=test/fixtures/content npm run test:e2e -- src/infra/http/controllers/take-party-action/index.breakdown.controller.e2e-spec.ts src/infra/http/controllers/take-party-action/index.combat.controller.e2e-spec.ts src/infra/http/controllers/create-party
```

## Checks (2026-12-01)
- domain-guard, typecheck, eslint e prettier nos arquivos tocados, build: OK.
- E2E afetados: verdes. Suíte e2e inteira com `CONTENT_DIR=test/fixtures/content`: 409 passando, 8 falhas **anteriores** (iguais sem a mudança): saves antigos com as chaves `aiSimulation*`/`aiTarget*` e cenários de `get-card`/`create-card`.
- Unitários afetados: falhas **anteriores** iguais no `main` (mapper com saves antigos; 1 em `take-party-action`).
- `test/fixtures/content/123teste` e `xxx-123` (criadas às 12:44 e 12:54 de hoje, fora do git) quebram testes do catálogo; foram movidas só durante a execução e devolvidas.

## Ponte com o frontend
Nenhuma ainda (T-132).

## Commit sugerido
`feat/modifier breakdown in http`
