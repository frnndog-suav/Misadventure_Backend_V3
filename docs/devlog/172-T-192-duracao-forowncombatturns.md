# 172 — Duração `forOwnCombatTurns` em efeito de habilidade

- **Data** 2026-12-06 · **T-192 (FE)** · **FEAT-37** · **REQ-194** · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND do devlog 245 do frontend, seção «Próximo recorte da T-192 (2026-12-06)».

## Objetivo
Provar que o backend aplica e encerra um efeito de habilidade com `forOwnCombatTurns`, antes de o Editor oferecer essa duração (REQ-194). Até aqui só os testes de schema e do mapper usavam essa duração.

## O que foi feito
Foram acrescentados dois testes de domínio em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`, no bloco «REQ-194: efeito de habilidade com forOwnCombatTurns». O código de produção não mudou.

Cenário: combate solo com uma arma que tem uma habilidade `targeted`, alvo `self`, usada em combate. Ela tem um efeito sem custo e sem gatilho: `modifierFlat` +2 em `attack`, duração `{ kind: 'forOwnCombatTurns', turns: 2 }`, marca `buff`. O inimigo tem Ataque, Defesa e Celeridade 0.

1. Depois de `useAbility`, o jogador tem um status com `mark: 'buff'` e `remaining: 2`. `combatPlayerModifiers().attack` vale a base + 2.
2. Depois do 1º `endCombatTurn`, `remaining` vale 1 e o Ataque continua base + 2.
3. Depois do 2º `endCombatTurn`, o status some e o Ataque volta à base. O combate continua aberto.
4. Num inimigo com 1 PV, o `combatAttack` vence o combate com o status ainda em `remaining: 2`, e o fechamento remove o status (`combatStatusesAfterEnd`).

## Projeção (CONTRATO v1.67)
`PlayerState.statuses` traz `mark`, `duration` e `remaining` (FEAT-06/07/08/09/10/32). `PlayerState.effectiveModifiers` soma os status. No combate, o presenter usa `party.combatPlayerModifiers`, o mesmo cálculo que os testes conferem. Não é preciso mudar o contrato.

## Verificação
- `npx vitest run src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`: 79/79 aprovados, entre eles os 2 testes REQ-194.
- `npm run typecheck`, ESLint e Prettier no arquivo: sem erros.
- Nenhum cenário HTTP nem Docker. Horas da sessão `null`.

## Ponte com o frontend
A prova volta ao frontend como `/retorno-backend`. A autoria guiada continua sob responsabilidade da T-192 no frontend.
