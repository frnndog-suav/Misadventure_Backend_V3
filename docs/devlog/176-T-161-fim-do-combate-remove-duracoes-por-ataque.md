# 176 — Fim do combate remove as durações por ataque e dano

- **Data** 2026-12-06 · **T-161** · **REQ-225** · README §17.2 item 6, B.24 · SPEC v1.54 · CONTRATO v1.67 (sem alteração)
- **Origem** Divergência do devlog [175](175-T-192-duracoes-por-ataque.md): a vitória não removia `untilAttackMissed` nem `untilDamageTaken`. O autor decidiu em B.24.

## Objetivo
Quando o combate termina por vitória, derrota, fuga ou limite de ciclos, remover os status do jogador com duração `untilAttackMade`, `untilAttackMissed` ou `untilDamageTaken`. Com o combate aberto, o consumo continua como antes.

## Passos
1. Testes primeiro em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`, bloco REQ-194:
   - o `arena` ganhou ajustes opcionais `health`, `peak`, `card` (`noEscape`, `escapeThreshold`) e `maxCombatCycles` (via `rewardConfig`). Os testes anteriores não mudaram.
   - 12 casos `REQ-225` (`it.each` nas três durações × vitória, derrota, fuga e limite de ciclos). Derrota, fuga e limite acontecem **sem ataque feito**, então `untilAttackMade` sai sem ter sido consumido.
   - A fuga precisa de Pico > 0 (`escapeForbidden` com Pico 0), por isso `peak: 10`.
   - Red: `npx vitest run …/random-event.test.ts -t "REQ-225"` → 10 falhas (status restante). Os 2 que passam já eram consumidos (`untilAttackMade` na vitória, `untilDamageTaken` na derrota por dano).
2. Green: `combatStatusesAfterEnd` (`src/domain/campaign/enterprise/player-status/index.ts`) remove as três durações. Os dois fechamentos de combate (solo e com recrutados, `entities/party/index.ts`) já usam essa função.

## Verificação
- `npx vitest related --run src/domain/campaign/enterprise/player-status/index.ts`: 1147 aprovados e 17 reprovados. As 17 falhas **já existiam antes desta etapa** (conferido com `git stash`): 16 em `drizzle-party-mapper{,.mount}.test.ts` (saves legados «regrava como v11») e 1 em `take-party-action/index.test.ts` (REQ-56, zona `fixture.gray-harbor` em vez de `fixture.old-mine`). Ficam fora do escopo.
- Guarda do domínio, `npm run typecheck`, `npm run format:check` e `npm run build`: OK.
- `npm run lint`: 119 erros, todos em arquivos que esta etapa não toca (`docs/devlog/fixtures/*.mjs`, `test/prepare-feat-*.cjs`, `ai-turn`). Os dois arquivos alterados passam.
- `npm run format` só trocou o fim de linha (CRLF → LF) em arquivos de terceiros; o `git diff` deles sai vazio.
- Sem HTTP nem Docker: só domínio, sem mudança de contrato nem de formato salvo.

## Ponte com o frontend
Nenhum aviso. O comportamento aparece nos `members[].player.statuses` que já são enviados.

## Commit sugerido
`fix/end combat removes attack and damage durations (t-161)`
