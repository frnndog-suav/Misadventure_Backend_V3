# 261 — T-218 — Linha de base da simulação de IA

2026-12-22 · concluída · SPEC-BACKEND v1.106 · CONTRATO v1.134 · horas a preencher

## Objetivo e arquivos

Congelar os relatórios de REQ-197 antes das mudanças da FEAT-44 (REQ-277).
O teste em `src/infra/http/ai-simulation-regression.test.ts` usa o catálogo de
`test/fixtures/content`, relógio fixo e configuração em memória. Após a falha
esperada por ausência do arquivo (ENOENT), capturei os dois relatórios em
`test/fixtures/simulation/feat-44.json` e removi a rotina temporária de escrita.
O teste lê a referência, imprime os resumos e compara duas execuções completas
de cada pedido. Índice atualizado em `docs/devlog/README.md`.

## Verificação e resultados

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- src/infra/http/ai-simulation-regression.test.ts simulate-ai-campaigns run-ai-simulation ai-simulation/index.test.ts
npm test -- src/infra/http/ai-simulation-regression.test.ts -t REQ-277 --reporter=verbose --silent=false
```

21 testes passaram em 4 arquivos. A execução isolada exibiu as duas comparações
e confirmou o determinismo. O cache do SWC exigiu execução fora do sandbox.

| fixture.test-dimension | Execuções | completionRate | meanRoundsToComplete | knockoutsPer100Rounds |
| --- | ---: | ---: | ---: | ---: |
| 2 IAs, semente 42 | 20 | 0 | null | 0 |
| 6 IAs, semente 7 | 20 | 0 | null | 0 |

Todas atingiram o teto padrão de 200 rodadas sem nocautes. Sem conclusão,
a média permanece nula. O teste impede queda na conclusão e aumento na taxa
de nocautes. A melhora estrita fica para a T-224 e depende de haver conclusão.

## Retomada

T-219 (REQ-278 e REQ-279). Sem mudança de produção ou contrato e sem
pendência de frontend nesta tarefa.

Commit sugerido `test/freeze ai simulation baseline (t-218)`
