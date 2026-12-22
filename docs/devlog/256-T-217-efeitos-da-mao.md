# 256 — T-217 — Efeitos ativáveis das cartas Aprimoradas da mão

2026-12-22 · concluída · Spec 1.105 · Contrato 1.131 · Horas no registro de tempo

## Objetivo

Aditivo FEAT-11 "Efeitos ativáveis das cartas da mão" (CONTRATO v1.130, REQ-276, D-220): `activatableEffects` passa a listar os efeitos ativáveis das cartas de atributo Aprimoradas da mão (`source: "hand"`), e `prepare`/`activate` passa a ativá-los. A cópia ativada vai para a pilha de descarte de atributos.

## Decisões

- D-220 b: uma cópia sai da mão **antes** do pagamento (`withoutHandCopy`), na lista e na ativação. A regra de pagamento que já existia impede, sozinha, a cópia de pagar o próprio custo, e as outras cópias continuam podendo pagar. A cópia vai ao fim de `discard`, depois das cartas pagas.
- D-220 g: `sourceOf` escolhe a fonte de um jeito só, na lista e na ativação: montaria, item/equipamento ou atributo na mão. Carta da mão que não é `enhanced` → `notActivatable` (REQ-276.3), inclusive a Básica.
- Recusa de pagamento com carta bloqueada por `restrictPayment` devolve `paymentRestricted` (regra existente), não `paymentInvalid`. O teste foi corrigido, porque o erro estava nele.
- D-220 f (desvio): as cartas de teste ficaram na cópia temporária do conteúdo do e2e, e não em `test/fixtures/content`. Foram validadas com `validate:content` numa cópia da fixture.
- Sem evento novo, sem mudança de save, sem migração e sem mudança em `src/infra` de produção (o presenter já usa o tipo do domínio).

## Passos

1. Testes primeiro: unitários de lista (`activatable-effects/index.test.ts`) e de ativação (`entities/party/activate.test.ts`). Eles falharam pelos motivos certos (lista sem a mão, `notOwned`).
2. Implementação em `activatable-effects/index.ts`.
3. Revisão do `spec-reviewer`, com os ajustes aplicados: teste do presenter com outro membro (`[]`), `savedAt`/`rngState` nas recusas, caso `notActivatableYet` e a extração de `sourceOf`.
4. E2E `index.hand-effects.controller.e2e-spec.ts`, um `it` por cenário do contrato: rodado pelo autor com o Docker ligado, 9 testes verdes.
5. `/contrato`: aditivo `implementado (BE)` (CONTRATO v1.131, ROADMAP v1.94); `contract-version.ts` e o e2e do health de 1.127 para 1.131.

## Arquivos

`src/domain/campaign/enterprise/activatable-effects/index.ts` (+ `index.test.ts`), `src/domain/campaign/enterprise/entities/party/activate.test.ts`, `src/infra/http/presenters/party-presenter/hand-effects.test.ts`, `src/infra/http/controllers/take-party-action/index.hand-effects.controller.e2e-spec.ts`, `docs/SPEC-BACKEND.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`, `src/infra/http/contract-version.ts`, `src/infra/http/controllers/health/index.controller.e2e-spec.ts`

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest related --run --pool=vmForks src/domain/campaign/enterprise/activatable-effects/index.ts
npm run test:e2e -- --pool=vmForks src/infra/http/controllers/take-party-action/index.hand-effects.controller.e2e-spec.ts
```

Resultado: 88 arquivos e 1457 testes unitários verdes; presenters 43 verdes; typecheck limpo; domain-guard OK; lint e Prettier limpos nos arquivos da tarefa. E2E: 9 testes verdes.

## Problemas

- Com Node 26.13.1, o Vitest só roda com `--pool=vmForks` (devlog 146).
- `npm run lint` (119 erros) e `format:check` de `content/base/class.json` já falhavam antes da tarefa (conferido com `git stash`).

## Ponte com o frontend

CONTRATO v1.131 `implementado (BE)`; ROADMAP v1.94. O frontend valida contra o backend real (T-315).

## Commit sugerido

`feat/activate enhanced hand card effects (t-217)`
