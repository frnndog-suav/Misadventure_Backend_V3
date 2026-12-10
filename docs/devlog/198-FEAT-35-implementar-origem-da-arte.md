# 198 — Implementação da origem da arte

- **ID** FEAT-35 / FEAT-37 · **Data** 2026-12-10 · **Referência** REQ-241 / T-235 (FE), D-180 e D-181 · **Contrato** v1.88 → v1.89 → v1.90 §3 · **Horas** a preencher
- **Situação** concluída. Aditivo `validado` pela T-235 contra a API real v1.89 com MSW desligado.

## Objetivo e implementação

- Retomada do devlog 197. Dado um multipart com arquivo válido, validar as duas partes antes de consultar o hash. Quando uma parte estiver ausente, vazia ou repetida, responder `400 CONTENT_INVALID` com seu caminho e manter o armazenamento intacto.
- Dado um hash novo, registrar a origem aparada ou o par nulo na mesma publicação do asset. Quando dois uploads disputarem o mesmo hash, as duas respostas de sucesso refletem o primeiro registro concluído, inclusive com origem nula. Se a publicação falhar, o próximo pedido recebe a oportunidade de criar o registro com a própria origem. Nesse caso, o original e a miniatura já escritos podem ser reaproveitados pela tentativa seguinte, que grava os arquivos antes de publicar o catálogo.
- Dado um catálogo de versão anterior, preencher ambos os campos com `null` na leitura. Quando o backend reiniciar, editar o apelido ou reutilizar o asset em outra entidade, preservar a origem. Para importação, manter o registro existente e usar origem nula ao criar um hash novo. O export continua enviando o `AssetFile` com `id`, `contentType` e `base64`.
- O controller de upload valida o multipart. O domínio tipa o par no upload e inicializa origem nula em `asset-file.ts`. O catálogo em disco carrega o legado e publica o par em `assets.json`. A fila existente do editor coordena as mutações, e o presenter comum devolve os campos no upload, nas duas listagens e no PATCH.

## Verificações

- O novo teste unitário do REQ-241 falhou inicialmente pela ausência do par na resposta. Após a implementação, a suíte teve 2.484 aprovações e as mesmas seis falhas de fixture registradas no devlog 196. A rodada dirigida de upload, importação e catálogo teve 83 aprovações após os ajustes finais.
- O recorte HTTP de upload, listagem e importação teve 25 aprovações em seis arquivos com Nest, Multer e arquivos reais, PostgreSQL simulado e Sharp real no novo teste do REQ-241. Inclui reinício da aplicação no mesmo diretório e dois pedidos simultâneos com origens diferentes, vencedor sem origem e falha antes da publicação do catálogo. A falha é injetada bloqueando `assets.json.tmp` com um diretório enquanto o segundo pedido está pendente. O teste verifica o catálogo em memória, o arquivo publicado e a resposta posterior.
- O cache nativo do SWC recusou execução sob a conta do sandbox. As rodadas acima usaram uma configuração temporária do Vitest com transformação TypeScript e metadados de decorators.
- Com PostgreSQL real e schema isolado, os sete arquivos E2E do recorte passaram (26 testes). A rodada inclui `GET /health` com `contractVersion: "1.89"`.
- A suíte E2E completa com isolamento por processo teve 546 aprovações e dez falhas fora do recorte. As falhas envolvem dados da fixture e expectativas dos testes de catálogo, editor e criação de grupo.
- Build, typecheck, ESLint e Prettier nos arquivos alterados e `git diff --check` aprovados.

## Ambiente para a validação integrada

A URL prevista é `http://localhost:3334` e as imagens serão servidas em `http://localhost:8080/assets`. O PostgreSQL deve estar disponível primeiro para as migrações. O nginx deve apontar para a mesma pasta de assets que o backend. Em um terminal Git Bash do backend, prepare uma cópia descartável e deixe a aplicação rodando. O Nest deve imprimir `Nest application successfully started`.

```bash
cd /d/Github/Misadventure_Backend_V3
export ORIGIN_CONTENT="$(cygpath -m "$(mktemp -d)")"
export DATABASE_URL='postgresql://docker:docker@localhost:5432/misadventures'
cp -R test/fixtures/content/. "$ORIGIN_CONTENT/" &&
  docker compose -f docker-compose.yml -f - up -d --wait postgres assets <<'YAML' &&
services:
  assets:
    volumes:
      - "${ORIGIN_CONTENT:?Informe a pasta de conteudo}/assets:/srv/assets:ro"
YAML
  npm run db:migrate &&
  LAB_ENABLED=true PORT=3334 CONTENT_DIR="$ORIGIN_CONTENT" PUBLIC_ASSETS_URL=http://localhost:8080/assets CORS_ORIGIN=http://localhost:5173 npm run start:dev
```

Para conferir persistência, mantenha PostgreSQL e nginx no ar e reinicie o backend no mesmo terminal, com o mesmo `ORIGIN_CONTENT`.

```bash
cd /d/Github/Misadventure_Backend_V3
LAB_ENABLED=true PORT=3334 CONTENT_DIR="$ORIGIN_CONTENT" PUBLIC_ASSETS_URL=http://localhost:8080/assets CORS_ORIGIN=http://localhost:5173 npm run start:dev
```

## Dados para o frontend com MSW desligado

Configure `VITE_API_URL=http://localhost:3334`. Os arquivos de upload abaixo estão em `test/fixtures/assets/` no backend.

| Cenário | Dados e resultado esperado |
| --- | --- |
| Legado | O asset `b1ff9c8ea3a780bad09b346c423d2d0e46815926879b18e841d928376a946640.png` já existe em `test/fixtures/content/assets/`. As duas listagens devolvem origem nula. Reenviar seus bytes com uma origem devolve o mesmo ID e mantém os nulos. |
| Upload antes de salvar e persistência | Em uma carta nova, preencha alias `Bosque de Origem` e ID da origem conforme o formulário. Envie `red-4x2.png` antes de salvar. Confira o par no POST e nas duas listagens. Após reiniciar, vincule a arte a outro conteúdo, renomeie a entidade de origem e altere o apelido da arte. Confira a origem histórica e busque pelo alias, ID da origem e ID da imagem. |
| Reenvio e importação | Reenvie o PNG com outro par e confira o mesmo ID e origem. Use o PNG como capa de uma coleção de teste e exporte-a. A imagem embutida leva `id`, `contentType` e `base64`. Importe com substituição e confira a origem existente. Para o caso de hash novo, exclua a coleção e as outras referências ao PNG, exclua a imagem e importe o mesmo export. A imagem volta com origem nula. |
| Multipart inválido | Com arquivo válido, envie só `originAlias`, envie `originAlias` vazio com ID válido ou repita `originId` com alias válido. Espere `400 CONTENT_INVALID` nos caminhos `originId`, `originAlias` e `originId`, respectivamente. Repita com bytes já cadastrados. |
| Concorrência | Use `blue-1x1.webp` inédito em dois pedidos, com os pares `Bosque` / `bosque` e `Ruínas` / `ruinas`. Use `card-848x1264.png` em dois pedidos, um somente com arquivo e o outro com um par. Para cada hash, espere dois `201` com o mesmo ID e par e uma entrada na lista. A origem pode ser nula no segundo caso quando o pedido só com arquivo concluir primeiro. Os E2E exercitam o vencedor sem origem de forma determinística. |

## Ponte com o frontend

- CONTRATO v1.89 sincronizado integralmente pelo frontend. Com MSW desligado, a T-235 reportou aprovação do upload antes de salvar, da busca pelos três campos, do reenvio, do legado, das seis recusas de multipart inválido e dos dois pares de uploads concorrentes. No PNG maior venceu o pedido sem origem.
- Após o reinício pelo autor, `GET /health` retornou `200` com `contractVersion: "1.89"`. As duas listagens preservaram `Bosque de Origem` / `fixture.bosque-de-origem` no PNG vermelho e os dois nulos na imagem legada. O nginx retornou `200` para o arquivo legado.
- O frontend confirmou persistência na interface, vínculo como capa, alteração de apelido e preservação da origem na importação com substituição. A exclusão antes de recriar o hash retornou `409 CONTENT_IN_USE` devido a uploads de avatar e fundo do jogador no banco usado.
- Criado e migrado o banco separado `t235_origin_061454c6` no PostgreSQL local. A consulta a `player_uploads` retornou zero. O laboratório precisa reiniciar com esse banco, mantendo `ORIGIN_CONTENT` e nginx. A T-235 ainda precisa confirmar a exclusão e a importação que recria o hash com origem nula.
- Após a troca de banco, `GET /health` retornou `200` com a v1.89 em `http://localhost:3334`. A API mostrou lista de fundos vazia, nenhum avatar associado ao PNG e origem histórica preservada. O nginx serviu o PNG com `200`. Cenário final liberado para o frontend.
- A T-235 confirmou `204` na exclusão da coleção e do PNG, ausência do hash na biblioteca e `201` ao reimportar o mesmo export v2. O asset voltou com o ID original e com `originAlias` e `originId` nulos nas duas listagens. A coleção recriada ficou no ambiente isolado com o PNG como capa. Evidência no devlog FE 329.
- O backend recebeu o CONTRATO v1.90 integral, conferido por SHA-256. A revisão registra a validação da API v1.89 nos §§3 e 5. O autor já pode parar o Nest da porta 3334, PostgreSQL e nginx usados nesta validação.
