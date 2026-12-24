# 280 — T-239 — Um inimigo por bloco (aditivo FEAT-04 / FEAT-13 / FEAT-31)

2026-12-24 · Concluída · SPEC-BACKEND v1.125 · CONTRATO v1.157 · Horas 1 (auto, 14:30–15:55 e 15:56–16:33)

## Objetivo

Cada bloco de `enemies` passa a ser um inimigo (README B.31 AE1 e AE2). Saem `Enemy.count` e `copyIndex`. O frontend aceitou o aditivo no CONTRATO v1.155.

## Decisões (D-228)

- `buildCard` e a leitura de arquivos expandem os blocos; as regras rodam sobre a carta expandida e `inputEnemyPaths` devolve o índice do corpo enviado. Pró: nenhuma regra conhece `count`. Contra: cada ponto que devolve problemas de carta enviada precisa traduzir o caminho.
- `content/` e as fixtures não foram regravados: a leitura converte, e a gravação seguinte de cada arquivo já sai sem `count`.
- Save v14, sem migração do Drizzle. A conversão roda no JSON das versões anteriores, sem o teto de 99.
- `distinct` compara os dados impressos do bloco, não mais o `blockIndex`.

## Arquivos

- Criados: `src/domain/catalog/enterprise/enemy-blocks/`, `src/infra/database/drizzle/mappers/one-enemy-per-block.ts`, `src/infra/http/controllers/replace-card/one-enemy-per-block.controller.e2e-spec.ts` e `test/prepare-one-enemy-per-block.cjs` (com `.d.cts`).
- Domínio: tipos da carta, integridade, `buildCard`, criar, substituir, importar, `combat/index.ts` e `party/index.ts`.
- Infra: `card-schemas.ts`, `load-content.ts`, `drizzle-party-mapper.ts` e `contract-version.ts` (1.156).
- Testes antigos: `count: 1` retirado; os que usavam 2 agora têm dois blocos; versão do save 14.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npm test
CONTENT_DIR=test/fixtures/content npm run test:e2e -- one-enemy-per-block
npm run validate:content -- content
```

O save do cenário 6 precisa ser criado **antes** de reconstruir a imagem do backend. Ele usa a imagem v1.151 noutra porta, com uma cópia das fixtures e o mesmo banco:

```bash
cd /d/Github/Misadventure_Backend_V3
export CONTENT="$(node test/prepare-one-enemy-per-block.cjs content)"
MSYS_NO_PATHCONV=1 docker compose run --rm -d --no-deps --name misadventures-lobos -p 3334:3333 -v "$CONTENT:/app/fixtures" -e CONTENT_DIR=/app/fixtures backend
until curl -sf http://localhost:3334/health; do sleep 1; done
export DATABASE_URL=postgresql://docker:docker@localhost:5432/misadventures
API_URL=http://localhost:3334 node test/prepare-one-enemy-per-block.cjs save
```

## Problemas

- A fixture de Lobos Uivantes não tem `steps` nos desfechos, e por isso não abre combate. O preparador os acrescenta na cópia e mantém `count: 2`.
- Quatro testes da FEAT-22 simulavam o catálogo com `count`; o save os recusava. Corrigidos os testes: o catálogo real nunca devolve `count`.

## Checks

- Unitários: 3020 passaram, 1 ignorado.
- E2E, suíte inteira: 679 passaram, 1 ignorado, 8 falharam. As 8 falham igual no commit `eb7a271`, numa cópia isolada. A maioria delas espera só a coleção `fixture`, mas `test/fixtures/content` também tem `123teste` e `xxx-123`. Não foram corrigidas.
- Os 826 saves do banco local, só leitura: todos abrem e regravam; os 89 combates abertos mantêm ids, vida, Vigor e ordem.
- Conteúdo real válido: 8 coleções, 779 cartas. Typecheck, build, domain-guard, ESLint e Prettier dos arquivos alterados sem erros.
- O preparador foi testado contra um servidor de teste com o código anterior. O comando `docker compose run` não foi executado pelo agente. Revisão feita pelo próprio agente, sem o `spec-reviewer`.
- API local atualizada pelo autor em 2026-12-24 (1.151 → 1.156), com as fixtures. O save do cenário 6, criado na 1.151 (`8de6d947-27f0-4349-b640-887cc9c8f899`), abriu na 1.156 com os mesmos ids, vidas (5 e 6) e ordem, `blockIndex` 0 e 1 e sem `count` nem `copyIndex`. O cenário 1 também foi conferido. Para o cenário 5, o save `375ef87c-05f6-43e5-a771-5b637b8a791e` tem os lobos no topo do baralho. Falta a validação do FE.

## Ponte com o frontend

Levar CONTRATO v1.156 e ROADMAP v1.123 (junta as duas v1.122, a daqui e a do FE, escritas em paralelo; o FE já tem a T-338 pronta com MSW). O cliente atual exige `count` e `copyIndex`: só atualizar o backend local junto com a T-338. Depois da atualização, um save regravado (v14) ou um arquivo de conteúdo editado não abre mais na versão antiga.

## Commit sugerido

`feat/one enemy per block (t-239)`

## Revisão 2026-12-24 — validação do frontend

O frontend informou que os oito cenários passaram contra a API real (health 1.156).

Copiados do frontend `docs/CONTRATO.md` v1.157 e `docs/ROADMAP.md` v1.124 (só situação, versão e histórico). Atualizados `docs/SPEC-BACKEND.md` v1.125, o índice e esta entrada. `CONTRACT_VERSION` continua 1.156, a versão implementada, porque formato e código não mudaram. Testes não foram rodados de novo. Sem pendências do aditivo. A API de teste e os dois saves citados em Checks podem ser descartados pelo autor.

Commit sugerido `docs/close one enemy per block after integrated validation (t-239)`
