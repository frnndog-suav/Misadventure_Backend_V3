# 213 — T-202: Verificação e entrega da FEAT-42

2026-12-17 · concluída · Spec 1.87 · Contrato 1.105 (FEAT-42 `implementado (BE)`) · Horas ___

## Objetivo

Conferir os cenários do contrato da FEAT-42 contra a API real, com um preparador reproduzível, e marcar a FEAT `implementado (BE)`.

## Decisões

- Quatro campanhas no preparador: `opcao-e-recusas` (Opção, Recusas e Formato; nada é cobrado), `amplificado`, `sem-amplificar` e `sem-amplify` (`fixture.plain-axe`, para `notAmplifiable`). Mesmo estado dos e2e da T-200: inimigo de 200 de vida, `rngState [0,0,0,10]`, `actionPointsPerTurn: 1`.
- `fixture.plain-axe` e o inimigo de 200 de vida existem só na cópia temporária do conteúdo; as fixtures não mudam.
- Cenário Editor: coberto pelo e2e `import-collection/batch.e2e-spec.ts` (T-199), sem `curl`.
- `CONTRACT_VERSION` estava em 1.99 e foi para 1.105.

## Arquivos

- Novo: `test/prepare-feat-42.cjs`.
- Alterados: `src/infra/http/contract-version.ts`, `health/index.controller.e2e-spec.ts`, `docs/CONTRATO.md` (1.105), `docs/ROADMAP.md` (1.70), `docs/SPEC-BACKEND.md` (1.87).

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
export CONTENT_DIR="$(node test/prepare-feat-42.cjs content)"
LAB_ENABLED=true npm run start:dev
# outro terminal
cd /d/Github/Misadventure_Backend_V3
node test/prepare-feat-42.cjs campaigns
```

Resultados de 2026-12-17: Opção `maxUnits 3`, `payableUnits 2`, `eligibleCopyIds ["hand-1","hand-2"]`. Amplificado: 200, Vigor 8, mão `[D]`, 2 no descarte, `amplifiedUnits 2`, dano 24. Sem Amplificar: 200, Vigor 8, mão intacta, `amplifiedUnits 0`, dano 15. Recusas: 409 com `amplifyUnitsExceeded`, `notEnoughAmplifyCost`, `paymentInvalid` (duas vezes) e `notAmplifiable`; depois delas, Vigor 10, mão intacta e RNG sem mudança. Formato: 400 `ACTION_INVALID` com `amplify.units` `notNonNegativeInteger`.

## Problemas

Nenhum novo.

## Checks

`typecheck`, `domain-guard`, `format` e ESLint dos arquivos da tarefa limpos. E2E do `/health` verde.

## Ponte com o frontend

AVISO DE FRONTEND da FEAT-42: CONTRATO v1.105 e ROADMAP v1.70, validação com as campanhas do preparador.

Commit sugerido `chore/feat-42 backend verification (t-202)`
