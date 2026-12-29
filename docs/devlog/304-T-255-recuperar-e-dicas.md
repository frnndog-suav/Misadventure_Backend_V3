# 304 — T-255 — FEAT-51 — Recuperar e dicas diretas

2026-12-29 · concluída no backend · SPEC-BACKEND v1.142 · CONTRATO v1.176 · ROADMAP v1.147 · Horas a preencher

## Objetivo e alterações

Retomada de 300 e 303. Em docs/SPEC-BACKEND.md, REQ-63 e REQ-64 aceitam none. REQ-312 e docs/PROMPT-GERACAO-DE-CARTAS.md seguem AH4. Atualizados docs/CONTRATO.md, docs/ROADMAP.md, docs/devlog/README.md e esta entrada. Em content/123-123-123/dimension.json, gravados os três textos acordados.

Em src/domain/campaign/enterprise/{party-action,entities/party}/index.ts e respectivos index.test.ts, quarta opção e ramo sem movimentação nem sorteio. Mantidos custo, cura, evento e dependências. Em src/infra/http, contract-version.ts e E2E de health e take-party-action abaixo.

## Verificação

Três falhas esperadas antes da implementação. Com acesso ao cache SWC, 3223 unitários passaram e 1 foi ignorado. Build e conteúdo válidos, 784 cartas em 8 coleções. Com PostgreSQL ativo, 17 E2E passaram. Git Bash na raiz para reproduzir.

```bash
cd /d/Github/Misadventure_Backend_V3
npm test
npm run validate:content
CONTENT_DIR=test/fixtures/content npm run test:e2e -- src/infra/http/controllers/take-party-action/index.deck.controller.e2e-spec.ts src/infra/http/controllers/health/index.controller.e2e-spec.ts
git diff --check
```

A API inicialmente usava fixtures. Após reinício pelo autor com CONTENT_DIR=content, GET /health em http://localhost:3333 confirmou 1.176. Criado FEAT-51 (77708203-9331-44ff-9e94-160b24dd5445), Lia guerreira, sessão iniciada. POST /parties/{id}/actions com recover e nap retornou 400 unknownOption. Com none e recursos cheios, 200 e 3 → 2 PA. Somente nesse save, ajustadas vida e vigor para 7 e 9 e movidas as quatro últimas cartas da mão para o descarte via PostgreSQL. GET confirmou os valores abaixo e as três dicas de objectives.current.steps[0].items.

## Retomada

Aguardar frontend com API e PostgreSQL ativos. No grupo preparado, usar none e conferir 7/22 → 10/22, 9/10 → 10/10, 2 → 1 PA, mesmas três cartas, deck 53 e descarte 4. Repetir até 0 PA e reenviar para 409 noActionPoints. Conferir nap e os três textos da FEAT-51. Só marcar validado após retorno.
