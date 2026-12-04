# T-194 (FE) — Restrições de pagamento no backend

- **Data** — 2026-12-04
- **Status** — implementado (BE), aguarda validação do frontend
- **Referências** — REQ-195 do frontend, SPEC-BACKEND v1.53, CONTRATO v1.62, devlog 169. Revisão inicial `6eedeaa`.
- **Horas** — a preencher pelo autor

## Implementação

- O catálogo e a validação de conteúdo aceitam `restrictPayment`. O domínio reúne os bloqueios das fontes ativas e os apresenta em `PlayerState.paymentRestrictions`.
- Preparar informa a instrução geral e as escolhas manuais por índice. O pagamento simula a alocação sobre cópias distintas e filtra as cartas com qualquer atributo bloqueado. Eventos e missões mantêm o ledger e filtram as candidatas da parte em aberto.
- As recusas do pagamento reavaliam a intenção com as regras anteriores para preservar a precedência. O backend cobra deslocamento na origem e conserva os destinos no mapa quando PA está bloqueado. O status `whileInThisZone` acompanha a zona do membro no save v11 e expira na saída, no deslocamento forçado e na troca de dimensão.

## Arquivos

- Modelo e validação em `src/domain/catalog/enterprise/{value-objects/effect,effect-rules,catalog-integrity}` e `src/infra/content/effect-schemas.ts`.
- Projeção e execução em `src/domain/campaign/enterprise/{payment-restrictions,effect-payment,activatable-effects,available-actions,combat,random-event,blacksmith,zone-quests,entities/party,player-status}`, nos casos de uso da campanha e no `PartyPresenter`.
- Leitura e gravação do status no `DrizzlePartyMapper`. Testes focados no domínio, na projeção, no mapper, no mentor e no E2E de efeitos da FEAT-11.
- Spec e catálogo de efeitos atualizados com os critérios acordados.

## Verificação

- Typecheck e ESLint dos arquivos TypeScript alterados aprovados. A validação de conteúdo passou com três coleções e 71 cartas.
- A suíte unitária executou 2164 testes no primeiro passe completo após as correções, com 2142 aprovações e 22 falhas preexistentes, reproduzidas em `6eedeaa`. As falhas são de fixtures de conteúdo (5), saves legados nos mappers (16) e autoria da vez (1). O teste adicional de Vigor e de atributos acumulados passou na bateria focada de restrições.
- Os testes focados verificaram índices 0 e 2 em Preparar, duas cópias distintas, indisponibilidade com uma única cópia, carta mista, classificação dos dois tipos de requisito, sorteio, descarte integral, ouro do mentor, Vigor, recusa do movimento com zero PA e expiração após deslocamento forçado. Os testes de reabertura pelo mapper verificaram projeção, motivos distintos de recusa com 3 e 0 PA e igualdade do save após a intenção recusada.

## Verificação HTTP e retomada

- Supertest com NestJS no runner e schema isolado no PostgreSQL local. Passaram 54 de 55 testes na bateria de efeitos, eventos, missões, combate e saúde. O E2E legado de REQ-107 falhou ao ler a fixture v6, cujas quatro chaves de configuração de simulação da IA são recusadas pelo schema legado. O mesmo erro já ocorria nos testes de mapper da revisão inicial.
- Com 3 PA, o POST de saída retornou `paymentRestricted`. Com 0 PA, retornou `noActionPoints`. Ambos preservaram os destinos e a linha completa do save. Após reabrir o save e sair por uma rota ofertada pela projeção, o bloqueio local expirou e o permanente continuou ativo.
- O `GET /health` confirmou o contrato v1.62 no runner. Para validar no frontend, disponibilizar o backend v1.62 e levar a cópia integral de `docs/CONTRATO.md`. Executar os cenários da seção “Restrições de pagamento” com MSW desligado e trazer os resultados por cenário.

## Saves para a retomada do frontend

O frontend validou parte do contrato por HTTP direto no devlog 239. Em 2026-12-04, o backend criou os saves descartáveis abaixo na API v1.62 em `http://localhost:3333`. Os estados iniciais foram preparados no PostgreSQL apenas nos saves novos. As verificações usaram GET e POST públicos. Após os POSTs de sucesso de verificação, os saves de entrega voltaram ao estado indicado na tabela. Nenhuma carta base ou configuração global foi alterada. O conteúdo novo está na coleção `t194-payment`.

Faça `GET /parties/{id}` antes de cada sequência e consulte `members[0].player`, `randomEventEncounter` e `combat`. Todas as intenções vão para `POST /parties/{id}/actions`. Para requisitos, envie `type: "payEventRequirement"`, o `encounterId` atual e o `requirementId` indicado. Nas seleções manuais de evento, use `payment: { "handCards": ["t194-h1"] }`, trocando a cópia conforme a tabela. Em Preparar, use `type: "prepare"`, `operation: "activate"`, o `cardId` e `effectIndex: 0`. Os IDs manuais de Preparar são os do catálogo.

| Cenário | ID do save | Intenção e resultado esperado |
| --- | --- | --- |
| 1 — Símbolos | `9ffa600d-e6c4-4962-9a6f-c791b25ed77e` | Evento `t194-payment.two-requirements`, requisito `symbols`. A mista `t194-payment.forca-sanidade` (`t194-h1`) recebe 409 com `attributes: ["sanity"]`. `base.strength-basic` (`t194-h2`) é a única elegível e paga com 200. |
| 2 — Mentor | `0c5ec722-567c-4d28-b139-403a7f2dd6c1` | `{"type":"trainWithMentor","classId":"mage"}` recebe 409 com `costKinds: ["payGold"]`. |
| 2 — Combate | `89c5ce8b-e568-4e21-aa5d-988062a4b4b5` | Combate `base.goblin-raiders`. Envie `escapeCombat` com `combat.id` como `combatId` e `combat.turn.id` como `turnId`. A fuga exibe `unavailableReason: "paymentRestricted"` e o POST recebe 409 com `costKinds: ["spendVigor"]`. |
| 2 — Dois atributos | `9f682d1e-3d3b-4273-bc1d-c77350b9869a` | Evento `t194-payment.union-discard`, requisito `discard`. `t194-payment.sanidade-destreza` (`t194-h3`) recebe 409 com Sanidade e Destreza em `attributes`. As projeções dos três saves reúnem Ouro, Vigor, Sanidade e Destreza. |
| 3 — Integral bloqueado | `5fd4a11e-010e-4788-a200-05738795237b` | Evento `t194-payment.whole-hand`, requisito `whole`. Envie sem `payment`. A carta mista de Força e Sanidade torna o descarte integral impagável. Esperar 409 com `attributes: ["sanity"]`. |
| 3 — Integral controle | `370b2727-c2b8-4e30-aa4f-0f769c2036f2` | Mesmo evento e mesma mão sem bloqueio. Envie `whole` sem `payment`. Esperar 200 com as duas cópias no recibo do encontro. |
| 5 — Saída sem PA | `47e87c69-83e1-46ff-a36a-37a8341e38cb` | Em `base.elderoak-grove`, ative `t194-payment.respawn`. O nocaute leva o membro a `base.harbor-town` na mesma resposta, sem cobrar PA pela travessia. O bloqueio local de PA expira e `payGold` permanece. O nocaute encerra a vez pelas regras normais. |
| 6 — Uma cópia | `d646e523-ab05-4b94-b308-d882c1d01fe8` | `t194-payment.choices` fica fora de `activatableEffects`. Uma única cópia de `base.valor-and-guile` não cobre as duas escolhas. |
| 6 — Duas cópias | `8b172a51-f9d0-47bd-9cff-357786873562` | `t194-payment.choices` projeta os índices 0 e 2, cada um com uma candidata `base.valor-and-guile` e instrução própria. Ative com `payment.handCards: ["base.valor-and-guile", "base.valor-and-guile"]`. Esperar 200 e duas cópias gastas. |
| 7 — Já faltava cópia | `2d58e6e2-ca7d-42aa-b7fc-f095b6db3315` | Ative `t194-payment.random-two` sem `payment`. Uma única Força já era insuficiente. Esperar `paymentInvalid`. |
| 7 — Faltou após filtro | `15063227-72bb-4807-8737-74fefe1be7c1` | Mesmo POST. Há duas Forças, uma com Sanidade. Esperar `paymentRestricted` com `attributes: ["sanity"]`. |
| 3/7 — Sorteio permitido | `3dcf15fd-c208-46f3-b249-96fcb41a042d` | Mesmo POST. Há duas Forças puras e uma mista. Esperar 200, gastando as duas puras e preservando a mista. |
| 7 — Parte já aceita | `d576a61c-6072-40ce-973f-eec0e32aba30` | Evento `t194-payment.random-parts`, requisito `random-parts`, já tem um recibo. Envie a segunda parte sem `payment`. Esperar 409 com `attributes: ["sanity"]` e recibo anterior intacto. |
| 8 — Bloqueio por símbolos | `a2ff8360-148f-4fe5-a50e-83f4219526d4` | Evento `t194-payment.two-requirements`. `symbols` recebe 409 com `costKinds: ["attributes"]`. `discard` aceita `t194-h1`. |
| 8 — Bloqueio por descarte | `715be4d5-0974-4772-8098-07bfa87e57b0` | Mesmo evento. `discard` recebe 409 com `costKinds: ["discardFromHand"]`. `symbols` aceita `t194-h1`. |
| 9 — Antes e depois | `ea01935b-d46a-41ca-877f-83f565e8f82b` | Em `symbols`, `t194-h1` (Força e Sanidade) começa inelegível. Envie `giveUpEvent` com o encontro atual, `move` para `base.dwarven-deeps`, `startEvent` e `revealEvent` com o novo `encounterId`. No mesmo evento `t194-payment.two-requirements` na nova zona, `symbols` volta a listar `t194-h1` e Ouro segue bloqueado. |

As recusas verificadas no backend preservaram a linha inteira dos saves, inclusive `rngState`, `savedAt` e o ledger no cenário 7. A saída sem PA e o descarte integral de controle retornaram 200. A validação da interface fica com o frontend. Mantenha o aditivo em `implementado (BE)` até receber a confirmação da T-194.

## Reentrega para revalidação da interface

- **Data** — 2026-12-04
- **Horas** — a preencher pelo autor
- **Ambiente** — PostgreSQL local e API em `http://localhost:3333`. O `GET /health` confirmou o CONTRATO v1.62.
- **Restauração** — oito saves tinham avançado em ações aceitas. Os estados de entrada foram reconstituídos no PostgreSQL com apoio dos recibos de sessão, mantendo os 16 IDs da tabela. Os saves reconstituídos têm novas revisões e datas de gravação. Os recibos documentam a projeção inicial e não constituem snapshots integrais do estado interno.
- **Verificação** — os 16 GETs retornaram 200, com `restrictPayment` ativo em 13 saves. Os oito percursos reconstituídos passaram pelos POSTs de sucesso da tabela e retornaram ao ponto de entrada. Em Preparar, uma cópia manteve o efeito indisponível. Duas cópias projetaram os índices 0 e 2 e a ativação gastou ambas.
- **Arquivo** — este devlog. A API e o PostgreSQL precisam ficar disponíveis para a nova rodada com MSW desligado. A T-194 segue aberta e o aditivo aguarda a validação do frontend.

## Retorno da revalidação em partida

- **Data** — 2026-12-04
- **Horas** — a preencher pelo autor
- **Referência** — devlog 239 do frontend, T-194, complemento FEAT-11 / FEAT-37 do CONTRATO v1.62.
- **Ambiente e resultado** — Chromium com MSW desligado e API real em `http://localhost:3333`. Os 16 saves abriram pela interface, incluindo os 13 com `restrictPayment` ativo. Todos os cenários da reentrega passaram. A saída bloqueada com 3 e 0 PA foi confirmada na rodada anterior.
- **Preparar** — a ficha separou instruções e candidatas nos índices 0 e 2. Cada cópia pagou um único custo. O POST com dois IDs iguais retornou 200 e esvaziou a mão. O teste de componente com IDs distintos confirmou a ordem 0 → 2. Com uma cópia, a ativação ficou indisponível.
- **Persistência** — as recusas preservaram os dados retornados pelos GETs, inclusive `savedAt`. Oito saves descartáveis avançaram nas ações aceitas.
- **Situação** — fluxo em partida validado. A autoria de restrições no Editor continua pendente na T-194. O aditivo permanece em `implementado (BE)` até o retorno dessa validação.
- **Arquivo** — este devlog.

## Retorno da validação de autoria e encerramento

- **Data** — 2026-12-04
- **Horas** — a preencher pelo autor
- **Referência** — seção “Autoria no Editor” do devlog 239 do frontend, T-194 e REQ-195 do frontend.
- **Ambiente** — Chromium com MSW desligado e API real em `http://localhost:3333`. O `GET /health` confirmou a versão implementada 1.62.
- **Autoria** — criação (201), edição (200) e reabertura preservaram os filtros selecionados e `whileInThisZone`. O catálogo publicado e o JSON exportado refletiram a edição. A prévia aceitou zona com uma ou ambas as listas preenchidas, montaria com custo executável e a coleção exportada.
- **Caso de borda** — a prévia recusou listas ausentes, ambas vazias, duplicatas e valores desconhecidos. Também recusou combinações incompatíveis de custo, gatilho e duração. O Editor exibiu os caminhos retornados pela API, inclusive o campo de duração da carta na prévia da coleção. As prévias ficaram sem gravação e a coleção descartável foi removida com HTTP 204.
- **Verificações do frontend** — 574 testes automatizados, três testes de navegador com MSW, typecheck, ESLint e Prettier passaram, conforme devlog 239.
- **Situação** — autoria e fluxo em partida validados. T-194 concluída e aditivo FEAT-11 / FEAT-37 marcado como `validado` no CONTRATO v1.63. A versão implementada e exercitada na API é 1.62. Resta sincronizar a cópia integral do contrato no frontend. O Momento 3 permanece bloqueado conforme ROADMAP §3.
- **Arquivos** — `docs/CONTRATO.md`, `docs/devlog/README.md` e este devlog.
