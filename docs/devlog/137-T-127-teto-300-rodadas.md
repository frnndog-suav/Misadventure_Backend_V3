# 137 — T-127: teto 300 de `aiSimulationMaxRounds`

- **ID** — T-127 · **Data** — 2026-11-30 · **Status** — aguardando revisão · **Spec** — v1.28 · **Contrato** — v1.31 (FEAT-24 `acordado`, sem mudança nesta etapa)

## Objetivo
Aplicar o teto de 300 rodadas acordado no CONTRATO v1.31 (D-159, D-165 d), porque a T-126 não atingiu 60 s com o teto 1000.

## Decisões
- Limite `aiSimulationMaxRounds` 1–300 em `src/domain/lab/enterprise/value-objects/game-config/defaults.ts`. Padrão 200 sem mudança.
- Valor já salvo acima de 300: volta ao padrão 200 na leitura (decisão do autor, 2026-11-30). Não precisou de código, porque `DrizzleGameConfigMapper.toDomain` já trata qualquer valor fora dos limites assim (REQ-09). Um teste novo cobre o caso.
- Regressão da T-126: os casos de teto 1000 viraram teto 300, e `test/fixtures/simulation/golden.json` foi regenerado (`UPDATE_GOLDEN=1`). Os casos de 200 rodadas ficaram idênticos aos anteriores. Nos casos de teto 300, todas as execuções foram até o teto com 0 nocautes, o mesmo comportamento dos relatórios de teto 1000.

## Arquivos
- `defaults.ts` (limite), `game-config/index.test.ts` (limite e borda 301), `drizzle-game-config-mapper.test.ts` (1000 salvo → 200; 300 mantido), `run-ai-simulation/index.controller.e2e-spec.ts` (limites; PATCH 301 → 400 `outOfRange`; 300 aceito), `ai-simulation-regression.test.ts` e `golden.json`.

## Verificação
```
cd D:/Github/Misadventure_Backend_V3
npx vitest run src/domain/lab/enterprise/value-objects/game-config/index.test.ts src/infra/database/drizzle/mappers/drizzle-game-config-mapper.test.ts src/infra/http/ai-simulation-regression.test.ts
npm run test:e2e -- src/infra/http/controllers/run-ai-simulation src/infra/http/controllers/get-lab-config src/infra/http/controllers/update-lab-config
```
Resultado: unitários 47/47 e regressão 1/1 verdes; e2e 28/28 verdes. Guarda do domínio, typecheck, formatação e build OK.

## Problemas
- `npm run lint`: 75 erros que já existiam, em `src/domain/campaign/enterprise/ai-turn/index.ts` e `test/prepare-feat-13.cjs`, `test/prepare-feat-14.cjs`, `test/prepare-feat-33.cjs`. Os arquivos desta tarefa passam no lint.
- `npm run format` reformatou 8 arquivos fora da tarefa. Não foram revertidos (a reversão foi negada pela permissão); o autor decide se descarta.

## Commit sugerido
`feat/ai simulation rounds cap 300 (t-127)`
