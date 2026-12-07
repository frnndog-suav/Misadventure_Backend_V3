# 135 — T-125: medição da simulação de IA (validação integrada, parte 1)

- **ID** — T-125 · **Data** — 2026-11-30 · **Status** — concluída · **Spec** — v1.24 · **Contrato** — v1.29 (sem mudança)

## Objetivo
Medir o tempo de `POST /lab/ai-simulations` com os padrões e com os limites máximos, comparar com os timeouts (pedido do frontend, 2026-11-29) e só então registrar `implementado (BE)`.

## Ambiente
Backend do autor com `CONTENT_DIR=test/fixtures/content LAB_ENABLED=true npm run start:dev`, Postgres no Docker, `maxPlayers: 6`, dimensão `fixture.test-dimension`, semente 42.

## Medições (curl, `time_total`)
| Pedido | Configuração | Tempo | Status |
|---|---|---|---|
| 2 IAs × 3 execuções | padrão (200 rodadas) | 1,8 s | 200; repetido → corpo idêntico |
| 2 IAs × 20 execuções | padrão | 10,8 s | 200 |
| 6 IAs × 20 execuções | padrão | 30,5 s | 200 |
| 6 IAs × 100 execuções | `aiSimulationMaxRuns: 100`, `aiSimulationMaxRounds: 1000` | 740,3 s | 200 |

Em todas, `completionRate: 0` e `knockoutsPer100Rounds: 0`: a dimensão `fixture` não conclui dentro do teto, logo cada execução vai até `maxRounds` (pior caso). Cerca de 1,2 ms por rodada-membro. Nada gravado (`parties`: 625 antes e depois). Configuração devolvida a 20/200 depois.

## Comparação com timeouts
Sem timeout configurado no backend. 740 s passa de qualquer timeout usual de proxy/navegador (30–120 s), e a execução síncrona trava o processo inteiro durante a simulação. Até os padrões com 6 IAs (30,5 s) ficam no limite.

## Decisão do autor (2026-11-30)
Perfilar e otimizar sem mudar o contrato, numa tarefa nova a planejar por `/mudar-spec`. A T-125 fica aberta e é retomada depois da otimização.

## Problemas
- `GET /parties` responde `500 INTERNAL_ERROR` neste ambiente (625 saves antigos com conteúdo `fixture`). Anterior à FEAT-24; não investigado (fora do escopo).
- `/health` informa `contractVersion: "1.13"`, e o contrato está em v1.29. Fora do escopo; anotado.

## Commit sugerido
`docs/t-125 ai simulation timing`

## Retomada (2026-11-30, após a T-126 e a T-127)
- **Status:** `implementado (BE)` registrado; T-125 segue `[ ]` até a confirmação do frontend. **Contrato** v1.32 (só situação e histórico), **Spec** v1.30.
- **Tempos** (curl no backend do autor, devlog 136; a comparação com o timeout do cliente fica com o frontend): padrões 6 IAs × 20 × 200 = 4,47 s; máximo 6 IAs × 100 × 300 = 29,49 s. O backend não tem timeout próprio; a execução é síncrona e ocupa o processo durante a simulação. Pedir ao frontend que o timeout do cliente seja ≥ 60 s e que a tela mostre "em andamento".
- **Relatório esperado** (fixture, `fixture.test-dimension`, semente 42, config padrão; `test/fixtures/simulation/golden.json` e e2e): a dimensão da fixture nunca conclui, então toda execução tem `completed: false`, `rounds` = teto, `knockouts: 0`, `knockoutsPer100Rounds: 0`; `summary = { completionRate: 0, meanRoundsToComplete: null, knockoutsPer100Rounds: 0 }`; `targets.knockoutsPer100Rounds = { target: 10, value: 0, met: true }`; `targets.roundsToComplete = { target: 60, value: null, met: false }`.
- **Corrigido:** `CONTRACT_VERSION` estava em 1.13; agora 1.32 (e o e2e de `/health`).
- **Verificação:** e2e de `run-ai-simulation`, `health` e `lab.module` (20 testes) e regressão da simulação verdes.

## Fechamento (2026-12-06)
- O frontend validou a FEAT-24 contra a API real em 2026-11-30 (CONTRATO v1.33, devlog FE 162): 6 IAs × 100 × 300 em 34,1 s, sem timeout no cliente. T-125 marcada `[x]` na spec v1.55. Sem mudança de código nem de contrato.
- **Commit sugerido:** `docs/close t-125 after frontend validation`
