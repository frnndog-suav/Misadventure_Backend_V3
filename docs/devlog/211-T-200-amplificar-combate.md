# 211 — T-200: Amplificar no combate (FEAT-42)

2026-12-17 · concluída · Spec 1.85 · Contrato 1.104 (FEAT-42 `acordado`) · Horas ___

## Objetivo

Fazer o Amplificar funcionar no `useAbility` de combate (REQ-251 a REQ-254): parser de `amplify`, projeção `amplify` em `CombatState.abilities`, conferências na ordem do contrato, cobrança das unidades em segunda passada, Poder e efeitos por unidade e `amplifiedUnits` no evento. Canalizada, Contínua, Preparar, montaria e IA ficam na T-201.

## Decisões

Spec D-205: `payableUnits` simula custo normal e N unidades numa só chamada de `payAbility` (backtracking das cópias); `notEnoughAmplifyCost` usa o `payableUnits` do jogador antes do custo normal; `unitPaymentCosts` usa as cópias elegíveis antes de qualquer pagamento; `amplifiedAbility` soma Poder e repete `effectsPerUnit`; o parser só existe no combate nesta tarefa; `combatAbilityUsed` de inimigo leva `amplifiedUnits: 0`. D-200 (a, b, c) e D-201 aplicadas como planejado.

## Arquivos

- Alterados: `party-action/index.ts` (`TAbilityAmplifyRequest`, `readAmplify`, prefixo em `readEventPayment`), `combat/payment.ts` (`payAbilityAmplified`, `describeAmplify`, `TAmplifyRefusal`), `combat/abilities.ts` (`amplifiedAbility`), `combat/index.ts` (`amplifiedUnits`, tipo de recusa), `entities/party/index.ts` (`useCombatAbility`, `abilityOptions`), `_errors/action-not-allowed-error.ts` (três motivos novos).
- Testes novos: `party-action/amplify.test.ts` (17), `take-party-action/amplify.test.ts` (36), `index.amplify.controller.e2e-spec.ts` (14). Revisão do spec-reviewer: `amplifiedAbility` não amplifica acima de `maxUnits` (recusa sem alocar) e e2e de `notAmplifiable`.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run src/domain/campaign/enterprise/party-action/amplify.test.ts src/domain/campaign/application/use-cases/take-party-action/amplify.test.ts
CONTENT_DIR=test/fixtures/content npm run test:e2e -- src/infra/http/controllers/take-party-action/index.amplify.controller.e2e-spec.ts
```

Esperado: 53 unitários e 14 e2e verdes. O e2e precisa do Postgres do Docker no ar.

## Problemas

- Falhas de e2e anteriores à tarefa (iguais sem as mudanças): `create-party` REQ-31 e `effects` REQ-100.
- `npm run lint` acusa `_cost` não usado em `ai-turn/index.ts:302`, anterior à tarefa.
- O Python não existe nesta máquina; as edições em lote usaram scripts Node.

## Checks

`npm test`: 198 arquivos, 2.629 testes verdes. `typecheck`, `format:check` e `domain-guard` limpos. Lint limpo nos arquivos da tarefa.

## Ponte com o frontend

Nenhuma ainda: a FEAT-42 só fecha o lado backend na T-202.

Commit sugerido `feat/amplify in combat (feat-42 t-200)`
