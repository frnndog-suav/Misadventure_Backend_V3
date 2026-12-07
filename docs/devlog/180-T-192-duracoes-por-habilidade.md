# 180 — untilAbilityUsed e forAbilitiesUsed em efeito de habilidade

- **Data** 2026-12-07 · **T-192 (FE)** · **REQ-194** · README §13.4 · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND — FEAT-37, devlog 245 do FE, seção «Próximo recorte da T-192: durações por habilidade (2026-12-07)».

## Objetivo
Provar no domínio `untilAbilityUsed` (sem elemento e com `element: 'fire'`) e `forAbilitiesUsed` (`count: 2`) num efeito de habilidade (arma de alvo próprio, `modifierFlat` +2 em `attack`, marca `buff`), sem mudar código de produção.

## Passos
Só testes, em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`, bloco REQ-194. O `arena` ganhou a opção `extraAbilities`: a arma leva mais três habilidades sem efeito (`fixture.plain` sem elemento, `fixture.water`, `fixture.fire`) para o segundo uso. `describe('por habilidade (untilAbilityUsed e forAbilitiesUsed)')`, 12 casos:
1. (3 casos) O `useAbility` que cria o status não o consome (`remaining` nulo, nulo e 2). O fim do turno próprio mantém o status e o Ataque em base + 2.
2. `untilAbilityUsed` sem elemento: outra habilidade no mesmo turno remove o status e devolve o Ataque à base, com o combate aberto.
3. `untilAbilityUsed` sem elemento: a mesma habilidade no turno seguinte (recarga 0) consome o status antigo e cria um novo (outro `statusId`, +2 mantido).
4. `untilAbilityUsed` fogo: o uso sem elemento e o de Água mantêm o status; o de Fogo o remove.
5. `forAbilitiesUsed` 2: o 1º uso seguinte deixa `remaining` 1 com o +2; o 2º remove o status e devolve o Ataque à base.
6. (2 casos) A vitória mantém as duas durações (`remaining` inalterado), e o +2 aparece no cálculo fora do combate.
7. (2 casos) Fuga, derrota e limite de ciclos mantêm as duas durações.
8. `forAbilitiesUsed` 2: o status que sobrou da vitória vale no combate seguinte (Ataque acima da base) e é consumido pelos dois usos nele; fora do combate o Ataque volta à base.

## Respostas aos pontos do FE
1. **Segundo uso:** os dois servem. Outra habilidade no mesmo turno ou a mesma no turno seguinte (recarga 0) consomem. `statusesAfterAbility` roda antes dos efeitos do uso, então o uso que cria o status não o consome.
2. **Elemento diferente:** mantém (provado com sem elemento e Água).
3. **`changeNextAbilityElement`:** fora do escopo, sem teste novo.
4. **Fim do combate:** `combatStatusesAfterEnd` não cita as duas durações; elas **atravessam** o fim do combate por vitória, fuga, derrota e limite de ciclos, sem mudar `remaining`, e continuam valendo fora do combate e no combate seguinte até o consumo. **Não há decisão registrada** sobre isso (README §13.4, Apêndice B, spec e contrato). Diferente de `untilAttackMissed`/`untilDamageTaken` (B.24), o texto do README («até usar uma habilidade», «próximas N habilidades») não amarra a duração ao combate. **Decisão do autor (2026-12-07): manter.** As duas durações atravessam o fim do combate até serem consumidas.
5. **Exposição:** `members[].player.statuses` traz o status com `remaining` (2 → 1 em `forAbilitiesUsed`; nulo em `untilAbilityUsed`) e `effectiveModifiers` fora do combate inclui o bônus (caso 6). Em Preparar, o consumo fora do combate (`statusesAfterAbility` na linha 3650 de `party/index.ts`) não foi testado aqui.

## Verificação
- `npx vitest run …/random-event.test.ts`: 133 aprovados (12 novos).
- Guarda do domínio, `npm run typecheck`, ESLint e Prettier no arquivo: OK. Sem HTTP nem Docker.

## Ponte com o frontend
As duas durações têm evidência de execução em combate solo. Liberadas para o modal; o texto não deve dizer que terminam com o combate. Commit dos testes: `78a8459`.

## Commit sugerido
`test/prove ability use durations (t-192)`
