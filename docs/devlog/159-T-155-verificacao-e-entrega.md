# 159 — T-155: verificação real e entrega para a T-178

- **ID** — T-155 (FEAT-37) · **Data** — 2026-12-03 · **Status** — concluída · **Spec** — v1.49 → v1.50 · **Contrato** — v1.51 → v1.52 · **Horas** — a preencher

## Objetivo

Verificar REQ-214 a REQ-218 e os cenários de FEAT-37 na API real com o laboratório habilitado. Entregar os dados iniciais, arquivos e roteiro à T-178.

## Ambiente e restauração

O gerador copia `test/fixtures/content` para uma pasta nova. Use Node 22 ou superior e Git Bash. O PostgreSQL atende ao backend, e o nginx serve as imagens da mesma cópia para o editor. Libere as portas 3333 e 8080 se estiverem ocupadas por outro ambiente.

Execute no backend e guarde o caminho impresso. O PostgreSQL fica disponível antes das migrações. O Nest confirma a inicialização com `Nest application successfully started`.

```bash
cd /d/Github/Misadventure_Backend_V3
export DATABASE_URL='postgresql://docker:docker@localhost:5432/misadventures'
export T155_CONTENT="$(node docs/devlog/fixtures/t-155/scenarios.mjs prepare | node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).content.replaceAll(String.fromCharCode(92), "/")')"
test -d "$T155_CONTENT/assets" &&
printf 'CONTENT_DIR=%s\n' "$T155_CONTENT" &&
docker compose -f docker-compose.yml -f docs/devlog/fixtures/t-155/compose.yml up -d --wait postgres assets &&
npm run db:migrate &&
LAB_ENABLED=true CONTENT_DIR="$T155_CONTENT" PUBLIC_ASSETS_URL=http://localhost:8080/assets PORT=3333 npm run start:dev
```

Para restaurar o estado inicial, pare o backend e repita o bloco. O gerador cria uma cópia nova, e o Compose atualiza a pasta de imagens do nginx. Para testar persistência do apelido, mantenha a cópia e reinicie somente o backend no mesmo terminal.

```bash
cd /d/Github/Misadventure_Backend_V3
LAB_ENABLED=true CONTENT_DIR="$T155_CONTENT" PUBLIC_ASSETS_URL=http://localhost:8080/assets PORT=3333 npm run start:dev
```

## Dados e resultados esperados

| Dados na pasta gerada | Estado e verificações |
|---|---|
| `red-4x2.png` | Asset legado `b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png`. Vínculos com `t155-seed.publicada` (Árvore publicada) e `t155-seed.rascunho` (Montanha rascunho). Buscar pelos dois nomes na tela. Salvar o apelido Arte de Verificação, reiniciar e reenviar o PNG. Conferir o mesmo ID e apelido. Limpar com `null` mantém os dois vínculos. |
| `mixedCards.json`, `free.json` | Alvo `t155-seed`, com `ocupada` existente e `livre` ausente. A prévia devolve `rejected / accepted / rejected` e mantém o estado. Antes de confirmar, crie `livre` em outra aba ou envie `free.json` por POST a `/lab/content/collections/t155-seed/cards`. Confirme o lote integral. As duas primeiras posições retornam `CONTENT_ID_TAKEN` e a terceira `CONTENT_INVALID`. |
| `mixedCollections.json`, `blue-1x1.webp` | `fixture` já existe. `t155-nova` inclui a imagem inédita `86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp`. A prévia devolve `rejected / accepted / rejected` e a imagem continua ausente. A confirmação importa apenas `t155-nova` e cria a imagem sem apelido. O erro de `t155-invalida` aponta `collections.2.cards.0`. |
| `embeddedKnown.json` | Com apelido ativo no PNG legado, importe o export v2 com os mesmos bytes. ID e apelido persistem, e aparece o vínculo `t155-conhecida.arte`, Arte importada. |
| `oversized.json` | Coleção existente com 500 posições e unidade incompleta com uma posição. As duas rotas respondem `400 CONTENT_INVALID` com campos de erro. |
| `ordered.json` | `t155-antes` referencia `t155-depois`, indisponível nessa posição. `t155-usa-anterior` referencia a mesma coleção após sua aceitação. A prévia devolve `rejected / accepted / accepted` e a confirmação devolve `rejected / imported / imported`. |
| `failure.json` | Execute antes de `mixedCollections.json` em uma cópia limpa. A prévia aceita as quatro coleções. Com o backend iniciado, o roteiro cria `<CONTENT_DIR>/t155-falha/obstruction.txt` para ocupar o destino da coleção com um diretório não vazio. A coleção segue ausente do catálogo em memória. Na confirmação, a segunda unidade falha na escrita da coleção, após processar as imagens. Esperado `imported / rejected / rejected / imported`. A segunda retorna `CONTENT_WRITE_FAILED` com `fields: []`. A terceira perde a referência. A imagem inédita desaparece do catálogo e do disco, e a compartilhada permanece. O roteiro remove a obstrução em `finally`. |

Na T-178, confira o aviso sobre a prévia informativa e os resultados efetivos por posição com o MSW desligado. Para verificar as rotas do backend, execute `before-restart` em outro terminal. Após o reinício, execute `after-restart` com o mesmo caminho.

```bash
cd /d/Github/Misadventure_Backend_V3
read -r -p 'CONTENT_DIR descartável: ' T155_CONTENT
node docs/devlog/fixtures/t-155/scenarios.mjs before-restart "$T155_CONTENT"
```

```bash
cd /d/Github/Misadventure_Backend_V3
read -r -p 'Mesmo CONTENT_DIR: ' T155_CONTENT
node docs/devlog/fixtures/t-155/scenarios.mjs after-restart "$T155_CONTENT"
```

## Arquivos

- `fixtures/t-155/scenarios.mjs` gera os dados e verifica as respostas HTTP e o conteúdo em disco.
- `fixtures/t-155/compose.yml` monta no nginx as imagens da cópia descartável.
- `CONTRATO.md` v1.52 e `ROADMAP.md` v1.44 registram a situação da FEAT-37. `SPEC-BACKEND.md` v1.50 registra a conclusão da bateria de backend. A constante e o E2E de `GET /health` acompanham o CONTRATO v1.52.

## Checks

- Build e verificação sintática do roteiro passaram. O gerador produziu dois arquivos de imagem e sete exemplos JSON. O validador do backend aceitou a cópia inicial com 4 coleções e 33 cartas.
- 73 testes focados passaram em 7 arquivos, incluindo a suíte HTTP isolada de lotes. A configuração padrão do Vitest falhou ao carregar o SWC no Windows. A execução focada usou configuração temporária com transpile TypeScript, metadata de decorators e aliases.
- Com o PostgreSQL confirmado, 10 testes E2E passaram em 2 arquivos usando o setup com schema temporário. A bateria inclui os lotes e o cenário de rotas indisponíveis com o laboratório desligado, em processo do runner.
- API real em `http://localhost:3333` com laboratório habilitado. `GET /health` respondeu `200` com `status: "ok"` e `contractVersion: "1.47"` durante a bateria funcional. Na cópia `t155-Sdohqc`, a imagem legada trouxe apelido nulo e os dois vínculos, e o PNG servido pelo nginx conferiu com o hash esperado. Apelido, reenvio e limpeza passaram após reinício.
- Prévias preservaram a árvore e os hashes dos arquivos. A criação concorrente de `livre` mudou o resultado da confirmação. Ambas as rotas recusaram as 501 posições. A importação parcial v2 deixou a coleção existente intacta, publicou a imagem inédita no nginx e apontou o caminho absoluto da posição inválida. A importação do hash conhecido preservou o apelido e acrescentou o vínculo. As referências v1 obedeceram à ordem do lote.
- No Windows, o primeiro bloqueio com um arquivo simples foi substituído pelo rename do backend. Removemos as gravações desse ensaio pela API. Com um diretório não vazio, a escrita falhou como planejado, retornou `CONTENT_WRITE_FAILED` com `fields: []`, reverteu catálogo e arquivo da imagem exclusiva, recusou o dependente e importou a unidade independente. A suíte HTTP isolada verificou que a imagem já estava no disco e no catálogo no momento da falha injetada.
- Ao final, a API removeu as coleções, a carta e a imagem criadas pelos cenários, e restaurou o apelido nulo com os dois vínculos. O gerador cria uma cópia nova para reproduzir também o arquivo de catálogo legado sem a chave `nickname`.
- O E2E de `GET /health` passou com PostgreSQL. Após o reinício pelo autor, a instância de entrega confirmou `200 {"status":"ok","contractVersion":"1.52"}`, os três registros iniciais de `t155-seed`, o único asset com apelido nulo e dois vínculos, e a resposta do nginx com o hash esperado.

## Ponte com o frontend

O CONTRATO v1.52 registra a FEAT-37 como `implementado (BE)`. A situação `validado` depende do retorno da T-178.

A instância da T-178 está em `http://localhost:3333` e as imagens em `http://localhost:8080/assets`. Os arquivos gerados nesta sessão estão na pasta pai do `CONTENT_DIR` (`t155-Sdohqc`). Mantenha backend, PostgreSQL e nginx disponíveis durante a validação.

## Encerramento da FEAT-37 — retorno da T-178 (2026-12-03)

- A T-178 passou no Editor com MSW desligado e API real (SPEC-FRONTEND v1.71, devlog 223). Os cenários de lote incluíram o limite de 501 posições, ordem de referências e reversão de falha recuperável.
- Após o reinício com a mesma cópia `t155-Sdohqc`, o health confirmou 1.52. O Editor encontrou Arte de Verificação, e o reenvio de `red-4x2.png` retornou 201 com o mesmo ID e apelido. O catálogo permaneceu com uma imagem. A limpeza com `nickname: null` retornou 200 e preservou os vínculos `t155-seed.publicada` e `t155-seed.rascunho`.
- CONTRATO v1.53 e ROADMAP v1.45 registram a validação nos dois lados. A constante e o E2E do health acompanham a nova versão. O E2E passou com PostgreSQL e schema isolado em configuração temporária com transpile TypeScript, após falha do carregamento nativo do SWC na configuração padrão.
- Pendente a sincronização integral dos dois documentos no frontend. A pausa anterior ao Momento 3 continua vigente.

## Commit sugerido

`docs/verify and hand off feat-37 (t-155)`
