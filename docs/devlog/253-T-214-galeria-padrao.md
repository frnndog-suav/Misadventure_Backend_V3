# 253 — T-214 — Galeria padrão de avatares (FEAT-39)

2026-12-21 · concluída · Spec 1.100 · Contrato 1.124 · Horas a preencher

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

## Verificação HTTP e ponte com o frontend

GET /catalog/avatars retornou 200. Os 12 primeiros itens conferem em ordem, ID, nome, origem e URLs. As 24 imagens e miniaturas servidas conferem byte a byte com o disco.

T-305, devlog 438 do frontend, Chromium sem MSW. Aprovados os 12 avatares, ordem, imagens, miniaturas, seleção, retrato, fechamento e reabertura do modal, sem Avatar A/B. Demais cenários da T-305 pendentes. O 404 do primeiro upload segue na T-215.

## Commit sugerido

`feat/add default avatar gallery (t-214)`
