# 288 — T-245 — Entrega da FEAT-49 (ordenação e paginação da campanha)

2026-12-27 · Aguardando revisão · SPEC-BACKEND v1.134 · CONTRATO v1.164 · ROADMAP v1.132 · Horas 0,25 (auto, 20:15–20:24)

## Objetivo

Dar ao autor e ao frontend um preparador dos saves S1 a S6, conferir os cenários do contrato no servidor real e marcar a FEAT-49 como `implementado (BE)`.

## Decisões

- Os dados dos cenários moram em `test/prepare-feat-49.cjs`; `test/feat-49-saves.ts` os reexporta. Os testes e o preparador usam a mesma tabela.
- `saves` cria um grupo modelo pela API, copia o estado dele para os seis saves e apaga o modelo. Pró: o estado é sempre válido na versão atual do save. Contra: só dimensão, membros, rodada, tempo e histórico seguem a tabela; o mapa continua o da dimensão do modelo. Os saves servem para a lista, não para jogar.
- Os seis saves têm ids fixos (`00000000-0000-4000-8000-000000000001` a `…006`). Repetir `saves` regrava só esses.
- O banco local do autor tem 15 saves da T-117 com "ordem" no nome, então `q=ordem` traz 20. Nada foi apagado: os cenários rodam com `savedFrom=2026-12-27T10:01:00Z&savedTo=2026-12-27T10:05:00Z` a mais, que isola os cinco. O preparador avisa quando isso acontece.
- `CONTRACT_VERSION` foi de 1.160 para 1.164.

## Arquivos

- Criados: `test/prepare-feat-49.cjs` e `test/prepare-feat-49.d.cts`.
- Alterados: `test/feat-49-saves.ts`, `list-parties/sorting.controller.e2e-spec.ts` (só o preparo), `src/infra/http/contract-version.ts`, o e2e do `health` e `client.http` (`pageSize=7` virou `11`; dois exemplos da FEAT-49).
- Documentos: contrato, roadmap, spec e devlog.

## Como verificar

Terminal 1 (backend):

```bash
cd /d/Github/Misadventure_Backend_V3
docker compose up -d postgres
export CONTENT_DIR="$(node test/prepare-feat-49.cjs content)"
npm run start:dev
```

Terminal 2:

```bash
cd /d/Github/Misadventure_Backend_V3
curl -s http://localhost:3333/health; echo
DATABASE_URL=postgresql://docker:docker@localhost:5432/misadventures node test/prepare-feat-49.cjs saves
curl -s "http://localhost:3333/parties?q=ordem&savedFrom=2026-12-27T10:01:00Z&savedTo=2026-12-27T10:05:00Z&sort=dimension&order=desc&page=1&pageSize=2"; echo
curl -s -w ' %{http_code}\n' "http://localhost:3333/parties?pageSize=11"
```

## Problemas

- Sem `CONTENT_DIR=test/fixtures/content`, o e2e do REQ-18 lê o `content` do `.env` e falha (devlog 282).

## Checks

- Servidor real: as cinco ordens novas (sem `order`, `asc` e `desc`, três páginas cada) iguais à tabela do contrato; as quatro ordens antigas; `pageSize` 1 e 9 → `200`; `pageSize` 0 e 11 e `sort=collection` → `400`. Todas as consultas de ordem usaram o filtro de data acima.
- Unitários da lista: 73 passaram. E2E da lista e do `health`: 36 passaram, em sequência.
- Typecheck, domain-guard, ESLint e Prettier dos arquivos da tarefa sem erros. `npm run lint` e `npm run format:check` no repositório inteiro não foram repetidos (falhas antigas no devlog 287).
- `npm run build` não rodou, para não apagar o `dist` do servidor do autor.
- Só testes, versão e documentos mudaram: diff revisado pelo próprio agente, sem o `spec-reviewer`.

## Ponte com o frontend

Levar CONTRATO v1.164 e ROADMAP v1.132. Falta o frontend validar os cenários na API real.

## Commit sugerido

`feat/deliver feat-49 with scenario preparer (t-245)`
