# 309 — T-258 — Encerramento da FEAT-54

2026-12-29 · concluída · CONTRATO v1.181 · ROADMAP v1.152 · Horas a preencher

## Retorno do frontend (devlog 543)

Na API real 1.180, sem MSW, os 112 comuns respeitaram Precisão ≥ 12 e Defesa ≤ 3. O frontend confirmou o Lobo sem Sombra no catálogo (17/4/2/19) e o Fecho Fugitivo em combate novo em O Reino em Obras (32/10/2/30 em Precisão, Esquiva, Defesa e Vida), inclusive após reler o save. As evidências da T-258 cobriram o ataque das 12 classes no Pico 10 sem equipamento e a reaplicação sem alteração. Três cenários aprovados sem divergências.

## Sincronização e verificação

Copiados integralmente docs/CONTRATO.md e docs/ROADMAP.md, incluindo históricos. SHA-256 de cada arquivo igual ao do frontend. Atualizados docs/devlog/README.md, entradas 308 e 309, src/infra/http/contract-version.ts e o E2E de health (REQ-01, D-06).

Após bloqueio do cache SWC no sandbox, o E2E fora dele falhou com 1.180 e passou com 1.181 (1/1). A API real retornou HTTP 200, status ok e contractVersion 1.181.

```bash
cd /d/Github/Misadventure_Backend_V3
npm run test:e2e -- src/infra/http/controllers/health/index.controller.e2e-spec.ts
curl -fsS http://localhost:3333/health
```

Sem pendência funcional da FEAT-54. T-257 e T-258 concluídas nas entradas 307 e 308, com caixas ainda abertas na spec. Mantida a pausa antes do Momento 3 (ROADMAP §3).
