# 151 — T-150: validação integrada da FEAT-35

- **ID** — T-150 · **Data** — 2026-12-02 · **Status** — concluída · **Contrato** — v1.41 → v1.44 · **Spec** — v1.44 → v1.45 · **Roadmap** — v1.33 → v1.34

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

## Retorno do frontend (2026-12-02)
Validação contra o backend real: na instância de produção, todos os cenários sem fixture passaram. Na instância com cópia da fixture (porta 3334), 20 de 22 passaram.
- `DELETE <red>` usado só pela carta voltou `CONTENT_IN_USE`, não `CONTENT_REFERENCED`: o banco compartilhado tinha 628 saves antigos com a `fixture.blade-of-dusk`, e a precedência do contrato manda `CONTENT_IN_USE` primeiro. Decisão do autor: aceitar como prova o e2e com banco limpo (`replace-card/index.art.controller.e2e-spec.ts`).
- O import do export da `fixture` foi recusado (`cards.26…eventDecks.0.cards.1.cardId.goodOutcome/badOutcome`): a `fixture.test-dimension` cita a `fixture.howling-wolves`, que tem desfechos só em texto, e a regra de publicação da FEAT-32 (`combatDeckPublicationIssues`) recusa. O boot não aplica essa regra, por isso a fixture carrega. O problema é anterior à FEAT-35. Decisão do autor: o cenário passa a usar uma coleção criada no editor; corrigir a fixture fica como pendência fora da FEAT-35.
- CONTRATO v1.42 → v1.43 (só cenários); `CONTRACT_VERSION` → 1.43.

## Fechamento (2026-12-02)
O frontend marcou a FEAT-35 `validado` (T-152, devlog FE 194): CONTRATO v1.44 e ROADMAP v1.35 copiados do frontend, com as mesmas mudanças aplicadas aqui. `CONTRACT_VERSION` → 1.44. Pendência fora da FEAT-35: dar desfechos executáveis à `fixture.howling-wolves` para a `fixture` voltar a ser reimportável.
