# T-188 — Ambiente para revisão dos formulários do Editor

- Data — 2026-12-04
- Referências — CONTRATO v1.58, ROADMAP v1.50, devlogs 233 e 236 do frontend
- Horas — a preencher pelo autor

## Ambiente e verificações

- API local em `http://localhost:3335`, com laboratório habilitado. `GET /health` retornou 200 com `contractVersion: "1.57"`.
- Coleção Base (`base`) na cópia descartável `.t188-content.JS3Puq`. A listagem retornou 66 cartas publicadas antes da preparação.
- A consulta de detalhe confirmou oito publicadas — `base.charisma-basic`, `base.wooden-shield`, `base.red-potion` (Poção Rubra), `base.old-coast`, `base.highland-pony`, `base.ashen-caldera`, `base.abandoned-cart` e `base.goblin-ambush`.
- O PNG `b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png` foi servido pelo nginx em `http://localhost:8080/assets` com HTTP 200.
- A criação de `base.t188-missao-reabertura` retornou 201. A consulta de detalhe confirmou o rascunho com destino Caldeira de Cinzas e evento `base.abandoned-cart`. A API gravou `base/zoneQuest.json` na cópia descartável.

## Retomada

Executar o devlog 236 no Chromium com MSW desligado em 1280×720 e 2560×1440. Criar outra missão com slug inédito e conferir que ela aparece na mesa como rascunho e reabre com a etapa preservada. Se a Poção Rubra exibir “Carta não encontrada.”, coletar a URL e a resposta da consulta de detalhe.

Pendência — retorno da validação integrada do frontend. Manter backend, PostgreSQL e nginx disponíveis até esse retorno. Arquivos de registro alterados — esta entrada e o índice.
