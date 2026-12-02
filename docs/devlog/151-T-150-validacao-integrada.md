# 151 — T-150: validação integrada da FEAT-35

- **ID** — T-150 · **Data** — 2026-12-02 · **Status** — aguardando revisão · **Contrato** — v1.41 → v1.42 · **Spec** — v1.44 → v1.45 · **Roadmap** — v1.33 → v1.34

## Objetivo
Fechar o lado backend da FEAT-35: marcar a seção `implementado (BE)`, publicar no contrato os `id` (SHA-256) dos assets de teste, as URLs e o comando do compose, e entregar o AVISO DE FRONTEND. O `validado` só vem do frontend (T-152 de lá).

## Decisões
- Sem código novo de regra. Única mudança de código: `CONTRACT_VERSION` 1.37 → 1.42 (e o e2e do `/health`), porque o `/health` é como o frontend confere que está falando com a versão certa do contrato (a constante ficou em 1.37 desde a FEAT-34).
- Ids publicados na tabela dos cenários do contrato (calculados dos arquivos reais de `test/fixtures/assets/`): `red-4x2.png` → `b78a2828…06c1.png` (73 bytes); `blue-1x1.webp` → `86be52bd…de65.webp` (34 bytes). O `base64` de `red-4x2.png` também foi publicado, para a fixture do MSW.
- ROADMAP: coluna BE da FEAT-35 → `pronto`.

## Passos e comandos
1. `Get-FileHash` (SHA-256) dos quatro arquivos de teste.
2. CONTRATO v1.42 (seção `implementado (BE)`, tabela de valores, histórico), ROADMAP v1.34, SPEC v1.45 (T-150 `[x]`).
3. `contract-version.ts` e `health/index.controller.e2e-spec.ts` → 1.42.

## Arquivos
`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-BACKEND.md`, `src/infra/http/contract-version.ts`, `src/infra/http/controllers/health/index.controller.e2e-spec.ts`, este devlog e o índice.

## Como verificar
Reconstruir o backend (o container usa imagem construída) e `curl http://localhost:3333/health` → `{"status":"ok","contractVersion":"1.42"}`. Demais cenários: e2e de `create-asset`, `list-assets`, `delete-asset`, `create-avatar`, `replace-avatar`, `delete-avatar`, `list-editor-avatars`, `list-avatars`, `export-collection`, `import-collection`, `create-card`, `lab.module`, `content-in-use`.

## Problemas
- Os e2e de vários arquivos juntos, sem `--pool=vmForks` e `CONTENT_DIR=test/fixtures/content`, falham por vazamento de `LAB_ENABLED`/`CONTENT_DIR` entre arquivos. Mesmo com `--pool=vmForks`, `test/content-app.ts` deixava o `CONTENT_DIR` apontando para a pasta temporária já apagada, e o próximo arquivo (`health`, `lab-off` ou `list-avatars`, conforme a ordem) falhava no boot com "Caminho não encontrado". Corrigido no helper: guarda o valor anterior e o devolve no `close` (só teste). Depois disso, 3 execuções seguidas: 17 arquivos, 52 testes verdes.
- Falha anterior à tarefa (baseline, já no devlog 150): `create-card` REQ-98/REQ-101.

## Checks
`typecheck` e `prettier --check` dos arquivos tocados: OK. E2E (com `--pool=vmForks` e `CONTENT_DIR`): 19 arquivos, 62 testes passam, 1 falha (baseline `create-card`).

## Ponte com o frontend
AVISO DE FRONTEND — FEAT-35 (entregue na resposta da tarefa): CONTRATO v1.42 e ROADMAP v1.34; o frontend roda a T-152 contra o backend real.

## Commit sugerido
`docs/t-150 feat-35 implemented be`
