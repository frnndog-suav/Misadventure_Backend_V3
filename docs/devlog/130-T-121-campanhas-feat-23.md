# 130 — Campanhas da FEAT-23

- **ID** — T-121 · **Data** — 2026-11-29 · **Status** — verificação do backend concluída, aguardando o frontend.
- **Referências** — CONTRATO v1.24, REQ-192 a REQ-195, devlog 129. Revisão de partida `293acae`.
- **Horas** — a preencher pelo autor.

## Preparação

`test/prepare-feat-23.cjs` gera em diretório temporário uma cópia do catálogo de teste com a dimensão `fixture.test-dimension`. A conclusão na Mina Velha exige uma cópia de cada um dos fragmentos `fixture.trade-a` e `fixture.trade-b`. A Mina Velha proíbe negociar. O Porto Cinzento permite isolar as trocas sem eventos automáticos da dimensão.

`test/run-feat-23.cjs` cria campanhas próprias pela API, prepara os estados iniciais pelo PostgreSQL e verifica respostas e persistência. O caso de combate usa o construtor de combate do build para preparar o save. A injeção de falha após o checkpoint é feita pelo E2E em instância isolada. Arquivos da etapa: os dois scripts, este devlog, seu índice, o registro de tempo, CONTRATO v1.25 e ROADMAP v1.15.

## Verificação

API real em `http://localhost:3336`, código da T-120 em `293acae`. O `/health` respondeu 200 e anunciou `contractVersion: "1.13"`. Os cenários foram conferidos pelo CONTRATO v1.24. O validador de conteúdo usado no boot aprovou o catálogo de 32 cartas.

| Percurso | Save executado | Resultado |
|---|---|---|
| Humano → IA com 0 PA | `adb399ce-531e-47b8-a891-f2a02bbb00a0` | Aceite altera os saldos de 10/10/10 para 8/12/10. Recusa posterior mantém bens e PA. Ambos retornam 200 com resultado explícito e sem oferta pendente. Reenvios preservam os recibos. O recibo de aceite também foi regravado sem os dois campos de negociação e devolvido no formato histórico. |
| IA → humano, aceitar | `0f33b2e8-0c8b-41de-9c63-59076e0d679c` | Oferta abre na r3. GET e nova sessão preservam revisão, oferta e prazo nulo. Duas chaves concorrem e só uma consome a oferta. A1 recebe B uma vez e retoma a rodada gravada. Reenvio integral, conflito de corpo e `staleTrade` verificados. |
| IA → humano, recusar | `bba9d4e8-0225-498b-9df7-9923438e9a5f` | Oferta abre na r3 e a recusa resolve na r5. A1 conserva A, com recibo e evento de resolução da oferta correta. |
| Duas pausas | `0c11df3c-63b0-4a29-8709-f8bee8aa9379` | Aceite da primeira oferta na r6 abre outra, com ID próprio. O recibo preserva o resultado anterior e entrega `tradeResolved` antes de `tradeOpened`. |
| IA → IA, aceitar | `9234172e-f15c-46b4-8124-5ba1164da312` | A1 começa só com A, A2 só com B. A1 termina com A e B e paga uma moeda a A2. Eventos `3-1` e `3-2` trazem abertura e resolução nessa ordem. Reenvio mantém recibo e snapshot. |
| IA → IA, recusar | `3dfdfac4-5ddd-455d-8d3e-c28d283c4631` | A1 oferece a Moeda da Sorte por uma moeda. A2 recusa. Tesouro e saldos 10/10/10 preservados. Abertura precede resolução, que precede o fim da vez. Reenvio preserva os eventos. |
| Equipamento e capacidade | `82fcac88-88fa-46b2-bc90-7ca38dacc505` | Projeção exibe estado padrão e modificado, inclusive no inventário da montaria, e omite o campo na carta de atributo. Com ambos os inventários cheios, a troca abre as vagas e conserva refino 4, encantamento, duas marcas de reparo e quebra. A carta de atributo entra na pasta da montaria. O lote sem saída recebe `inventoryFull`. |
| Equipamento em oferta | `3e496998-8227-45a9-bd14-a24e4da7c101` | A oferta da IA projeta o estado modificado da espada da montaria e o GET devolve a mesma oferta. |
| Bolsa | `accbf03e-1d72-4258-af29-c3a1bcac61f9` | Saldo final 13 com capacidade 12 recebe `purseFull` e mantém o snapshot. O lote bilateral que termina com 12 é aceito. |
| Restrições e save legado | `c81929c9-1b14-4ad2-a88d-93c71df17f6b`, `d59e6145-4097-4c0a-87b8-43749a4a4b51` | Combate, vez da IA, zona proibitiva e falta de alvo ocultam `negotiate` e projetam `tradeOptions: null`. O save v10 é lido com `pendingTrade: null`. Motivos e snapshots conferidos. O percurso humano também cobre corpo vazio, revisão velha, alvo inelegível e bem ausente. A oferta pendente bloqueia nova negociação com `choicePending`. |
| Revalidação | `ba325632-dea2-4bb1-aabe-c581dd27ce28` | Após remover B do convidado no save de teste, o aceite retorna `tradeOfferUnavailable`, com o membro correto e `assetUnavailable`. Oferta, bens, PA, revisão e RNG permanecem iguais ao snapshot anterior à requisição. |
| Cancelamento | Mesmos saves de IA → humano | Humano convidado recebe `choicePending` para a oferta corrente e `staleTrade` para ID divergente. O cancelamento pelo iniciador foi conferido no teste de domínio. |

Passaram os 12 percursos do roteiro, 24 E2E de avanço automático e 11 testes de negociação no domínio. A injeção do E2E confirmou `ACTION_ADVANCE_PENDING` após a persistência do consumo e, após recuperação pela sessão, `staleTrade` para a outra chave e reenvio integral da vencedora. O runner padrão falhou ao carregar o binding nativo do SWC, e as duas suítes passaram com configurações temporárias de transpilações do TypeScript e do Vite.

## Saves reservados para o frontend

Configure `VITE_API_URL=http://localhost:3336` e use MSW desligado. A dimensão é `fixture.test-dimension` e o RNG inicial é `[0,0,0,10]` em todos os saves. Os cinco primeiros começam na revisão 1, antes de abrir sessão.

| Save | ID | Roteiro e resultado esperado |
|---|---|---|
| Humano → IA | `15023f4b-de36-4415-85b7-67db8ab85c3e` | Abra a sessão. Com zero PA, negocie com A1 oferecendo 2 ouro. Espere aceite síncrono e saldos Lia/A1 de 8/12. Peça 2 ouro de volta sem contrapartida. Espere recusa e saldos preservados. |
| IA → humano, aceitar | `ba26fb79-c0d6-4869-ada1-7f175f0e7576` | Abra a sessão. A1 oferece uma moeda por B e pausa na r3. Reabra a sessão antes da resposta e confira a mesma oferta. Aceite e espere A1 com A e B, a resolução da oferta e a retomada da vez. |
| IA → humano, recusar | `8629d489-9a9c-40c8-955e-4b8fba2eb41a` | Abra a sessão para receber a oferta. Recuse e confira que Lia conserva B e A1 conserva A. |
| IA → IA, aceitar | `b9250080-df15-4a97-aae4-05a7fec7e2b4` | Abra a sessão e confira abertura antes da resolução no lote automático. A1 termina com A e B; A2 recebe uma moeda. |
| Equipamento | `1f7491bd-77e5-444a-bc63-d9743733b1c8` | Com inventários cheios, ofereça 1 moeda, a espada refinada e a carta de Força em troca do escudo de A1. Confira o estado das cópias, o aceite e a carta na pasta da montaria. Repetir a intenção sem liberar vaga em um save novo deve mostrar `inventoryFull`. |
| Equipamento em oferta | `3e496998-8227-45a9-bd14-a24e4da7c101` | A sessão já tem oferta na r3. Confira a espada da montaria com refino 4, encantamento e duas marcas de reparo. A oferta permite responder e permanece igual ao reabrir. |

## Retomada

A FEAT-23 está `implementado (BE)` no CONTRATO v1.25 e pronta no backend no ROADMAP v1.15. A T-121 e a FEAT aguardam a confirmação integrada. Manter disponíveis o PostgreSQL e a API na porta 3336.

## Retorno da validação integrada (FE 158)

O frontend confirmou aceite e recusa de IA para humano e o lote IA para IA. O HTTP direto confirmou a negociação a zero PA e a transferência com inventários cheios. A leitura de ações no frontend precisa usar members[].player.availableActions. O frontend rejeitou as duas projeções de equipamento por falta de active.

O apresentador HTTP aplica o cálculo de EquipmentState do inventário aos dois lados de tradeOptions e pendingTrade. O teste de regressão em drizzle-party-mapper.test.ts confirmou a falha antes do ajuste e passou com os 60 testes do mapper. O runner padrão falhou no binding nativo do SWC. Com configuração temporária do Vite, a suíte unitária registrou 1908 sucessos e uma falha em REQ-56 (movimento do ajudante). Build, typecheck e lint dos arquivos alterados passaram.

O roteiro run-feat-23.cjs agora valida active: false na espada quebrada e active: true na espada funcional em oferta. O modo reserve-equipment prepara um save para repetir a troca e outro para oferecer a espada sem pedir o escudo, esperando 409 ACTION_NOT_ALLOWED com reason tradeOfferUnavailable, cause inventoryFull e o ID de A1. A reabertura do save pendente exige uma chave nova, pois recibos anteriores preservam a resposta original. A FEAT-23 permanece em validação. A revisão servida e os IDs novos aguardam a API corrigida e o PostgreSQL.

### Verificação da correção na API real

Na revisão local `9070187`, os roteiros `equipamento` e `equipamento-pendente` passaram contra `http://localhost:3336` com PostgreSQL. O `/health` respondeu 200 com `contractVersion: "1.13"`. O save de controle `887eccbb-fa53-4cc1-8e47-54a65d5cbaf7` confirmou `active: false` na espada quebrada, a recusa `inventoryFull` com inventário cheio e o aceite da troca bilateral com estado persistido. A oferta pendente na r3 devolveu `active: true` para Fio de Brasa e permaneceu idêntica no GET.

| Cenário para o frontend | Save | Revisão inicial |
|---|---|---|
| Troca de equipamento com saída que libera vaga | `28aac63d-0f37-4f19-bbb8-3b2981248ae3` | 1 |
| Inventário cheio, sem saída de equipamento de A1 | `33e2c39d-c1b0-4c50-a611-2180e15bcdd8` | 1 |
| Equipamento em oferta, aguardando resposta | `438dfea7-55c1-41e3-a7f8-a43eee212000` | 3 |

A semente inicial é `[0,0,0,10]`. O PostgreSQL e a API na porta 3336 precisam continuar disponíveis para a validação integrada. A FEAT-23 e a T-121 aguardam o retorno do frontend, incluindo o cenário de negociação a zero PA após o ajuste da leitura de `members[].player.availableActions`.

### Retorno dos quatro cenários e divergência no catálogo

O frontend confirmou no Chromium, sem MSW, os quatro saves desta etapa: troca bilateral de equipamento com inventários em 1/1, recusa por falta de espaço em A1, reabertura da mesma oferta pendente com chaves distintas e negociação do humano com zero PA. Reportou também a regressão REQ-120 aprovada, 36 testes aprovados nas suítes afetadas e typecheck aprovado.

Ao abrir os quatro saves, o frontend exibiu “Servidor indisponível. Tente novamente.”. O GET de `fixture.old-mine` retornou 200 com `{ "kind": "forbidTrade" }` em `effects[0].activation[0]`, rejeitado pelo schema de zona do frontend. A revisão estática do schema de efeitos, da elegibilidade de negociação e dos testes de projeção do backend confirmou os dois formatos a propor para o contrato: a ativação de zona `forbidTrade`, sem campos adicionais, e `negotiate` em `members[].player.availableActions` do membro elegível. O marcador de zona impede negociar conforme REQ-192.

Esta revisão alterou apenas este devlog e usou os resultados integrados reportados pelo frontend. O CONTRATO v1.25 aguarda a confirmação dos dois formatos para a errata. A FEAT-23 e a T-121 seguem em validação até a abertura dos saves sem o erro de catálogo e o retorno dos cenários restantes da matriz da T-120 do frontend.

### Errata acordada com o frontend

O frontend confirmou os dois formatos observados na revisão `9070187`. O CONTRATO v1.26 documenta `forbidTrade` no catálogo de zonas, `negotiate` nas ações do membro elegível e a localização de `tradeOptions` e `pendingTrade` na raiz de `Party`. O ROADMAP v1.16 aponta para a nova revisão do contrato.

Etapa documental verificada com a revisão do diff e `git diff --check`. A validação integrada aguarda o ajuste do schema de zona, a abertura dos saves sem erro de catálogo e os demais cenários da matriz da T-120 do frontend.

### Preparação dos cenários restantes da T-120 do frontend

O frontend confirmou a abertura dos quatro saves com a API real e o MSW desligado após a errata. O modo `reserve-recovery` de `test/run-feat-23.cjs` prepara uma oferta após a retirada do fragmento do convidado, uma execução contínua de controle e duas ofertas para retomar por chave e por sessão. A retirada ocorre depois da abertura e antes de entregar o save. A comparação da recusa parte desse estado já alterado e deve preservar oferta, bens, PA, revisão e RNG.

Para o corte, o servidor local `test/serve-t91.cjs` usa o mesmo ponto de falha do E2E de REQ-195. O cabeçalho `X-T91-Cut-After-Ai-Turns: 0` no aceite deve retornar 500 com o consumo já persistido. Uma chave concorrente deve receber `ACTION_ADVANCE_PENDING` até a retomada. Depois, a ação original deve devolver 200 com o mesmo recibo em cada reenvio, a outra chave deve receber `staleTrade` e a transferência deve ocorrer uma vez, com estado e RNG equivalentes ao controle.

Prettier, ESLint, `node --check` e `git diff --check` passaram. Aguardam confirmação do PostgreSQL local, migração do banco dedicado, inicialização da API de preparação pelo autor e verificação integrada do roteiro. A URL servida, a revisão executada e os IDs novos serão confirmados nessa verificação.

### Verificação e entrega dos saves restantes

A API de preparação em `http://127.0.0.1:3391` respondeu 200 em `/health` com `contractVersion: "1.13"`. Build de `d35425c`, com a alteração local no roteiro de preparação. O banco dedicado `misadventures_t91` foi migrado pelo Drizzle ORM após erro `uv_os_get_passwd` no Drizzle Kit.

O HTTP direto e as leituras no PostgreSQL confirmaram a recusa por posse alterada com snapshot intacto. As duas retomadas retornaram 500 no corte, barraram outra chave com `ACTION_ADVANCE_PENDING`, concluíram na revisão 5 e devolveram repetidamente o recibo original. Uma chave diferente recebeu `staleTrade` após a conclusão. Controle e retomadas tiveram a mesma revisão, PA, saldos, fragmentos, RNG e sequência de tipos de eventos. A1 recebeu uma cópia de B e pagou uma moeda.

| Cenário | Save reservado | Revisão inicial |
|---|---|---|
| Revalidação com fragmento B já retirado durante a oferta | `6ebf4f5e-352d-4484-87c7-3cb0ae3747de` | 3 |
| Controle sem corte | `ac1b2ab9-e734-4648-86d7-988c2f74761e` | 3 |
| Corte e retomada pela chave original | `9cd00d83-abdc-4bf4-a217-d8dfda439420` | 3 |
| Corte e retomada por nova sessão | `dafd2309-7bd5-4ac5-97be-9d47e26940d6` | 3 |

Manter a API de preparação e o PostgreSQL ligados para o frontend. A FEAT-23 e a T-121 aguardam o resultado integrado.

### Retorno do frontend e repetição da retomada pela chave

O frontend confirmou a revalidação, o controle e a retomada por nova sessão contra a API real, com MSW desligado. Os dois percursos de retomada e o controle terminaram na revisão 5, com 3 PA, saldos Lia/A1/A2 de 11/9/10 e uma única cópia do fragmento B com A1. A captura HTTP da retomada pela chave original foi truncada. O GET e o PostgreSQL confirmaram a revisão 5 do save original.

O roteiro existente `node test/run-feat-23.cjs reserve-recovery` passou contra a API em `http://127.0.0.1:3391` e o banco `misadventures_t91`. O novo save para retomada pela chave original é `794f24ee-a677-4698-8cff-a6633b2831fd`, na revisão 3, com oferta pendente `3dbfbc5a-472c-4c61-8fe0-fc4ddd91e2a7` e semente inicial `[0,0,0,10]`. O roteiro também reservou os outros três cenários da matriz.

Manter a API de preparação e o PostgreSQL ligados. A validação integrada aguarda a captura do corte com HTTP 500, do bloqueio concorrente com HTTP 409 e `ACTION_ADVANCE_PENDING`, da conclusão com HTTP 200 pela chave original e da igualdade integral do recibo no reenvio. Depois da conclusão, a chave concorrente deve receber HTTP 409 com `staleTrade`. A FEAT-23 e a T-121 seguem abertas.

### Reenvio do recibo e saves da matriz restante (2026-11-29)

O frontend repetiu a retomada pela chave original no save `794f24ee-a677-4698-8cff-a6633b2831fd` com a sequência 500, 409 `ACTION_ADVANCE_PENDING`, 200, 200 e 409 `staleTrade`. O reenvio devolveu o mesmo JSON com outra ordem de chaves, porque o recibo volta do PostgreSQL. A comparação com as chaves ordenadas deu igualdade. O critério é o mesmo JSON, conforme CONTRATO §FEAT-04 (v0.12: ordem das chaves não garantida). O contrato não mudou.

O modo `reserve-matrix` de `test/run-feat-23.cjs` reservou 18 saves em `http://127.0.0.1:3391` (banco `misadventures_t91`, semente `[0,0,0,10]`). Os saves de projeção, o recibo histórico e o cancelamento já têm sessão aberta. O GET conferiu `tradeOptions: null` e a ausência de `negotiate` em combate, escolha pendente, vez da IA, zona proibitiva e sem alvo. O save legado calcula as opções. A escolha pendente usa a oferta da IA ao humano. Prettier, ESLint e `node --check` passaram.

### Retorno da matriz restante (2026-11-29)

O frontend confirmou os sete grupos contra a API real, exceto a pasta extra (devlog FE 158). No save `9f61d61e-dea8-4664-9acd-9897bd6ebab1`, a IA recusou a carta oferecida sem contrapartida. A recusa segue a REQ-194, pois a IA exige ganho próprio em missão, Pico ou ouro. O erro estava no roteiro entregue. No mesmo save, a oferta da carta com 1 de ouro foi aceita na revisão 4. A carta foi para a pasta extra da montaria de A1, com ouro final 9/11/10. O modo `reserve-extra-folder` reservou o save novo `62c2a522-ca18-4bbb-af64-ea95bc15e815` na revisão 1. Código e contrato sem mudança.
