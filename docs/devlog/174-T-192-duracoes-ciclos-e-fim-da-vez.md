# 174 — `forCombatCycles` e `untilOwnCombatTurnEnd` em efeito de habilidade

- **Data** 2026-12-06 · **T-192 (FE)** · **FEAT-37** · **REQ-194** · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND do devlog 245 do frontend, seção «Próximo recorte da T-192: outras durações de combate (2026-12-06)». Retoma os devlogs [172](172-T-192-duracao-forowncombatturns.md) e [173](173-T-192-forowncombatturns-todos-modificadores.md).

## Objetivo
Provar no domínio, em combate solo, o efeito de habilidade de arma (alvo próprio, sem custo e sem gatilho, `modifierFlat` +2, marca `buff`) com as durações `forCombatCycles` (`cycles` 2) e `untilOwnCombatTurnEnd`.

## O que foi feito
Em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`, bloco «REQ-194: efeito de habilidade com forOwnCombatTurns», a arena passou a receber a duração (padrão `forOwnCombatTurns` 2, os testes anteriores não mudaram). Novos testes:

1. `REQ-194: forCombatCycles 2 — cria o status com remaining 2, mantém +2 no 1º ciclo e expira no fim do 2º`: status `buff` com `remaining` 2 e Ataque base + 2; após o 1º `endCombatTurn` o ciclo avança 1, `remaining` 1 e base + 2; após o 2º, o ciclo avança de novo, sem status, Ataque na base, combate aberto.
2. `REQ-194: untilOwnCombatTurnEnd — cria o status sem remaining e expira no fim da vez própria`: status `buff` com `remaining` nulo e base + 2; após o `endCombatTurn`, sem status, Ataque na base, combate aberto.
3. `REQ-194: $kind — o status some no fim do combate encerrado antes da expiração` (`it.each` nas duas durações): vitória no ataque logo após o uso remove o status.

Código de produção sem mudança. Nada divergiu do esperado no devlog 245 do frontend.

**Observação.** No combate solo com um inimigo, cada `endCombatTurn` do jogador fecha também o ciclo (o turno do inimigo é automático), por isso o teste confere o número do ciclo a cada passo. Com mais participantes, o desconto de `forCombatCycles` acontece só quando o ciclo inteiro termina (`combat/index.ts`, `advanced.cycle !== current.cycle`). Os limites de cálculo do devlog 173 (Pico, percentuais, piso zero) valem igualmente.

## Verificação
- `npx vitest run …/random-event.test.ts`: 89/89 aprovados (12 no bloco REQ-194).
- `npx tsc --noEmit`, ESLint e Prettier: sem erros.
- Nenhum cenário HTTP nem Docker. Horas da sessão `null`.

## Ponte com o frontend
A prova volta ao frontend como `/retorno-backend`.

## Commit sugerido
`test/prove combat cycles and own turn end ability durations (t-192)`
