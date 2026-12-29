---
name: testar
description: Roda só os testes afetados pelo que mudou, uma vez, em segundo plano - unitários (Vitest) e e2e (Supertest) escolhidos por um mapa de tipo de mudança - ou um contexto específico. A suíte inteira ("tudo") só roda a pedido do autor. Use no fim de cada tarefa (a /tarefa e a /checar chamam), quando o autor pedir para rodar os testes, ou para conferir que uma mudança não quebrou nada. É a fonte única das regras de teste.
argument-hint: (vazio) | <contexto do domínio> | tudo
---

# /testar

Pedido: **$ARGUMENTS** (vazio = o que mudou; nome de contexto = só ele; `tudo` = suíte inteira, só se o autor pediu).

Este arquivo é a **fonte única** das regras de teste. As outras skills, os agentes e o `CLAUDE.md` apontam para cá.

## 1. Regras
1. **Só o afetado.** O menor conjunto que prova que a mudança funciona e não quebrou quem depende dela.
2. **Uma vez, no fim.** Durante a implementação, só o teste novo ou o que falhou, filtrando pelo nome (`-t "REQ-xx"`). No TDD, o teste novo vem antes e precisa falhar pelo motivo certo.
3. **Não repita.** Um resultado verde vale até mudar um arquivo que ele cobre. Checagem, revisão, subagentes e commit reaproveitam o resultado. Depois de uma correção, só o que falhou e o que a correção tocou.
4. **Suíte inteira só a pedido do autor.** Se achar necessária, explique por quê e pergunte.
5. **Sem pedir e sem travar.** Os afetados não precisam de aprovação e rodam em segundo plano (§4).
6. **Saída curta.** O total e as falhas, nunca a lista do que passou.
7. **Documentação não roda testes**, salvo as exceções do mapa.
8. **O resultado decide o fechamento.** Antes de ele chegar: nada de `[x]`, de "está verde" nem de sugerir commit. Se falhar, pare e corrija primeiro.
9. **Segundo plano não autoriza a próxima tarefa.** Enquanto roda, adiante devlog, spec, revisão do diff ou outra parte já autorizada. Não edite os arquivos em teste nem o que eles importam.
10. **Teste lento é problema.** Passou de 2 minutos → divida em partes. Um teste sozinho é lento → diga qual e por quê. Não aumente o prazo para esconder a lentidão.
11. **Risco aceito.** Um efeito distante pode escapar; `npm run typecheck` cobre parte. Diga o que não foi rodado quando isso importar.

## 2. O que mudou
```
git diff --name-only HEAD
git ls-files --others --exclude-standard
```
Só documentação (`docs/**`, `*.md`, `.claude/**`) e nenhuma exceção do mapa → diga "nenhum teste afetado" e pare.

## 3. Mapa: o que mudou → o que rodar
Junte as linhas que se aplicam, sem repetir arquivo. "Quem usa" = quem importa **diretamente** o que mudou (Grep pelo nome exportado).

| Mudou | Unitários | E2E |
|---|---|---|
| `src/core/**` | vizinho e os testes que citam o que mudou | nenhum, salvo se muda uma resposta HTTP |
| `src/domain/<contexto>/enterprise/**` | vizinho e os testes de quem usa | se a resposta muda: os arquivos do tema (abaixo da tabela) |
| `src/domain/<contexto>/application/use-cases/<nome>/**` | os testes da pasta; em `take-party-action`, só os do tema | o controller desse caso de uso, se a resposta muda |
| `src/infra/http/controllers/<nome>/**` | — | os desse controller; em `take-party-action`, só os do tema |
| `src/infra/http/presenters/<nome>-presenter/**` | vizinhos | um por controller que usa o presenter, no cenário que mostra o campo alterado |
| `src/infra/http/errors/**` | — | `errors/all-exceptions-filter` e um cenário do código de erro alterado |
| `*.module.ts`, `main.ts`, `import-body-limit.ts` | — | `controllers/health/` (sobe o app inteiro) e o controller da ligação alterada; `lab.module.ts` → também `lab.module` |
| `src/infra/http/party-advance.service.ts` | — | `take-party-action/ai-advance`, `start-session/` e `create-party/ai-helpers` |
| `src/infra/http/editor-mutation.interceptor.ts` | vizinho | `create-card/` |
| `src/infra/http/contract-version.ts` | — | `controllers/health/` |
| `src/infra/database/drizzle/mappers/**` | vizinho | `drizzle-<agregado>-repository` |
| `src/infra/database/drizzle/repositories/**` | — | o desse repositório |
| `src/infra/database/drizzle/schema/**`, `migrations/**` | mapper do agregado | repositório dessa tabela (todo e2e aplica todas as migrações) |
| `src/infra/content/**`, `assets/**`, `env/**`, `clock/**`, `ids/**`, `rng/**`, `scripts/**` | vizinho e os testes que citam o que mudou | se muda o que o editor ou o catálogo responde: o controller afetado |
| `content/**` | `load-content`, `calibrate-enemies`, `default-class-content` e `default-avatars`, os que leem o que mudou | avatares: `list-avatars/defaults` |
| `test/fixtures/content/**` | os que citam o id alterado, `load-content` e a simulação (abaixo) | os que citam o id alterado |
| `test/fakes/**`, `test/repositories/**`, `test/factories/**` | se a forma muda: os que citam o que mudou; se só acrescenta: os testes novos | — |
| `test/*.ts`, `test/prepare-*.cjs` | — | os que importam o arquivo; `setup-e2e.ts` e `lab-app.ts` → `controllers/health/` e um repositório |
| só um arquivo de teste | esse arquivo | esse arquivo |
| `docs/EFEITOS-CATALOGO.md` | — | `index.effects` e `index.lose-mount` (leem o documento) |
| `docker-compose.yml`, `nginx/**` | `image-server-config` | — |
| `package.json`, lockfile, `tsconfig*.json`, `nest-cli.json`, `vitest.config*.ts`, `drizzle.config.ts` | um arquivo qualquer | `controllers/health/`; mais typecheck e build. **Ofereça** a suíte inteira; o autor decide |

- **Conteúdo alterado:** rode também `npm run validate:content -- <arquivo>`.
- **Contrato alterado:** os cenários da FEAT alterada, pelos controllers dela.
- **Temas de `take-party-action`:** o nome do arquivo diz o tema (`index.combat`, `index.vault`, `index.market`, `ai-advance`…). Rode os do tema e, se a mudança é no próprio controller ou no fluxo comum, acrescente `index.controller`.
- **Arquivo fora do mapa:** rode o vizinho e os testes que citam o que mudou, e **acrescente a linha ao mapa**. Não rode tudo por isso.
- **Controller sem e2e:** diga "o controller X ainda não tem e2e".

**`vitest related`:** só para arquivo de pouco alcance (caso de uso, presenter, adaptador). Em `src/core/**` e `enterprise/**` ele puxa quase tudo: em 2026-12-29, os tipos de `card` alcançavam 183 dos 242 arquivos unitários. Nesses, passe os arquivos pelo nome. Nunca use `related` nos e2e: todos importam o `AppModule`.

**Simulação de IA** (`ai-simulation-regression.test.ts`, cerca de 80 s; `ai-simulation-completion.test.ts`, cerca de 1 s): só quando mudar IA (`ai-turn`, `ai-simulation`, `simulate-ai-campaigns`), combate, `game-config/defaults.ts`, `test/fixtures/simulation/**` ou `test/fixtures/content/**`, ou a pedido do autor. Rode a `regression` num comando separado. Ao usar `related`, deixe-a de fora com `--exclude "src/infra/http/ai-simulation-*.test.ts"`.

## 4. Como rodar
Use a ferramenta Bash em segundo plano (`run_in_background`), com a saída num log do projeto. O hook de escopo só deixa ler dentro do projeto, e `*.log` já é ignorado pelo Git.

```
npx vitest run <arquivos> --reporter=dot --silent > .vitest/unit.log 2>&1
CONTENT_DIR=test/fixtures/content npm run test:e2e -- <arquivos> --maxWorkers=2 --reporter=dot --silent > .vitest/e2e.log 2>&1
```
- Se `.vitest/` não existir, crie com `mkdir -p .vitest`. Um log por comando, com nome próprio.
- **Sem `|` no comando:** ele esconde o código de saída.
- Quando terminar, confira o código de saída e leia só o fim (`tail -n 40 .vitest/unit.log`). Se falhou, procure a falha com Grep. Não apague o log: a próxima execução o sobrescreve.
- Não contorne nem afrouxe hooks e permissões.

**Paralelismo**
- Unitários não usam banco nem porta fixa: partes independentes podem rodar juntas, e junto de typecheck, lint, formatação e build.
- E2E: cada arquivo tem schema próprio no Postgres e porta livre, então não se misturam. O limite é a **carga**: com unitários ou build ao mesmo tempo, passam de 5 s e falham (devlogs 081, 283, 294). Rode os e2e **depois** dos unitários, do typecheck, do lint e do build, um comando de e2e por vez.
- E2E que falhou só por tempo: rode esse arquivo uma vez, sozinho, com `--no-file-parallelism`. Passou → informe a repetição. Falhou de novo → é falha.

**Banco (só e2e).** Confira com `docker compose ps` (leitura). Se o Postgres não estiver no ar, **não suba**: rode os unitários e peça ao autor para abrir o Docker Desktop e rodar `docker compose up -d postgres`. A tarefa fica aberta até os e2e passarem. No fim, diga ao autor o que ele pode derrubar.

**Problemas conhecidos do Vitest**
- "failed to find the runner" ou "Cannot read properties of undefined (reading 'config')": nenhum teste rodou. Repita uma vez.
- Se persistir, `--pool=vmForks` só nos unitários: nos e2e ele mistura o `CONTENT_DIR` entre arquivos (devlog 306).
- Falha que parece anterior à mudança: mostre a evidência (devlog ou `git log`) e informe; não a conte como verde.

## 5. `tudo` (só a pedido do autor)
`npm test` e, depois que terminar, `npm run test:e2e`, com os mesmos cuidados da §4.

## Saída
| Suíte | O que rodou | Resultado |
|---|---|---|
| unitários | n arquivos | x passando, y falhando |
| e2e | n arquivos | x passando, y falhando / "aguardando o banco" |

Abaixo, só as falhas (arquivo, teste e mensagem) e, se importar, o que **não** foi rodado. Resultado reaproveitado: diga que foi e de quando. Não corrija nada: quem chamou decide.
