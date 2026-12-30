# 334 — FEAT-60 — Lote 2 acordado e motor dos efeitos

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.164 (T-279 a T-281) · CONTRATO 1.201 · ROADMAP 1.172

## Objetivo

Aplicar o aceite do frontend e fazer o motor executar os efeitos do lote 2 (REQ-354 a REQ-361). O conteúdo e o Editor ficam para a T-282.

## O que foi feito

| Tarefa | Resultado | Commit |
|---|---|---|
| Acordo | CONTRATO 1.200 e ROADMAP 1.172 aplicados; resposta sobre a prévia do Reforço no CONTRATO 1.201 | `343873b` |
| T-279 | Gatilho `whileTargetEnemyType`: bônus no ataque, por alvo | `bbe4099` |
| T-280 | `fleeTargetModifier` e `elementalAdvantageOverride` passivos | `69112b4` |
| T-281 | Gatilho `onElementAbilityDamage` e Vigor por derrota | o desta entrada |

## Decisões

- **Prévia do Reforço:** com `targetId`, já inclui o bônus por tipo do alvo. É o mesmo valor usado no golpe.
- **O tipo do alvo é uma condição de passivo** (`TPassiveContext.targetEnemyTypes`). Sem alvo, ela não vale, e por isso o bônus não aparece na ficha.
- **"Maior ameaça"** (README B.30 b) conta o bônus contra aquele inimigo, porque mede o dano médio contra ele.
- **Entre status com `elementalAdvantageOverride`** vale o maior. Antes valia o último.
- **Dano causado por gatilho da própria habilidade** não dispara o Celestial. Só contam o ataque e os efeitos aplicados direto no uso.

## Atenção

- Até a T-282, a validação aceita os dois gatilhos em qualquer fonte, sem as regras do REQ-360. Não os grave no conteúdo antes dela.
- Três equipamentos da `123-123-123` com `fleeTargetModifier` passivo (+3, +3 e +2) agora dificultam a fuga, como está escrito neles (devlog 333).

## Verificação

- Testes novos em `src/infra/database/drizzle/mappers/specializations.test.ts`, com REQ no nome.
- Afetados: 86 arquivos unitários, 1.522 testes.
- Regressão da simulação de IA: 4 testes verdes, 1 pulado como antes.
- E2e de combate, evento aleatório, FEAT-60 e vez da IA: 4 arquivos, 69 testes.
- Tipos, guarda do domínio e lint de `src/` sem erros. O lint do projeto inteiro acusa 118 erros em preparadores `test/prepare-*.cjs` e em roteiros antigos de `docs/devlog/fixtures`, e a formatação, 3 arquivos. Nenhum deles mudou nesta etapa.
- Não rodados: build e os demais e2e. A entrega do lote é a T-283.

Commit: `feat/add vigor on defeat and heal on ability damage (t-281 feat-60)`
