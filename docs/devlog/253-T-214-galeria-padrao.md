# 253 — T-214 — Galeria padrão de avatares (FEAT-39)

2026-12-21 · aguardando verificação HTTP · Spec 1.100 · Contrato 1.124 · Horas a preencher

## Objetivo e decisões

Disponibilizar os 12 avatares em Novo jogo conforme REQ-273, REQ-274 e D-218. Copiei os WebP de assets-src/avatars do frontend por SHA-256, registrei dimensão e tamanho em content/assets.json e a ordem e os nomes em content/avatars.json. Em content/assets/ e thumbs/ entraram 11 pares. O Bruxo já existia com o mesmo hash. Os 12 arquivos conferem byte a byte com a origem. Sem migração ou alteração dos uploads.

## Testes e verificação

Os novos testes src/infra/content/default-avatars.test.ts e src/infra/http/controllers/list-avatars/defaults.e2e-spec.ts falharam com a galeria vazia antes da inclusão. Na mesma pasta do E2E, index.controller.e2e-spec.ts passou a definir test/fixtures/content explicitamente porque herdava o conteúdo real. O caso de borda mantém apenas Avatar A e Avatar B nesse teste.

Com PostgreSQL disponível para E2E, na raiz do backend em Git Bash, os comandos usados após cadastrar as imagens foram

```bash
cd /d/Github/Misadventure_Backend_V3
CONTENT_DIR=content npm run assets:thumbnails
npm run validate:content
npm test -- default-avatars file-avatar-catalog avatars-boot list-catalog-avatars
npm run test:e2e -- controllers/list-avatars
```

11 miniaturas geradas, 8 coleções e 779 cartas válidas, 21 unitários e 3 E2E aprovados.

## Pendências

A porta 3333 recusou a conexão. Com o backend do autor em CONTENT_DIR=content, conferir GET /catalog/avatars, HTTP 200, 12 itens iniciais de Alquimista a Patrulheiro com URLs de imagem e miniatura, seguidos de eventuais uploads. Depois avisar o frontend para T-305. T-215 separada, sem exclusões.
## Verifica??o HTTP e ponte com o frontend

Com o backend ativo, GET http://localhost:3333/catalog/avatars retornou 200. Os 12 primeiros itens conferem em ordem, id, nome, origem, assetId e URLs. As 12 imagens e 12 miniaturas servidas em localhost:8080 conferem byte a byte com o disco. Em seguida vieram tr?s itens de origem uploaded com o nome Imagem enviada. Nenhum foi removido. A classifica??o fica para T-215.

Aviso ao frontend para validar Novo jogo na T-305, sem altera??o de contrato. Aguardando retorno visual.

## Commit sugerido

`feat/add default avatar gallery (t-214)`
