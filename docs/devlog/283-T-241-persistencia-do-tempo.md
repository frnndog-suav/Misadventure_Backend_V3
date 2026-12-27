# 283 — T-241 — Persistência do tempo da partida (FEAT-48)

2026-12-26 · Aguardando revisão · SPEC-BACKEND v1.128 · CONTRATO v1.159 (sem mudança) · Horas 0,25 (auto, 19:54–20:02)

## Objetivo

Gravar no PostgreSQL o tempo da partida (T-240), sem subir a `revision` por causa dele, apagar o tempo dos recibos e recuperar o histórico legado na lista (REQ-300, REQ-303 a REQ-305). Rotas ficam na T-242.

## Decisões (D-229, D-230)

- `playTime` é um campo opcional do JSON do save, aceito da v11 em diante. Sem migração e sem subir a versão (D-229 b).
- A `revision` e o save de comparação passam a acompanhar cada gravação dentro da mesma transação (D-229 g). Sem isso, gravar só o tempo depois de outra mudança devolveria a `revision` anterior. Nenhum código atual grava duas vezes; é proteção contra a regra nova.
- Os recibos são limpos por um `update` só, restrito ao grupo e aos recibos com `playTimeSeconds` numérico. Recibo pendente ou sem conclusão não é tocado.
- `findById`, `withLockedParty` e `findAll` usam o mesmo `restore`, com uma consulta de histórico para todos os saves que precisarem. Sem save legado, não há consulta extra.

## Arquivos

- Alterados: `src/infra/database/drizzle/mappers/drizzle-party-mapper.ts` e `src/infra/database/drizzle/repositories/drizzle-parties-repository.ts`.
- Testes: os vizinhos dos dois (`.test.ts` e `.e2e-spec.ts`).

## Como verificar

Com o Postgres no ar:

```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run src/infra/database/drizzle/mappers/drizzle-party-mapper.test.ts -t "REQ-301"
CONTENT_DIR=test/fixtures/content npm run test:e2e -- drizzle-parties-repository -t "FEAT-48" --reporter=verbose
CONTENT_DIR=test/fixtures/content npm run test:e2e -- drizzle-parties-repository -t "inexistente" --reporter=verbose
```

Esperado: 3, 7 e 2 testes passando. O último é o caso de erro: gravar um grupo inexistente lança e não grava nada.

## Problemas

- Com os checks estáticos, os unitários e os 45 arquivos e2e rodando ao mesmo tempo, 3 testes e2e passaram de 5 s e falharam (`index.amplify`, `index.effects` e `ai-advance`). Sozinhos, os três arquivos passam (53 testes). Rode os e2e sem outra carga.
- No Git Bash, o Vitest às vezes falha com "failed to find the runner" e "no tests"; repetir resolve, como nos devlogs 191 e 239. Uma execução e a consulta ao Docker também travaram uma vez, sem causa identificada; depois o Docker respondeu normalmente.

## Checks

- Unitários afetados: 174 passaram. E2E da campanha: 412 testes, 409 na primeira execução e os 3 restantes ao repetir os arquivos.
- Domain-guard, typecheck, ESLint em `src/` e build sem erros. Prettier: só `dimension-completion.controller.e2e-spec.ts` fora do formato, já antes desta tarefa.
- Só infra: `git diff` revisado contra a spec e o contrato, sem `spec-reviewer`.

## Ponte com o frontend

Nada a levar: contrato sem mudança e rotas ainda não existem.

## Commit sugerido

`feat/play time persistence (t-241)`
