# 136 — T-126: desempenho da simulação de IA

- **ID** — T-126 · **Data** — 2026-11-30 · **Status** — em andamento (meta de 60 s não atingida; devolvida ao autor, D-165 c) · **Spec** — v1.26 · **Contrato** — v1.29 (sem mudança)

## Objetivo
Otimizar `POST /lab/ai-simulations` sem mudar o contrato nem o resultado (D-165): 6 IAs × 20 × 200 em ≤ 5 s e 6 IAs × 100 × 1000 em ≤ 60 s.

## Decisões
- Regressão primeiro: `src/infra/http/ai-simulation-regression.test.ts` compara 4 relatórios (2 e 6 IAs; tetos 200 e 1000; semente 42, `fixture.test-dimension`) com `test/fixtures/simulation/golden.json`, gerado **antes** de qualquer mudança. Regenerar só de propósito (`UPDATE_GOLDEN=1`).
- Perfil (`--cpu-prof`) achou: (1) `Party.config` fazia `structuredClone` a cada leitura (~50 % do tempo); (2) `provideMarketCandidates` relia e reordenava o catálogo a cada ação; (3) `findEventCatalog` montava listas intermediárias; (4) leituras repetidas do catálogo.
- Mudanças: `config` congelada na criação/restauração e devolvida sem cópia; candidatas de mercado entregues uma vez por execução (`marketCandidatesProvided`, 8º parâmetro opcional de `TakePartyActionUseCase`); `findEventCatalog` preenche o conjunto direto; `MemoizedCardCatalog` por pedido na simulação.

## Medições (build de produção, 1 processo, fixture)
| Pedido | Antes | Depois |
|---|---|---|
| 6 IAs × 20 × 200 | 30,5 s | 4,9 s (meta ≤ 5 s: ok, margem mínima) |
| 6 IAs × 2 × 1000 | ~15 s (1,2 ms/rodada-membro) | 2,7 s → 6 IAs × 100 × 1000 estimado em ~134 s (meta ≤ 60 s: **não atingida**) |

Custo restante: ~0,22 ms por vez de IA, espalhado em ~22 escolhas por vez, cada uma remontando o catálogo do evento (`findEventCatalog` ≈ 28 % do tempo) e avaliando candidatas. Chegar a 60 s pede ~2,3× a mais, o que exige reestruturar a política (reaproveitar o catálogo entre escolhas da mesma vez), fora de "mudanças locais ao gargalo".

## Verificação
Regressão idêntica; unitários 1953/1954 verdes. A falha restante (`take-party-action` REQ-56 D-63, zona do segundo membro) **já falhava sem as minhas mudanças** (conferido com `git stash`); não investigada.

## Problemas
- `npm run format` (prettier em tudo) reformatou arquivos alheios; revertidos.
- No Git Bash, `cd /d/...` quebra o Vitest ("reading 'config'"); use `cd D:/...`.

## Commit sugerido
`perf/ai simulation hot paths (t-126 partial)`
