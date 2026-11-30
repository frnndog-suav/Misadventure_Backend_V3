# 135 — T-125: medição da simulação de IA (validação integrada, parte 1)

- **ID** — T-125 · **Data** — 2026-11-30 · **Status** — em andamento (bloqueada por otimização) · **Spec** — v1.24 · **Contrato** — v1.29 (sem mudança)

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
