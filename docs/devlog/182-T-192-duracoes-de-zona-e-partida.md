# 182 — Durações de zona e de partida em efeito de habilidade

- **Data** 2026-12-07 · **T-192 (FE)** · **REQ-194** · README §13.4 · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND — FEAT-37, devlog 245 do FE, seção «Próximo recorte da T-192: durações de zona e de partida (2026-12-07)».

## Objetivo
Provar no domínio `untilLeaveZone`, `infinite` e `untilPartyEnd` criados por `useAbility` em combate solo (arma de alvo próprio, `modifierFlat` +2 em `attack`, marca `buff`), sem mudar código de produção.

## Passos
Só testes, em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`, bloco REQ-194, `describe('de zona e de partida (…)')`, 21 casos. O auxiliar `arena` do bloco ganhou quatro opções de teste: `state` (estado extra do jogador), `completion`, `cards` e `publishedCollections`.
1. (3) `useAbility` cria o status com a marca e `remaining` nulo, com Ataque base + 2. O fim do turno de combate e do ciclo o mantêm.
2. (3) A vitória mantém o status, com o +2 no cálculo fora do combate (o mesmo do presenter). Dois `endTurn` também o mantêm.
3. (3) Fuga e limite de ciclos mantêm o status.
4. (3) `move` para `fixture.old-mine` depois do combate remove `untilLeaveZone` e devolve o Ataque à base. `infinite` e `untilPartyEnd` ficam com o +2.
5. (3) Derrota solo com renascimento na mesma zona: as três ficam.
6. (3) Derrota solo com renascimento em outra zona (`respawnZoneId` = `fixture.old-mine`): as três ficam. O teste registra o **comportamento atual** (ver ponto 1 abaixo).
7. (3) `completeDimension` (entrada na próxima dimensão) remove `untilLeaveZone` e `untilPartyEnd` e mantém `infinite`. O teste confere o status, e não o Ataque, porque o Pico da conclusão escala os modificadores.

## Respostas aos pontos do FE
1. **Nocaute com renascimento em outra zona mantém `untilLeaveZone`: não é proposital.** O filtro do `respawn` (`entities/party/index.ts`, linha 7624) entrou na T-194 (`d85b2ea`) só para `whileInThisZone`, cujo contrato manda expirar em qualquer saída concluída, «inclusive em deslocamento forçado». O REQ-103 da spec cita só `move` como saída de zona para `untilLeaveZone`, e nenhum registro trata o renascimento. README §13.4 não diz se renascer conta como «sair desta zona». **Precisa de decisão do autor.** Recomendação: tratar como saída e remover `untilLeaveZone` também no `respawn` (mesma regra de `whileInThisZone`). Isso muda código de produção e o REQ-103, e o teste do caso 6 passaria a exigir a remoção.
2. **Outros caminhos que trocam `player.zoneId`.** São três no domínio: `move` (remove `untilLeaveZone` e `whileInThisZone`), `respawn` (remove só `whileInThisZone`, e só se a zona mudar) e `enterNextDimension` (remove `untilPartyEnd`, `untilLeaveZone` e `whileInThisZone`). Montaria (`viaZoneId`) passa pelo `move`. Eventos, mercado e ferreiro só leem a zona.
3. **Exposição.** `members[].player.statuses` expõe o status com `remaining` nulo depois do combate e do Movimentar, e `effectiveModifiers` fora do combate inclui o bônus (casos 2 e 4).

## Verificação
- `npx vitest run …/random-event.test.ts`: 179 aprovados (21 novos).
- `tsc --noEmit`, ESLint e Prettier no arquivo: OK. Sem HTTP nem Docker.

## Ponte com o frontend
`infinite` e `untilPartyEnd` têm evidência completa e podem entrar no modal. `untilLeaveZone` tem evidência para `move` e troca de dimensão, mas depende da decisão do autor sobre o renascimento em outra zona.

## Commit sugerido
`test/prove zone and party ability durations (t-192)`
