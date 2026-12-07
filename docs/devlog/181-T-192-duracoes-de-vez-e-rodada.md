# 181 — Durações de vez e de rodada em efeito de habilidade

- **Data** 2026-12-07 · **T-192 (FE)** · **REQ-194** · README §13.4 · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND — FEAT-37, devlog 245 do FE, seção «Próximo recorte da T-192: durações de vez e de rodada (2026-12-07)».

## Objetivo
Provar no domínio `untilEndOfTurn`, `untilStartOfNextTurn`, `untilEndOfRound`, `forOwnTurns` (`turns: 2`) e `forRounds` (`rounds: 2`) criados por `useAbility` em combate solo (arma de alvo próprio, `modifierFlat` +2 em `attack`, marca `buff`), sem mudar código de produção.

## Passos
Só testes, em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`, bloco REQ-194, `describe('de vez e de rodada (…)')`, 25 casos:
1. (5) `useAbility` cria o status com a marca e `remaining` 2 (`forOwnTurns`, `forRounds`) ou nulo, com Ataque base + 2. O fim do turno de combate e do ciclo mantêm o status e o bônus.
2. (5) A vitória mantém o status e o +2 aparece no cálculo fora do combate (o mesmo do presenter).
3. (5) Fuga e limite de ciclos mantêm o status.
4. (3) Em solo, o `endTurn` depois do combate avança a rodada (`turn.round` + 1) e remove `untilEndOfTurn`, `untilStartOfNextTurn` e `untilEndOfRound`. O Ataque fora do combate volta à base.
5. (2) `forOwnTurns` 2 e `forRounds` 2: o 1º `endTurn` (o da vez do uso) deixa `remaining` 1 com o +2; o 2º remove o status.
6. (5) A derrota solo remove as cinco durações (ver ponto 3 abaixo).

## Respostas aos pontos do FE
1. **A vez e a rodada do uso contam.** O comportamento é do código (`statusAfterTurn` desconta no fim de cada vez e de cada rodada, inclusive a do uso). Nenhum registro diz que isso foi feito de propósito: README §13.4, Apêndice B, spec e contrato não tratam um efeito criado no meio da vez. É a mesma situação de `forCombats` (devlog 179), em que o autor decidiu «contando este». **Decisão do autor (2026-12-07): manter.** O texto do modal diz «contando esta» (vez) e «contando esta rodada».
2. **Em solo, a rodada avança a cada `endTurn`.** `advanceTurn` calcula a próxima posição em `turnOrder`; com um membro, ela volta a 0 e `round` sobe 1. Por isso, em solo, `untilEndOfTurn`, `untilStartOfNextTurn` e `untilEndOfRound` saem no mesmo `endTurn`, e `forOwnTurns` e `forRounds` se comportam igual.
3. **Derrota.** O fim do combate não toca nessas durações. Mas o nocaute solo (`respawn`) encerra a vez e passa mais `soloKnockoutWaitRounds` rodadas (padrão 1). São duas viradas de vez já no `endCombatTurn` da derrota (`turn.round` + 2), e as cinco durações saem ali, inclusive `forOwnTurns` 2 e `forRounds` 2. Com `soloKnockoutWaitRounds` 0, `forOwnTurns`/`forRounds` 2 ficariam com `remaining` 1 (não testado).
4. **Exposição.** `members[].player.statuses` expõe o status com `remaining` (2 → 1; nulo nas demais) entre o fim do combate e o `endTurn`, e `effectiveModifiers` fora do combate inclui o bônus (casos 2 e 5).

## Verificação
- `npx vitest run …/random-event.test.ts`: 158 aprovados (25 novos).
- `tsc --noEmit`, ESLint e Prettier no arquivo: OK. Sem HTTP nem Docker.

## Ponte com o frontend
As cinco durações têm evidência de execução em combate solo. Liberadas para o modal, com «contando esta» em `forOwnTurns` e `forRounds`. Commit dos testes: `524b159`. Em solo, a validação real não distingue `untilEndOfTurn`, `untilStartOfNextTurn` e `untilEndOfRound`.

## Commit sugerido
`test/prove turn and round ability durations (t-192)`
