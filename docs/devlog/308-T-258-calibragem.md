# 308 — T-258 — Aplicação da calibragem

2026-12-29 · concluída no backend · SPEC-BACKEND 1.144 · CONTRATO 1.180 · Horas ___

## Objetivo e decisões

FEAT-54, REQ-324 a REQ-326, D-241. Após a validação da FEAT-53, a consulta dos processos Node confirmou o backend parado. O Git estava limpo e preservava os originais. Aplicação única em O Reino em Obras às 04:56:50.184 UTC.

## Arquivos

Em content/123-123-123, combatEvent.json e dimension.json. Criado content/enemy-calibration.json. O teste src/infra/content/calibrate-enemies.test.ts agora verifica as classes e os limites no catálogo entregue. Atualizados src/infra/http/contract-version.ts, controllers/health/index.controller.e2e-spec.ts no mesmo módulo, CONTRATO, ROADMAP e índice do devlog.

## Verificação

Git Bash na raiz do backend com o serviço parado. PostgreSQL necessário apenas para o E2E.

```bash
npm run calibrate:enemies
npm run validate:content
node dist/infra/content/calibrate-enemies.cli.js
npm test -- src/infra/content/calibrate-enemies.test.ts src/infra/content/load-content.test.ts src/domain/campaign/enterprise/combat/combat.test.ts
npm run test:e2e -- src/infra/http/controllers/health/index.controller.e2e-spec.ts
```

8 coleções e 784 cartas válidas. Recalculados os JSON a partir do HEAD anterior e comparados integralmente com os arquivos e as 129 entradas do registro. Só Precisão e Esquiva mudaram em 12 elites e 5 chefes incluindo o final. Nos 112 comuns também foram recalculadas Defesa e Vida.

1. Todos os comuns têm Precisão ≥ 12 e Defesa ≤ 3.
2. Em todas as classes, ataque mais perfuração no Pico 10 sem equipamento supera a maior Defesa comum.
3. A repetição informou 2026-12-29T04:56:50.184Z e preservou o SHA-256 conjunto dos três arquivos.

Após bloqueio do cache SWC no sandbox, passaram fora dele 43/43 testes e 1/1 E2E de health (200, versão 1.180). Borda coberta em teste com combate salvo mantendo os valores anteriores e novo combate usando os ajustados.

## Ponte com o frontend

Após o commit a1a0492, GET http://localhost:3333/health retornou HTTP 200 com `{"status":"ok","contractVersion":"1.180"}` na API real. Aviso preparado com CONTRATO 1.180 e ROADMAP 1.151 completos. Validar sem MSW um combate novo e conferir os três cenários com as evidências do backend. Lobo sem Sombra passou de Precisão 1, Esquiva 0, Defesa 3 e Vida 24 para 17, 4, 2 e 19. Aguardar retorno antes de fechar a FEAT-54.

Retorno recebido sem divergências. FEAT-54 encerrada na [entrada 309](309-T-258-encerramento-feat-54.md).

Commit sugerido `feat/calibrate first dimension enemies (feat-54 t-258)`
