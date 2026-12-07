# 173 — `forOwnCombatTurns` em todos os modificadores do jogador

- **Data** 2026-12-06 · **T-192 (FE)** · **FEAT-37** · **REQ-194** · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND do devlog 245 do frontend, seção «Próximo recorte da T-192 (2026-12-06, depois do devlog 261)». Retoma o [devlog 172](172-T-192-duracao-forowncombatturns.md).

## Objetivo
Provar que o efeito do devlog 172 (`modifierFlat` +2, `forOwnCombatTurns` 2, marca `buff`, arma com alvo próprio em combate) funciona em `defense`, `accuracy`, `evasion`, `celerity`, `piercing` e `reflection`, além de `attack`.

## O que foi feito
Em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`, o teste REQ-194 do devlog 172 virou `it.each(MODIFIERS)`. A arena recebe o modificador e monta a arma com ele. Para cada um dos 7 modificadores, o teste confere o status com `remaining` 2 e o valor efetivo em base + 2, depois `remaining` 1 com base + 2 e, após o 2º `endCombatTurn`, nenhum status e o valor de volta à base, com o combate aberto. O teste de fim de combate continua com `attack`. O código de produção não mudou.

## Limites do cálculo (`effective-modifiers`, README 7.4)
Nenhum modificador tem teto ou faixa própria. Todos passam pela mesma fórmula: `floor(max(0, (base + fixos) × (100 + Pico)/100 × max(0, 100 + percentuais)/100))`. Por isso, o valor exibido só é exatamente base + 2 quando não há multiplicador:
- **Pico** maior que 0 multiplica os +2 (ex.: Pico 10 → +2,2 sobre a soma, com arredondamento para baixo no fim). Os testes usam Pico 0.
- **Percentuais** (`modifierPercent`, e a penalidade de exaustão com Vigor 0, que vale para todos os modificadores) também escalam o resultado.
- **Piso zero**: se a soma for negativa, o resultado é 0.
- **Projétil** soma percentual de Acerto só na resolução do ataque, não em `combatPlayerModifiers`.
Isso vale igualmente para `attack`, já comprovado no devlog 172.

## Verificação
- `npx vitest run …/random-event.test.ts`: 85/85 aprovados (7 casos parametrizados + 1 de fim de combate no bloco REQ-194).
- `npx tsc --noEmit`, ESLint e Prettier no arquivo: sem erros.
- Nenhum cenário HTTP nem Docker. Horas da sessão `null`.

## Ponte com o frontend
A prova volta ao frontend como `/retorno-backend`.
