# 336 — FEAT-60 — Entrega do lote 2

2026-12-30 · aguardando revisão · T-283 · SPEC-BACKEND 1.166 · CONTRATO 1.202 · ROADMAP 1.173

## Objetivo

Entregar o lote 2 para a validação integrada do frontend (T-438): cenários do contrato em E2E, campanhas prontas e contrato `implementado (BE)`.

## O que foi feito

- `test/prepare-feat-60.cjs` ganhou 17 campanhas do lote 2. `node test/prepare-feat-60.cjs lote-2` cria só elas; **cada execução cria saves novos**. O preparador para antes da ação conferida, para não gastar a vez do save.
- `feat-60.e2e-spec.ts` cobre os cenários 2 a 8 com as mesmas campanhas, em banco isolado. Os cenários 1 e 9 já tinham teste.
- `contract-version.ts`, `client.http`, contrato, roadmap e spec atualizados.

## Campanhas na API local

Criadas em 2026-12-30. Conferidas só com leitura: uma por chave, ciclo 1, ataque ainda disponível.

| Cenário | Campanha | ID |
|---|---|---|
| 2 | necromancer | `136d788b-5c8a-4d08-8f25-7d5d2c9fabc4` |
| 3 | necromancer-20 | `ab21b36e-ffc1-4dda-b2c3-e1e5e20ff664` |
| 3 | necromancer-28 | `93e01273-ff3c-4159-8f8e-79bd6c1883b3` |
| 3 | necromancer-area | `f82bfbdb-a256-43f2-aaaf-61ea7c4bfa0e` |
| 4 | exorcist | `ee18b9a8-36e3-4c57-a201-a0d808a2db3e` |
| 5 | elementalist | `1a83be4b-6c0b-4e0f-b427-fdcf4d592721` |
| 6 | shadow-master | `6d83ea3e-530c-4042-9105-b0446b89e767` |
| 6 | shadow-event | `d6bc6f3d-c8a0-4253-b17f-651762c9eeb4` |
| 7 | celestial | `90f71519-5312-4aa9-a4ff-ab706989cf1e` |
| 7 | celestial-area | `0a8d22f4-b50a-475d-80b9-6424e00b94f8` |
| 7 | celestial-miss | `e5a35cc6-72ce-4c87-ac00-471c005e60d6` |
| 7 | celestial-fire | `08f3139f-2447-4c17-98d2-107daf89ad40` |
| 8 | locked-necromancer | `cfb03e68-8dab-4f25-be6a-0820ae26bf1e` |
| 8 | locked-exorcist | `2694d7e6-93f1-49e2-a79d-60ca82952135` |
| 8 | locked-elementalist | `c450ea9b-29ac-4bc7-ade3-973cc3e5da0d` |
| 8 | locked-shadow-master | `2ebfcca6-3b10-4bbc-98fc-7fb2e96e5709` |
| 8 | locked-celestial | `a6cf922c-976b-46cb-9889-3a0d71653af9` |

Os cenários 1 (`GET /catalog/classes`) e 9 (Editor) não usam save.

## Como verificar

1. `curl http://localhost:3333/health` → `{"status":"ok","contractVersion":"1.202"}`.
2. `curl http://localhost:3333/catalog/classes` → as cinco descrições do contrato, com `effects` não vazio.
3. `client.http`, seção "FEAT-60, lote 2". O ataque gasta a vez do save.

## Checks

- E2E: 16 testes em 2 arquivos (`feat-60` e `health`), verdes.
- Tipos, guarda do domínio, lint e formatação dos arquivos alterados: verdes.
- Unitários: os 491 da T-282 seguem válidos, pois nenhum código coberto por eles mudou. Sem suíte completa.
- API local: `health` e catálogo conferidos; os 17 saves conferidos no estado inicial.

## Ponte com o frontend

Lote 2 `implementado (BE)`. Levar CONTRATO 1.202 e ROADMAP 1.173. Falta a T-438 do frontend, na API real.

Commit: `test/deliver feat-60 lot 2 campaigns and contract (t-283 feat-60)`
