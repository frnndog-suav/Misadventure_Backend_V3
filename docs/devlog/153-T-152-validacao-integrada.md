# 153 — T-152: validação integrada da FEAT-36

- **ID** — T-152 · **Data** — 2026-12-03 · **Status** — concluída · **Contrato** — v1.46 → v1.47 · **Spec** — v1.47 → v1.48 · **Roadmap** — v1.38 → v1.39

## Objetivo
Fechar o lado backend da FEAT-36: seção do contrato `implementado (BE)`, coluna BE do ROADMAP `pronto`, `/health` na versão nova e AVISO DE FRONTEND para a T-164 de lá. O `validado` só vem do frontend.

## Decisões
- Sem código de regra. `CONTRACT_VERSION` 1.44 → 1.47 (e o e2e do `/health`): a constante não acompanhou as v1.45 e v1.46 (só planejamento), e o frontend confere a versão pelo `/health`.
- Coluna FE da FEAT-36 no ROADMAP não foi mexida (é do frontend).

## Passos e comandos
1. E2E da FEAT-36: `npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/list-editor-cards` → 3 arquivos, 25 testes verdes (cobre todos os cenários da seção, em `index.mesa.controller.e2e-spec.ts`).
2. CONTRATO v1.47, ROADMAP v1.39, SPEC v1.48 (T-152 `[x]`), `contract-version.ts` e e2e do `/health` → 1.47.

## Arquivos
`docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-BACKEND.md`, `src/infra/http/contract-version.ts`, `src/infra/http/controllers/health/index.controller.e2e-spec.ts`, este devlog e o índice.

## Como verificar
Reconstruir o backend e `curl http://localhost:3333/health` → `{"status":"ok","contractVersion":"1.47"}`; criar a coleção `mesa` no editor e rodar os cenários da seção FEAT-36.

## Problemas
Nenhum. `format:check` acusa arquivos fora do padrão que não foram tocados aqui (anterior à tarefa).

## Checks
`typecheck` OK, `domain-guard --all` OK, prettier dos arquivos tocados OK, e2e `list-editor-cards` (25) e `health` (1) verdes.

## Ponte com o frontend
AVISO DE FRONTEND — FEAT-36: CONTRATO v1.47 e ROADMAP v1.39; o frontend roda a T-164 contra o backend real.

## Commit sugerido
`docs/t-152 feat-36 implemented be`
