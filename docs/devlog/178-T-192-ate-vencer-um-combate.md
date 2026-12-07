# 178 — untilCombatWon em efeito de habilidade

- **Data** 2026-12-07 · **T-192 (FE)** · **REQ-194** · README §13.4 · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND — FEAT-37, devlog 245 do FE, seção «Próximo recorte da T-192: até vencer um combate».

## Objetivo
Provar no domínio a duração `untilCombatWon` num efeito de habilidade (arma de alvo próprio, `modifierFlat` +2 em `attack`, marca `buff`), sem mudar código de produção.

## Passos
Só testes, em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`, bloco REQ-194, `describe('untilCombatWon')`:
- o `arena` ganhou `actionPoints` e `combatCopies` opcionais (dois combates seguidos) e o ajudante `outside()`, que calcula o modificador fora de combate com `effectiveModifiers`, a mesma função que o presenter usa sem combate aberto;
- 5 casos:
  1. `useAbility` cria o status com a marca e `remaining: null`, Ataque base + 2; dois `endCombatTurn` (dois ciclos) mantêm status e bônus;
  2. a vitória remove o status;
  3. a fuga mantém o status; fora do combate o Ataque efetivo continua com o bônus; no combate seguinte o bônus vale, e a vitória nele remove o status (o Ataque fora volta à base);
  4. a derrota mantém o status;
  5. o limite de ciclos mantém o status.

## Respostas às perguntas do FE
- **O bônus aparece em `effectiveModifiers` fora do combate?** Sim. Sem combate, o presenter calcula `effectiveModifiers(modifierInput)` com `statuses: player.statuses`, e o status `modifierFlat` entra no cálculo (README 7.4). Coberto pelo caso 3.
- **`members[].player.statuses` expõe o status entre combates?** Sim. O presenter envia `statuses: player.statuses` sem filtro; o status fica no estado do jogador entre os combates (casos 3, 4 e 5).

## Verificação
- `npx vitest run …/random-event.test.ts`: 111 aprovados (5 novos).
- Guarda do domínio e `npm run typecheck`: OK. Prettier e ESLint no arquivo: OK.
- Sem HTTP nem Docker.

## Ponte com o frontend
`untilCombatWon` liberada para o modal. No combate em grupo, a vitória remove o status também de quem terminou caído (registrado pelo FE, sem pedido de mudança).

## Commit sugerido
`test/prove until combat won ability duration (t-192)`
