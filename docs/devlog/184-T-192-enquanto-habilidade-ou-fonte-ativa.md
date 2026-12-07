# 184 — Durações «enquanto a habilidade ou a fonte estiver ativa» em efeito de habilidade

- **Data** 2026-12-07 · **T-192 (FE)** · **REQ-194** · README §13, §13.4, 17.4 · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND — FEAT-37, devlog 245 do FE, seção «Próximo recorte da T-192: enquanto a fonte ou a habilidade estiver ativa (2026-12-07)», cenários 1 a 7.

## Objetivo
Provar no domínio o que acontece com `whileAbilityActive` e `whileSourceActive` num efeito de habilidade de arma (alvo próprio, combate solo, `modifierFlat` +2 em `attack`, marca `buff`). Só testes; nenhum código de produção mudou.

## Achado que muda o cenário pedido
O pedido do FE punha o efeito `whileAbilityActive` **dentro** da própria habilidade Contínua. Isso não acontece: a integridade do catálogo exige `duration` em toda Contínua (`catalog-integrity`, `invalidAbility`), e `abilityEffectDuration` troca a duração do efeito pela da habilidade. O status nasce com `forOwnCombatTurns`, não `whileAbilityActive`. Por isso os testes usam o arranjo em que a duração tem efeito: a arma tem uma Contínua (`forOwnCombatTurns` 2, sem efeitos) e uma segunda habilidade, direcionada, cujo efeito tem `whileAbilityActive` com `cardId` = a arma.

## Testes (`random-event.test.ts`, REQ-194, bloco «enquanto a habilidade ou a fonte estiver ativa»)
1. Dentro da própria Contínua, `abilityEffectDuration` devolve `forOwnCombatTurns` 2 (cenário 1 do FE, ponto 4).
2. Contínua da arma ativa + habilidade com `whileAbilityActive` da arma: status com `buff` e `remaining` nulo, Ataque base + 2; o 1º `endCombatTurn` mantém; o 2º (fim da Contínua) remove, com o combate aberto e o Ataque na base (cenários 1, 2 e 7).
3. Sem Contínua ativa da carta (habilidade não contínua sozinha): o status sai na primeira troca de turno (cenário 4).
4. `cardId` de carta que o jogador não tem: sai na primeira troca de turno, mesmo com a Contínua da arma ativa (cenário 5).
5. Vitória, fuga, limite de ciclos e derrota removem o status; fora do combate o Ataque volta à base (cenário 3).
6. `whileSourceActive`: nenhum status é criado e o Ataque não muda (cenário 6).

Resultado: 185 de 185 no arquivo (6 novos).

## Respostas ao FE
- **Exposição (7).** Enquanto existe, o status aparece em `members[].player.statuses` e o bônus em `effectiveModifiers` (via `combatPlayerModifiers`), como nos devlogs 172–183.
- **`cardId` é o equipamento, não a habilidade.** Qualquer Contínua ativa daquela carta segura o status.
- **Validação hoje (leitura de `effect-rules` e `catalog-integrity`).** `whileAbilityActive` só exige `cardId` existente no catálogo. `whileSourceActive` em efeito de habilidade só é recusado em `restrictPayment`; nos demais é aceito e não faz nada. Nada recusa `whileAbilityActive` em habilidade não contínua nem com carta não equipada.
- **Decisões pendentes do autor (não implementadas):**
  - `whileSourceActive` em habilidade: recusar na validação (recomendado, leitura «a» do FE) ou criar regra nova (pede Apêndice B).
  - `whileAbilityActive`: só faz sentido com `cardId` de uma carta que tenha Contínua e num efeito de habilidade **não** contínua. Recusar os outros casos na validação ou só filtrar no modal.

## Como verificar
`npx vitest run src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts` → 185 passando. `npm run typecheck` e ESLint limpos.

## Ponte com o frontend
Sem mudança de contrato. `whileAbilityActive` liberável no modal só no arranjo provado (efeito de habilidade não contínua apontando para a própria carta, que tenha Contínua). `whileSourceActive` fica fora.

## Commit sugerido
`test/prove while ability and source active ability durations (t-192)`
