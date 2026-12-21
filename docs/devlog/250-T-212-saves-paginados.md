# 250 — T-212 — Saves paginados, filtrados e ordenados (aditivo FEAT-05)

2026-12-21 · concluída no backend · Spec 1.96 · Contrato 1.119

## Objetivo e decisões

`GET /parties` passa a devolver sempre `PartyPage` (`{ items, total, page, pageSize }`) com filtros `q`, `character`, `status`, `savedFrom`, `savedTo`, ordem `sort`/`order` e paginação (REQ-268 a REQ-270, D-216). Tudo em `ListPartiesUseCase`, em memória, depois de projetar os congelados com sucessora como `idle`. Query crua entra no caso de uso e é validada no domínio (sem Zod); erro `PartyQueryInvalidError` (`PARTY_QUERY_INVALID`, 400) com `details.fields` na ordem do contrato.

Decisões de borda: texto comparado com `normalize('NFD')` sem diacríticos e minúsculas; `savedFrom`/`savedTo` exigem ISO 8601 com data, hora e fuso (`Z` ou ±hh:mm), caso contrário `invalidDate`; `page` só dígitos e ≥ 1; parâmetro repetido em campo validado → `invalidValue`, em `q`/`character` vale o primeiro; desconhecido ignorado. Sem migração do Drizzle.

## Arquivos

- Domínio: `use-cases/list-parties/index.ts` e `index.test.ts`, `use-cases/_errors/party-query-invalid-error.ts`.
- Infra: `controllers/list-parties/index.controller.ts` (+ e2e), `presenters/party-summary-presenter/index.ts` (`PartyPagePresenter`), `errors/domain-error-status.ts`, `contract-version.ts` (1.119).
- Testes antigos ajustados para `body.items`: abandon-party, create-party (4 arquivos), run-ai-simulation, start-session/dimension-completion, health; `take-party-action/random-event.test.ts`.
- `client.http`, spec, contrato, roadmap, este devlog.

## Como verificar

No PowerShell (no Git Bash a raiz em minúscula do VS Code quebrou o runner do Vitest):

~~~bash
npx vitest run src/domain/campaign/application/use-cases/list-parties
npm run test:e2e -- src/infra/http/controllers/list-parties
~~~

## Problemas

- Onze e2e (create-party/index, run-ai-simulation, start-session/index) já falhavam antes da tarefa porque o `.env` aponta para o conteúdo `base`, não para a fixture; confirmado com `git stash`. Fora do escopo.
- O parser de query do Express não cria objetos aninhados (`page[a]=1` vira chave desconhecida), então o controller não trata esse caso.
- `npm run lint` tem 119 erros antigos em scripts `.cjs`/`.mjs`; os arquivos desta tarefa passam.

## Ponte com o frontend

Contrato 1.119, `implementado (BE)`. O frontend valida os 14 cenários contra o backend real.

Commit sugerido: `feat/paginated filtered party saves (t-212)`
