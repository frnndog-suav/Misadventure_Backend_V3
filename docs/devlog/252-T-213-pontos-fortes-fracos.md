# 252 — T-213 — Pontos fortes e fracos da classe (aditivo FEAT-39)

2026-12-21 · concluída no backend · Spec 1.99 · Contrato 1.123

## Objetivo e decisões

`ClassDefinition` ganha `strengths` e `weaknesses` (REQ-271, REQ-272, D-217). Zod só apara e preenche `[]`; forma e limites (6 itens, 1–160 caracteres sem as pontas) ficam em `checkTextList` na integridade da classe, com o problema da lista antes dos itens. Motivos `notTextList`, `tooManyItems`, `emptyText`, `textTooLong` em `TCatalogIssueReason` (D-217 b corrigida). Respostas sempre trazem os dois campos; só o `class.json` omite vazios (D-217 d, g). Sem migração.

## Arquivos

- Domínio: `value-objects/card/index.ts`, `catalog-integrity/index.ts`, `_shared/req-271.test.ts`.
- Infra: `card-schemas.ts`, `content-messages.ts`, `file-content-store.ts`, `class-presenter`, `contract-version.ts` (1.123), e2e `replace-class/index.strengths.controller.e2e-spec.ts`.
- Testes antigos ganharam `strengths: []`/`weaknesses: []` (parser, load-content, file-content-store, e2e create-class, import-collection, list-classes) e `contractVersion` no health.
- Fixture `warrior`, `client.http`, spec, contrato, roadmap.

## Como verificar

~~~bash
npx vitest run --pool=vmThreads src/domain/catalog src/infra/content
CONTENT_DIR=test/fixtures/content npx vitest run --pool=vmThreads --config vitest.config.e2e.ts src/infra/http/controllers/replace-class src/infra/http/controllers/list-classes
~~~

## Problemas

- No Git Bash o pool padrão do Vitest falha (`reading 'config'`) também em testes intocados; `--pool=vmThreads` contorna.
- O `.env` aponta para o conteúdo `base`; e2e de fixture precisam de `CONTENT_DIR=test/fixtures/content`. Falhas e2e restantes (cartas, coleções, ações) já existiam antes (comparado com `git stash`).
- O e2e não publica a classe e relê pelo catálogo: o catálogo é coberto pela fixture `warrior`.

## Ponte com o frontend

Contrato 1.123, aditivo `implementado (BE)`. O frontend valida os cenários contra o backend real.

Reverificação para a T-302 (2026-12-21, horas a preencher). Apenas esta entrada foi atualizada. Passaram 1.176 testes em 98 arquivos de catálogo e conteúdo e 63 E2E em 8 arquivos com PostgreSQL e a fixture (criação, substituição e listagem de classes, importação, exportação e health). A importação antiga restitui listas vazias e a inválida preserva o estado. API real em http://localhost:3333 com cinco GET 200. Health confirmou 1.123. A listagem do editor mostrou as duas classes publicadas. Catálogo e exportação da fixture devolveram os textos de warrior e listas vazias para rogue. O detalhe de warrior no editor coincidiu com o catálogo. T-302 liberada para validação pelo frontend. Pendente o retorno, inclusive a releitura após publicar.

Commit sugerido: `feat/class strengths and weaknesses (t-213)`

## Fechamento em 2026-12-21 (horas a preencher)

O frontend confirmou a T-302 na API real v1.123 com MSW desligado. Passaram limites, mensagens e ordem dos erros, publicação, exportação, reimportação e compatibilidade com conteúdo antigo. Guerreiro e Ladino conferidos no Chromium. Sem divergências. D-157 encerrada.

Aditivo validado em docs/CONTRATO.md v1.124 e docs/ROADMAP.md v1.87. Atualizados src/infra/http/contract-version.ts e src/infra/http/controllers/health/index.controller.e2e-spec.ts (D-06). HealthController.handle() em isolamento retornou status ok e versão 1.124. E2E não reexecutado neste fechamento. Pendente apenas sincronizar os dois documentos no frontend.
