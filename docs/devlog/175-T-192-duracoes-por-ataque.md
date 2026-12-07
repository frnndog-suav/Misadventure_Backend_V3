# 175 — `untilAttackMade`, `untilAttackMissed` e `untilDamageTaken` em efeito de habilidade

- **Data** 2026-12-06 · **T-192 (FE)** · **FEAT-37** · **REQ-194** · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND do devlog 245 do frontend, seção «Próximo recorte da T-192: durações por ataque (2026-12-06)». Retoma os devlogs [172](172-T-192-duracao-forowncombatturns.md) a [174](174-T-192-duracoes-ciclos-e-fim-da-vez.md).

## Objetivo
Provar no domínio, em combate solo, o efeito de habilidade de arma (alvo próprio, sem custo e sem gatilho, `modifierFlat` +2 em `attack`, marca `buff`) com as durações `untilAttackMade`, `untilAttackMissed` e `untilDamageTaken`.

## O que foi feito
Em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`, bloco REQ-194, a arena passou a aceitar ajustes de modificadores do inimigo e do jogador (`tune`, os testes anteriores não mudaram) e ganhou os auxiliares `use`, `attack` e `enemyLife`. O acerto e a falha não dependem do sorteio: com Evasão 0 no alvo o teste `roll() < 1` sempre passa, e com Precisão 0 o ataque sempre erra (`resolveCombatDamage`). Novos testes:

1. `untilAttackMade`: status `buff` com `remaining` nulo e Ataque base + 2. O ataque básico seguinte tira base + 2 de PV do inimigo, ou seja, **usa o bônus**. Depois dele o status sai e o Ataque volta à base, com o combate aberto.
2. `untilAttackMade`: um ataque que **erra também consome** o status.
3. `untilAttackMissed`: um acerto usa o bônus e mantém o status. Um erro remove o status, com o combate aberto.
4. `untilDamageTaken`: golpe inimigo que acerta com **dano 0** (Ataque 0 contra Defesa 0) mantém o status e o bônus. Golpe com 3 de dano remove o status, com o combate aberto.
5. `untilAttackMade`: o ataque que vence o combate consome o status (consumo e fim do combate coincidem).

Código de produção sem mudança.

## Divergência: a vitória não remove `untilAttackMissed` nem `untilDamageTaken`
Dois testes de vitória (ataque que acerta e vence) falharam: o status continuou no jogador depois do fim do combate. `combatStatusesAfterEnd` (`player-status/index.ts`) só remove `untilOwnCombatTurnEnd`, `forOwnCombatTurns`, `forCombatCycles`, `untilNextCombatEnd` e `whileAbilityActive`. As durações por ataque não estão nessa lista e seguem para o combate seguinte até serem consumidas. Os dois testes foram retirados. A regra de fim (README 13.4, «De combate») não diz se a duração acaba com o combate, e a decisão é do autor.

## Outras bordas observadas no código
- Erro do inimigo e dano 0 não contam como dano recebido (filtro com `result.damage > 0`).
- Dano de Reflexão no ataque do jogador conta como dano recebido (`result.reflectedDamage`), sem teste nesta etapa.
- A projeção continua expondo `members[].player.statuses` (com `remaining` nulo) e `effectiveModifiers`.

## Verificação
- `npx vitest run …/random-event.test.ts`: 94/94 aprovados (17 no bloco REQ-194).
- `npx tsc --noEmit`, ESLint e Prettier: sem erros.
- Nenhum cenário HTTP nem Docker. Horas da sessão `null`.

## Ponte com o frontend
A prova volta ao frontend como `/retorno-backend`, com a divergência da vitória em aberto.

## Commit sugerido
`test/prove attack and damage ability durations (t-192)`
