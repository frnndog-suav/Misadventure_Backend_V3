# 282 — T-240 — Domínio do tempo da partida (FEAT-48)

2026-12-26 · Aguardando revisão · SPEC-BACKEND v1.127 · CONTRATO v1.159 (sem mudança) · Horas 0,25 (auto, 18:46–19:53)

## Objetivo

Contar no domínio o tempo da partida por dimensão (REQ-301 a REQ-305, README B.32). Persistência fica na T-241 e rotas, na T-242.

## Decisões (D-229)

- `Party.playTime` é opcional (`elapsedMs`, `markedAt`): ausente vale 0 e sem marca, como nos saves anteriores. A conclusão o remove depois de levar o total para `lastDimensionCompletion.playTimeSeconds`.
- A marca é apagada em `StartSessionUseCase.execute`, fora de `open`. A rota real passa por `PartyAdvanceService`, que só chama `open`: falta apagar ali (T-242).
- Antecipada da T-241 uma linha: `playTimeSeconds` opcional no schema estrito do mapper. Pró: o save com dimensão concluída continua abrindo entre as duas tarefas. Contra: um pedaço da persistência entra antes. O `playTime` do save ainda não é gravado no banco.
- `playTimeSeconds` ausente = conclusão anterior à FEAT-48. A saída sempre com `null` é do presenter (T-242).

## Arquivos

- Criados: `src/domain/campaign/enterprise/play-time/`, `use-cases/record-play-time/`, `use-cases/acknowledge-dimension-completion/` e `use-cases/_errors/play-time-invalid-error.ts` (em `src/domain/campaign/application/`).
- Alterados: `entities/party/index.ts`, `use-cases/start-session/index.ts`, `drizzle-party-mapper.ts` e `test/repositories/in-memory-parties-repository.ts` (copia `playTime` e `completedDimensions`).
- Testes: os vizinhos dos criados, `end-session`, `start-session`, `take-party-action/random-event.test.ts` (conclusão direta com e sem sucessora, chefe final e vez da IA) e o do mapper.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run src/domain/campaign -t "REQ-30[1-5]"
```

E2E da campanha, com o Postgres no ar:

```bash
cd /d/Github/Misadventure_Backend_V3
CONTENT_DIR=test/fixtures/content npm run test:e2e -- $(grep -rlE "/parties" src --include=*.e2e-spec.ts)
```

## Problemas

- Sem `CONTENT_DIR=test/fixtures/content`, os e2e leem o `CONTENT_DIR=content` do `.env` (conteúdo real) e 33 falham. Os mesmos arquivos falham também no commit `a61c960`. Com a variável, todos passam.
- `revision` parada nos dois POSTs ainda não está provada: o repositório em memória nunca a incrementa (T-241).

## Checks

- Unitários afetados: 1572 passaram, 1 ignorado. E2E da campanha: 405 passaram.
- Typecheck, build e domain-guard sem erros. ESLint e Prettier sem erros nos arquivos da tarefa.
- No projeto inteiro, já existiam 118 erros de ESLint (`test/prepare-feat-13`, `14` e `33` e dois `scenarios.mjs`) e 3 arquivos fora do Prettier. Não corrigidos: fora do escopo.
- `spec-reviewer`: aprovado. A lacuna apontada (conclusão com sucessora) ganhou teste.

## Ponte com o frontend

Nada a levar: contrato sem mudança e rotas ainda não existem.

## Commit sugerido

`feat/play time domain (t-240)`
