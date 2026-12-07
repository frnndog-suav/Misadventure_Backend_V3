# 179 — untilNextCombatEnd e forCombats em efeito de habilidade

- **Data** 2026-12-07 · **T-192 (FE)** · **REQ-194** · README §13.4 · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND — FEAT-37, devlog 245 do FE, seção «Próximo recorte da T-192: durações entre combates (2026-12-07)».

## Objetivo
Provar no domínio `untilNextCombatEnd` e `forCombats` (`count: 2`) num efeito de habilidade (arma de alvo próprio, `modifierFlat` +2 em `attack`, marca `buff`), sem mudar código de produção, e responder se o combate em que o efeito é aplicado conta.

## Passos
Só testes, em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`, bloco REQ-194, `describe('entre combates (untilNextCombatEnd e forCombats)')`, 10 casos:
1. (2 casos) `useAbility` cria o status com a marca, `remaining` nulo (`untilNextCombatEnd`) ou 2 (`forCombats`), Ataque base + 2; dois `endCombatTurn` (dois ciclos) mantêm status, `remaining` e bônus.
2. `untilNextCombatEnd`: vitória, fuga, derrota e limite de ciclos removem o status no combate em que foi aplicado (4 casos).
3. `forCombats` 2: a vitória deixa `remaining` 1; fora do combate o Ataque efetivo é base + 2; no combate seguinte o bônus vale, e a vitória nele remove o status (Ataque fora volta à base).
4. `forCombats` 2: fuga, derrota e limite de ciclos também descontam 1 (3 casos).

No segundo combate o Ataque em combate foi 7, não 8 (base 6): o bônus passa pelo multiplicador do README 7.4 (limites do devlog 173). O teste confere só que fica acima da base, como no caso do devlog 178.

## Respostas às perguntas do FE
- **O combate em que o efeito é aplicado conta?** Sim, no código: `combatStatusesAfterEnd` remove `untilNextCombatEnd` e desconta `forCombats` em qualquer fechamento de combate, sem olhar `won`. **Não há decisão registrada** (README §13.4, Apêndice B, spec e contrato não tratam o caso); o comportamento vem da T-47. **Decisão do autor (2026-12-07): manter.** O combate em curso conta; o modal escreve «N combates, contando este».
- **Exposição:** `members[].player.statuses` mostra o status com `remaining` (1 entre combates em `forCombats`; nulo em `untilNextCombatEnd`) e `effectiveModifiers` fora do combate inclui o bônus (caso 3).

## Verificação
- `npx vitest run …/random-event.test.ts`: 121 aprovados (10 novos).
- Guarda do domínio, `npm run typecheck`, ESLint e Prettier no arquivo: OK. Sem HTTP nem Docker.

## Ponte com o frontend
As duas durações têm evidência de execução. Liberadas para o modal, com o texto «contando este».

## Commit sugerido
`test/prove between combats ability durations (t-192)`
