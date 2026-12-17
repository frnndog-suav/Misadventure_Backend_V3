# 212 — T-201: Amplificar — formas, Preparar, montaria e IA (FEAT-42)

2026-12-17 · concluída · Spec 1.86 · Contrato 1.104 (FEAT-42 `acordado`) · Horas ___

## Objetivo

Completar o Amplificar (REQ-251, REQ-255, REQ-256; D-202): Canalizada só no uso que completa as cargas, Contínua na ativação, `prepare` `useAbility` e `usableAbilities`, habilidade da montaria e ajudante de IA com `units: 0`.

## Decisões

Spec D-206: `releasesCharges` compartilhado entre opção e cobrança; Contínua já funcionava (só testada); Preparar reusa parser e cobrança do combate; IA envia `amplify: { units: 0 }` explícito; e2e sem IA nem montaria em combate (cobertos nos unitários).

## Arquivos

- Alterados: `party-action/index.ts` (`amplify` em `prepare` `useAbility`), `combat/index.ts` (`releasesCharges`), `entities/party/index.ts` (`useCombatAbility`, `abilityOptions`, `useAdventureAbility`), `ai-turn/index.ts`.
- Testes novos: `take-party-action/amplify-forms.test.ts` (18), `party-action/amplify-prepare.test.ts` (9), `ai-turn/amplify.test.ts` (1), `index.amplify-forms.controller.e2e-spec.ts` (11).

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run src/domain/campaign/application/use-cases/take-party-action/amplify-forms.test.ts src/domain/campaign/enterprise/party-action/amplify-prepare.test.ts src/domain/campaign/enterprise/ai-turn/amplify.test.ts
CONTENT_DIR=test/fixtures/content npm run test:e2e -- src/infra/http/controllers/take-party-action/index.amplify-forms.controller.e2e-spec.ts
```

Esperado: 28 unitários e 11 e2e verdes (e2e precisa do Postgres do Docker).

## Problemas

- Falha de e2e anterior à tarefa: `effects` REQ-100. Lint: `_cost` em `ai-turn/index.ts:304`, anterior.
- Efeitos de teste com `makeEffect` precisam de `cost: []` (o padrão é `consumeSelf`).

## Checks

`npm test`: 201 arquivos, 2.657 testes verdes. `typecheck`, `format:check`, `domain-guard` e `build` limpos. spec-reviewer: aprovado, sem bloqueantes.

## Ponte com o frontend

Nenhuma ainda: a FEAT-42 fecha o lado backend na T-202.

Commit sugerido `feat/amplify forms, prepare, mount and ai (feat-42 t-201)`
