# 171 — Revisão dos efeitos embutidos

- **Etapa** — T-192 (FE), FEAT-37, REQ-194 da SPEC-FRONTEND. Na SPEC-BACKEND, REQ-194 trata de negociação da IA.
- **Data** — 2026-12-04. Revisão concluída. Horas a preencher, duração `null`.
- **Referências** — Devlog 245 do frontend e CONTRATO v1.63, §2.16, FEATs 11, 12, 13 e complemento FEAT-11 / FEAT-37.

## Resultado da revisão

| Origem, alvo e fase | Ativação e duração | Cenário existente |
| --- | --- | --- |
| Habilidade da montaria, próprio jogador, Preparar fora de combate | `heal + immediate + mark: null` cura uma vez no uso autorizado. O teto é a vida máxima. A via de aventura exige alvo `self` e configuração elegível para fora de combate. Efeito direto com custo que falha é omitido. | `mount.test.ts`, REQ-157, linha 190. Vida 18 → 19, sem gasto de PA ou avanço do RNG. |
| Desfecho de evento aleatório, participante, êxito ou revés | `heal + immediate + mark: null` cura uma vez quando o passo é alcançado. Pausa para recompensa preserva o cursor. Se o participante estiver caído, a cura comum restaura zero PV. | `random-event.test.ts`, REQ-114/115, linha 1006, cura antes e depois das recompensas no êxito. REQ-126/127, linha 2230, revés após pagamento fatal com e sem pausa. |
| Desfecho de combate, participante processado, vitória ou derrota | O catálogo aceita `heal` com as durações de desfecho admitidas. O executor remove a ativação em solo e em grupo. Um passo só de cura termina sem alterar PV ou criar status. Num passo misto, seguem as ativações restantes e a duração delas, quando aplicável. | Filtro explícito em `Party.applyEventOutcomeEffect`. O teste de derrota na linha 887 de `random-event.test.ts` cobre a execução do revés antes do respawn. O cenário HTTP REQ-182/D-156 cobre recompensa pendente. Não foi localizado cenário que isole a supressão de cura em vitória ou derrota. |
| Habilidade de montaria em combate, alvo próprio, uso ativo | `heal + immediate` cura no uso da habilidade. | `mount.test.ts`, REQ-157, linha 276, e cenário HTTP REQ-182/D-156 de cura ou dano de montaria. |

`checkEventOutcomeEffect` é comum aos desfechos aleatórios e de combate. Aceita `restrictPayment`, `gainGold`, `loseGold`, `heal`, `loseLife`, `restoreVigor`, `gainPeak`, `modifierFlat`, `modifierPercent`, `drawCards`, `removeDebuffs` e `removeBuffs`. Rejeita variantes fora da lista e durações fora de `immediate`, `untilEndOfTurn`, `untilStartOfNextTurn`, `forOwnTurns`, `untilEndOfRound`, `forRounds`, `untilLeaveZone`, `whileInThisZone`, `infinite`, `untilPartyEnd`, `untilEventPhaseEnd` e `untilEventEnd`. Marca em efeito imediato, ausência de marca em efeito com duração e `restrictPayment` imediato também são rejeitados. Remoção de status direcionada a outro alvo passa pelo filtro de forma quando válida, mas é ignorada pelo executor de desfecho.

Em evento aleatório, uma duração admitida com marca pode registrar status. A cura continua pontual, no passo. `untilEventPhaseEnd` fica vinculada à fase executada e, assim como `untilEventEnd`, é removida na conclusão do encontro. O fechamento de desfecho de combate solo não faz essa limpeza de evento aleatório. A expiração dessas durações em desfecho de combate com outros efeitos permanece sem comprovação para autoria. Na vitória em grupo com ajudantes, Pico, Vigor e ouro ganhos são calculados em separado e retirados da execução por passo.

Em habilidade contínua, a duração configurada na habilidade substitui a do efeito. O registro de status com marca precisa ser cruzado com o consumidor da ativação e da expiração. O contexto de combate tem executores distintos para beneficiário jogador e oponente. O complemento FEAT-11 / FEAT-37 confirma `restrictPayment` em fontes executáveis nos termos do aditivo, incluindo `whileInThisZone` e expiração ao sair da zona, com evidência no devlog 170. Essa validação se restringe à ativação e aos contextos cobertos pelo aditivo.

## Verificação e ponte

- **Arquivos** — Esta entrada e o índice do devlog. Revisão de leitura do código, dos testes e do contrato.
- **Checks** — 327 testes passaram em quatro arquivos, cobrindo montaria, evento aleatório, regras de efeitos e schemas. O runner padrão parou antes dos testes por falha de cache do binding nativo do SWC no Windows. A bateria focada usou configuração temporária do Vitest com aliases do projeto e transformação padrão, removida após a execução. Nenhum E2E ou teste do frontend foi executado.
- **Ponte** — A autoria guiada com MSW pode usar cura imediata no uso da montaria e no desfecho de evento aleatório. Cura em desfecho de combate deve ficar fora das opções executáveis. As demais combinações sem evidência do consumidor ou da expiração permanecem pendentes. Para conferir os três casos em partida, usar jogador ferido acima de zero PV e abaixo do teto e isolar o passo de cura da variação de Pico e do respawn.
- **Commit sugerido** — `docs/review embedded effect execution (t-192)`.

## Entrega dos saves para validação no frontend

- **Data e horas** — 2026-12-04. Horas a preencher, duração `null`.
- **Ambiente** — API em `http://localhost:3333`, com o laboratório habilitado e PostgreSQL local. `GET /health` retornou 200 com `contractVersion: "1.62"`.
- **Dados** — A coleção descartável `content/t192-healing/` foi publicada pelo editor para esta rodada. A montaria `t192-healing.ponei` tem uma habilidade de cura imediata para si mesma, fora de combate. O evento `t192-healing.fonte` tem um passo de cura imediata em cada desfecho. Os três saves começam em 15/22 PV.

| Cenário | ID do save | Ação e resultado verificado via HTTP |
| --- | --- | --- |
| Montaria | `4db80e65-e0d8-4d1f-b1f7-288cfde466ad` | Em Preparar, usar Descanso do Pônei. 15 → 17 PV, 3 PA preservados. |
| Êxito | `44296dc7-7812-4865-b72a-751adf320928` | Resolver a Fonte da T-192 com o mínimo de 1 Vigor atendido. 15 → 18 PV, desfecho `success`. |
| Revés | `4e01475f-5968-4dea-8d1f-ef690e1d8c47` | Desistir na Fonte da T-192. 15 → 16 PV, desfecho `setback` com causa `gaveUp`. |

- **Verificações** — Os três POSTs passaram com HTTP 200. Após restaurar os estados iniciais dos saves descartáveis no PostgreSQL, os três GETs confirmaram 15/22 PV, a habilidade disponível na montaria e o encontro revelado nos dois saves de evento.
- **Pendência** — Validar os três cenários na interface com MSW desligado e trazer o resultado da T-192. Manter o backend e o PostgreSQL disponíveis até o retorno.

## Investigação das durações em desfechos de combate

- **Data e horas** — 2026-12-04. Horas a preencher, duração `null`.
- **Referências** — Devlog 245 do frontend, CONTRATO v1.63 (FEAT-12, FEAT-13 e FEAT-22), EFEITOS-CATALOGO §13.4 (durações atribuídas à FEAT-12) e SPEC-BACKEND D-109.
- **Aceitação e criação** — O schema compartilhado dos passos aceita as duas durações. `checkEventOutcomeEffect` aceita ambas com marca e ativação válida. A reprodução usou dois passos `modifierFlat` em Defesa com marca `buff`. Cada status é criado quando o cursor alcança o passo. `untilEventPhaseEnd` recebe a fase executada (`success` ou `setback`); `untilEventEnd` é gravado sem fase. Passos com todas as ativações filtradas, como cura exclusiva em combate, não criam status.

| Cenário | Criação observada | Remoção observada | Teste-base da reprodução temporária |
| --- | --- | --- | --- |
| Vitória solo | No jogador, antes da pausa de saque, inclusive com Reflexão fatal. Fase `success`. | Ambos permanecem depois da última escolha e do respawn. | `random-event.test.ts:811`, REQ-122/REQ-127. |
| Derrota solo | No jogador caído, nos passos de revés que precedem o respawn. Fase `setback`. | Ambos permanecem depois do respawn e de encerrar a vez seguinte. | `random-event.test.ts:887`, REQ-122/REQ-126/REQ-127. |
| Vitória em grupo | No destinatário corrente quando o cursor alcança os passos. No cenário com iniciador fugido, a humana recebe ambos antes da pausa; o outro sobrevivente recebe saque pelo rodízio e não recebe esses passos. Fase `success`. | Ambos permanecem na humana após a última escolha e `combatEnded`. | `combat-recruitment.test.ts:1067`, REQ-189. |
| Derrota em grupo | Os passos de revés são aplicados aos nocauteados. No limite de ciclos, o ajudante caído recebe os dois status e o humano que sai como fugido não os recebe. Fase `setback`. | Ambos permanecem no ajudante após o respawn e o fechamento. | `combat-recruitment.test.ts:662`, derrota no limite em Sem fuga. |

- **Caminho de remoção** — O fechamento de evento aleatório da FEAT-12 remove ambas as durações do participante. Os fechamentos de combate solo e em grupo preservam ambas, assim como a limpeza de fim de combate, o respawn e as transições de vez. Por leitura do código, um evento aleatório posterior do mesmo participante pode removê-las ao terminar. Essa remoção posterior não foi reproduzida nesta rodada.
- **Esperado e observado** — Se as durações forem admitidas em combate com a semântica da FEAT-12, a fase de desfecho permanece aberta durante pausas de recompensa e ambos os status expiram ao concluir o desfecho. Nos quatro cenários, os dois status continuam presentes após o fechamento. A FEAT-13 compartilha a forma do passo e o fluxo de escolha, sem especificar essas duas durações para combate. A FEAT-22 define destinatários, saque e respawn, sem definir quando esses status expiram nem quem recebe um modificador genérico em vitória. A decisão pendente é se o contrato deve admitir e definir a expiração no combate ou restringir as durações ao evento aleatório.
- **Verificações** — Cinco testes temporários passaram, um de aceitação no schema e validador de regras e quatro reproduções com asserções de status nos cenários acima. Os testes-base cobrem o fluxo de desfecho; suas versões permanentes não afirmam essas durações. O runner usou configuração temporária do Vitest com os aliases do projeto. Os arquivos temporários foram removidos. Somente este devlog foi alterado nesta etapa.

## Proposta de contrato

- **Data e horas** — 2026-12-04. Horas a preencher, duração `null`.
- **Decisão do autor** — Restringir `untilEventPhaseEnd` e `untilEventEnd` aos desfechos de eventos aleatórios.
- **Arquivo** — CONTRATO v1.64, aditivo FEAT-12 / FEAT-13 / FEAT-22 / FEAT-37, situação `proposto (BE)`.
- **Verificação** — Revisão documental dos critérios de aceitação e recusa. Nenhum teste executado nesta etapa de proposta.
- **Pendências** — Obter acordo com o frontend e definir a compatibilidade para cartas legadas e status já gravados antes de implementar.

## Recebimento do acordo

- **Data e horas** — 2026-12-04. Horas a preencher, duração `null`.
- **Arquivo** — `docs/CONTRATO.md` v1.65, recebido integralmente do frontend. O aditivo FEAT-12 / FEAT-13 / FEAT-22 / FEAT-37 registra o acordo e o inventário sem ocorrências em quatro cartas publicadas, um rascunho e 657 saves do ambiente consultado.
- **Verificação** — SHA-256 idêntico nas duas cópias. `git diff --check` passou.
- **Retomada** — Implementar e verificar a recusa conforme os cenários do aditivo, incluindo prévia e gravação em lote nos modos `cards` e `collections`.

## Implementação da recusa

- **Data e horas** — 2026-12-04. Horas a preencher, duração `null`.
- **Decisão** — Aplicar o aditivo acordado na v1.65 na validação de integridade de cartas `combatEvent`, compartilhada por criação, substituição, publicação de rascunho e importação. Reportar cada passo inválido em `goodOutcome.steps.N.effect.duration` ou `badOutcome.steps.N.effect.duration`. Os fluxos de importação acrescentam seus prefixos existentes. Os schemas compartilhados continuam reconhecendo as durações e o executor de partidas preserva a semântica dos saves existentes.
- **Arquivos** — `catalog-integrity/index.ts` e `content-messages.ts` aplicam a regra e a mensagem em pt-BR. `t-192.test.ts`, `random-event.test.ts` e `import-collection/batch.e2e-spec.ts` cobrem operações, pausa de recompensa e respostas HTTP. `CONTRATO.md`, `contract-version.ts` e o E2E de saúde registram a v1.66.
- **Checks** — Antes da implementação, 28 casos de recusa falharam como esperado e quatro controles passaram. A matriz final, com edição exercitada isoladamente, produziu 32 recusas ausentes e quatro controles aprovados contra o validador de `HEAD`. Com a implementação, 593 testes focados em 18 arquivos e 10 E2E HTTP do Editor passaram. Typecheck, ESLint dos arquivos alterados e `git diff --check` passaram. Os E2E do Editor usaram conteúdo temporário e um repositório de partidas em memória, sem serviços externos.
- **Problemas** — O runner padrão encontrou a falha de cache do binding nativo do SWC no Windows. Configurações temporárias do Vitest usaram os aliases do projeto, com metadados de decorators via TypeScript no E2E. A bateria inicial ampliada também encontrou a falha do mapper de montaria ao ler o save v6, reproduzida com o validador de `HEAD`. O schema rejeita quatro chaves `aiSimulation/aiTarget` da fixture. O E2E de saúde do aplicativo completo e a validação do frontend ficam pendentes no ambiente real.

### Validação no frontend com a API real

Com o PostgreSQL disponível, subir a versão atual do backend com o laboratório habilitado. Usar `http://localhost:3333`, conferir `GET /health` com `contractVersion: "1.66"` e desligar o MSW. Usar conteúdo e saves descartáveis.

1. No Editor, conferir as opções de duração dos passos de vitória e derrota. Forçar por JSON cada duração proibida em cada desfecho e conferir `400 CONTENT_INVALID` nas respostas de criação e edição, em `error.details.fields[].path`. Repetir na publicação com um rascunho legado previamente preparado no ambiente de teste. A carta editada conserva a revisão anterior e o rascunho legado mantém seu estado.
2. Importar um arquivo de coleção contendo a carta inválida em `cards.1`. A importação avulsa retorna `400 CONTENT_INVALID` e o prefixo `cards.1.card.`. Na prévia e na gravação em lote, conferir HTTP 200 e `rejected` com `CONTENT_INVALID` em `items[].error`. Para o item inválido na segunda posição, o prefixo é `cards.1.` no modo `cards` e `collections.1.cards.1.card.` no modo `collections`. Incluir uma unidade válida para verificar `accepted` sem escrita na prévia e `imported` na gravação. Conferir que a coleção recusada inteira está ausente.
3. Publicar um evento aleatório com um modificador marcado de cada duração antes de uma recompensa que exige escolha com inventário cheio. Usar uma partida para êxito e outra para revés por desistência. Conferir os dois status na pausa, a fase executada no vínculo de `untilEventPhaseEnd` e a remoção dos dois ao terminar a escolha. No Editor, conferir que os efeitos de item continuam aceitando as duas durações onde já eram válidas.

- **Pendência** — Receber resultado do frontend por cenário, com caminho recebido e divergências. A validação integrada é o próximo passo da T-192.
- **Commit sugerido** — `fix/reject event durations in combat outcomes (t-192)`.

## Dados descartáveis para a validação das durações

- **Data e horas** — 2026-12-04. Horas a preencher, duração `null`.
- **Leitura de rascunho legado** — `load-content.ts` permite carregar do disco um rascunho com a duração vedada pela T-192 para correção no Editor. A exceção se limita ao motivo `combatOutcomeEventDuration` na leitura. Cartas publicadas com a ocorrência continuam impedindo a carga, e criação, edição, publicação e importação continuam aplicando a recusa. Em `load-content.test.ts`, o caso de rascunho falhou primeiro e passou após o ajuste. O controle de carta publicada passou em ambas as execuções.
- **Conteúdo local** — `content/t192-durations/` guarda quatro rascunhos e o evento publicado `t192-durations.fonte`. Foi necessário reiniciar o backend depois da gravação dos JSONs para atualizar o catálogo em memória.

| Rascunho | Duração | Caminho na recusa de publicação |
| --- | --- | --- |
| `t192-durations.vitoria-fim-fase` | `untilEventPhaseEnd` | `goodOutcome.steps.0.effect.duration` |
| `t192-durations.vitoria-fim-evento` | `untilEventEnd` | `goodOutcome.steps.0.effect.duration` |
| `t192-durations.derrota-fim-fase` | `untilEventPhaseEnd` | `badOutcome.steps.0.effect.duration` |
| `t192-durations.derrota-fim-evento` | `untilEventEnd` | `badOutcome.steps.0.effect.duration` |

| Save | Ação após revelar |
| --- | --- |
| `fa4f608c-d5d1-419a-935c-2262eb5ee629` | Resolver com o mínimo de 1 de Vigor atendido, fase `success`. |
| `5a01f86c-159b-4ca2-8680-43cf90f2db55` | Desistir, fase `setback`. |

- **Estado inicial** — Saves novos no PostgreSQL, com sessão ativa, evento na antecipação e inventário 1/1 ocupado por `base.healing-herb`. Em cada desfecho, o ganho marcado de Ataque usa `untilEventPhaseEnd` e o ganho marcado de Defesa usa `untilEventEnd`. Ambos antecedem a entrega fixa de `base.red-potion`, que abre a escolha de recompensa.
- **Verificações na API real** — `GET /health` informou 1.66. Os quatro POSTs de publicação retornaram 400 com `CONTENT_INVALID` no caminho esperado. Os GETs antes e depois devolveram o mesmo rascunho. Nos dois saves, revelar, resolver ou desistir e deixar a recompensa retornaram 200. Os dois status apareceram durante a pausa, com a fase efetiva em `untilEventPhaseEnd`, e desapareceram ao encerrar o encontro. Os dois saves foram restaurados à antecipação e conferidos por GET.
- **Checks locais** — 38 testes focados da T-192 passaram, assim como a carga do catálogo local completo, typecheck, ESLint e `git diff --check`. A bateria ampliada teve cinco falhas que esperam uma fixture de conteúdo com apenas a coleção `fixture`. A cópia local também contém `123teste`, `xxx-123` e `avatars.json`.
- **Pendência** — O frontend confere os sete IDs contra a API real. Manter backend e PostgreSQL ligados até o retorno.

## Retorno da validação integrada

- **Data e horas** — 2026-12-04. Horas a preencher, duração `null`.
- **Ambiente** — O autor trouxe o resultado do devlog 248 do frontend. A validação usou `http://localhost:3333` com MSW desligado e `GET /health` informando `contractVersion: "1.66"`.
- **Publicação** — As quatro tentativas retornaram HTTP 400 `CONTENT_INVALID` com os caminhos da tabela acima. Os GETs anterior e posterior confirmaram a preservação do conteúdo e do estado `draft` de cada carta.
- **Evento** — Com inventário 1/1 e `base.red-potion` pendente, os dois status permaneceram ativos. `untilEventPhaseEnd` ficou vinculado a `success` ao resolver e a `setback` ao desistir. Ao deixar a recompensa, o encontro encerrou, a recompensa saiu da fila e os dois status expiraram nos dois cenários.
- **Situação** — Aditivo de durações da T-192 validado sem divergências. `CONTRATO.md` v1.67 registra o retorno. A etapa de validação está encerrada e o ambiente pode ser parado.

## Salvamento e reabertura dos desfechos no Editor

- **Data e horas** — 2026-12-05. Horas a preencher, duração `null`.
- **Ambiente** — Chromium com MSW desligado, API real em `http://localhost:3333`, `contractVersion: "1.66"`. Retorno do devlog 250 do frontend.
- **Cenário** — O frontend salvou e reabriu o rascunho `t192-durations.guided-roundtrip-f1cc502f-e376-4b89-8a37-caee845fdacc`. O PUT e o novo GET retornaram HTTP 200 e mantiveram o estado `draft`. Na vitória, persistiram o efeito imediato de cura de 2 PV e ganho de 7 de ouro, seguido da compra de 2 cartas de recompensa. Na derrota, persistiu o efeito imediato de cura de 3 PV e ganho de 9 de ouro como passo único. A conferência cobriu a persistência no Editor.
- **Limpeza** — O frontend recebeu HTTP 204 na exclusão do rascunho e 404 no GET seguinte. O backend confirmou via HTTP o 404 e a coleção com quatro rascunhos e uma carta publicada. A comparação dos objetos por ID com o Git confirmou os mesmos dados em `content/t192-durations/combatEvent.json`, que ficou com diferenças de ordem e formatação.
- **Registro** — Esta entrada do devlog. Validação concluída sem divergências nem pendências. O backend e o PostgreSQL podem ser parados.

## Ambiente para validar custos por efeito de habilidade

- **Data e horas** — 2026-12-05. Horas a preencher, duração `null`.
- **Ambiente** — O autor iniciou o PostgreSQL e o backend com o laboratório habilitado. `GET /health` em `http://localhost:3333` retornou 200 e informou o contrato 1.66.
- **Verificações** — O Editor retornou 200 para a coleção descartável `t192-healing` e para a montaria publicada `t192-healing.ponei`. A habilidade `descanso` tem um efeito de cura de 2 PV e os dois campos de custo começam vazios.
- **Save** — O save `4db80e65-e0d8-4d1f-b1f7-288cfde466ad` já tinha usado a habilidade na primeira rodada. O backend encerrou a vez via HTTP. O GET confirmou rodada 2, 17 PV, 10 de Vigor, 3 PA, a montaria equipada e a habilidade disponível em Preparar.
- **Pendência** — Validar no frontend, com MSW desligado, o salvamento, a reabertura e a execução com Vigor suficiente e insuficiente. Manter o backend e o PostgreSQL rodando até o retorno.

## Carta de teste para gatilhos de habilidade

- **Data e horas** — 2026-12-05. Horas a preencher, duração `null`.
- **Conteúdo** — Criada e publicada pelo Editor a montaria descartável `t192-healing.ponei-cura-agua` em `content/t192-healing/mount.json`. A passiva própria `cura-da-agua` recupera 2 PV imediatamente, sem custo, com `onElementDamageTaken` para `water`.
- **Verificações** — `GET /health` em `http://localhost:3333` respondeu com `status: ok` e contrato 1.66. A publicação e a reabertura da carta pela API retornaram HTTP 200. O GET confirmou o estado `published` e os dados da passiva.
- **Pendência** — Com MSW desligado, salvar e reabrir a carta no Editor e testar a montaria equipada em combate. Espera-se cura de 2 PV após dano de Água não letal, limitada aos PV máximos. Dano de outro elemento não deve disparar a cura. Manter PostgreSQL e backend disponíveis até o retorno do frontend.

## Retorno do Editor e preparação dos combates

- **Data e horas** — 2026-12-05. Horas a preencher, duração `null`.
- **Editor** — O devlog 253 do frontend confirmou PUT e GET com HTTP 200, estado `published` e preservação do gatilho e da cura imediata de 2 PV sem custo, com MSW desligado e API 1.66.
- **Dados de teste** — Três encontros publicados em `content/t192-healing/combatEvent.json`. Cada save tem a montaria de teste equipada, uma sentinela e o primeiro turno do jogador aberto. Encerrar o turno executa o Pulso elemental, seguido por um ataque básico que erra.

| Save | Elemento e dano | PV iniciais/máximos | PV após dano e efeito |
| --- | --- | --- | --- |
| `869c8260-d302-4fae-9a16-2f80b52eff6d` | Água, 4 | 16/22 | 12 → 14 |
| `f95519da-2707-4ff8-a233-735b4f4dba5a` | Água, 1 | 22/22 | 21 → 22 |
| `a96af63c-9fe2-4ea8-8c44-cc442d318cfd` | Fogo, 4 | 16/22 | 12, sem cura |

- **Verificações** — Os três POSTs de `endCombatTurn` retornaram HTTP 200, com ativação da passiva nos dois casos de Água e ausência de ativação no caso de Fogo. Os snapshots dos três saves foram restaurados e conferidos por GET no turno anterior ao ataque.
- **Pendência** — Rodar os três cenários pela interface do frontend com MSW desligado. Manter PostgreSQL e backend disponíveis até o retorno.

## Ambiente para validar a autoria de ativações de habilidade

- **Data e horas** — 2026-12-05. Horas a preencher, duração `null`.
- **Ambiente** — API real em `http://localhost:3333`, laboratório habilitado e PostgreSQL local. `GET /health` retornou 200 com contrato 1.66.
- **Conteúdo** — Montaria publicada `t192-healing.ponei-ativacoes`, acrescentada pelo Editor a `content/t192-healing/mount.json`. `descanso` começa com cura de 2 PV e ganho de 1 ouro no mesmo efeito, sem custo. `investida` começa com dano de efeito de Fogo igual a 1 contra um oponente. Saves descartáveis clonados dos cenários de laboratório.
- **Cura e conserto** — Save `8ff1b68e-4a8a-4804-9b7b-c455bd704a07`, em Preparar, com 15/22 PV e Escudo de Madeira equipado e quebrado. No Editor, alterar a cura para 3 e acrescentar conserto. A execução deve chegar a 18/22 PV, manter o ganho de 1 ouro e consertar o escudo com uma marca de reparo.
- **Dano de efeito** — Save `04bae6b2-3567-4d06-8611-cc67822f1b44`, na preparação do turno do jogador, com sentinela viva a 30/30 PV. No Editor, alterar o dano para 2 e usar Investida. A sentinela deve ficar com 28/30 PV.
- **Verificações** — PUT e GET confirmaram as duas habilidades editadas, incluindo o ganho de ouro preservado e o conserto acrescentado ao fim. Os dois POSTs de execução retornaram 200 com os resultados acima. A carta e os saves foram restaurados para a validação na interface. GET confirmou 15 PV, escudo quebrado e sentinela com 30 PV.
- **Pendência** — Frontend validar o salvamento, a reabertura e os dois cenários com MSW desligado. Manter PostgreSQL e backend rodando até o retorno.

## Publicação da cura reativa criada pelo botão

- **Data e horas** — 2026-12-05. Horas a preencher, duração `null`.
- **Retorno do frontend** — O devlog 256 registra a publicação pelo Editor da montaria descartável `t192-healing.ponei-cura-agua-botao-2pv` com MSW desligado e API em `http://localhost:3333`. Os GETs do Editor e do catálogo retornaram 200. A montaria publicada tem uma única passiva própria de combate com um único efeito, criado pelo botão **Adicionar cura ao receber dano de Água** e ajustado para cura imediata de 2 PV.
- **Preservação** — O frontend comparou os JSONs da montaria original e dos três saves antes e depois da publicação. Os quatro eram idênticos. O Vite foi encerrado após as consultas.
- **Pendência** — Validar a nova montaria em combate usando saves descartáveis. Repetir os três cenários de referência: Água com 12 → 14 PV, Água com teto em 21 → 22 PV e Fogo com 12 PV, sem cura. A T-192 segue aberta.

## Verificação em combate da cura criada pelo botão

- **Data e horas** — 2026-12-05. Horas a preencher, duração `null`.
- **Ambiente** — O autor confirmou PostgreSQL e backend disponíveis. `GET /health` retornou HTTP 200 em `http://localhost:3333`, contrato 1.66. O catálogo retornou HTTP 200 para `t192-healing.ponei-cura-agua-botao-2pv` e confirmou a passiva própria `cura-da-agua`, com gatilho de dano de Água e cura imediata de 2 PV.
- **Preparação** — Os três saves de referência já estavam no segundo ciclo. Foram clonados em Preparar, com a nova montaria equipada e os PV iniciais ajustados apenas nas cópias. A consulta ao banco confirmou os três registros de referência idênticos antes e depois. O JSON da montaria original também permaneceu idêntico no catálogo.

| Save descartável | Pulso elemental | PV iniciais | PV após o dano | PV finais |
| --- | --- | --- | --- | --- |
| `2c1b7cff-d9d1-47e9-b316-7c2fb4c58d5c` | Água, 4 | 16/22 | 12 | 14 |
| `45f4ec48-251a-4bcb-9366-af6035338a10` | Água, 1 | 22/22 | 21 | 22 |
| `e1833749-64f6-4f8a-92cd-433712f65aaa` | Fogo, 4 | 16/22 | 12 | 12, sem cura |

- **Verificações** — Os três POSTs de `endCombatTurn` retornaram HTTP 200. Em Água, `combatEffectActivated` identificou a passiva da nova montaria após o dano. Em Fogo, a passiva ficou inativa. O ataque básico seguinte errou nos três cenários. GET confirmou os PV finais e, após a restauração das cópias, confirmou os PV iniciais, a montaria equipada e o turno em Preparar.
- **Registro e pendência** — Alterado apenas este devlog. Validar os três saves pela interface com MSW desligado, encerrando o turno em cada um. Manter PostgreSQL e backend disponíveis até o retorno do frontend. A T-192 segue aberta.

## Retorno da validação da cura reativa pela interface

- **Data e horas** — 2026-12-05. Horas a preencher, duração `null`.
- **Retorno do frontend** — O devlog 256 do frontend confirmou os três saves da tabela acima no Chromium, com MSW desligado e API real no contrato 1.66. O frontend encerrou um turno em Preparar por save. Os três POSTs retornaram HTTP 200 e os GETs confirmaram os PV finais.
- **Resultados** — Água com 4 de dano: 16 → 12 → 14 PV. Água com 1 de dano: 22 → 21 → 22 PV, limitada ao máximo. Fogo com 4 de dano: 16 → 12 → 12 PV. O relatório exibiu a ativação da passiva `cura-da-agua` da montaria `t192-healing.ponei-cura-agua-botao-2pv` nos dois cenários de Água.
- **Situação** — Este recorte da T-192 foi validado na interface, sem divergências. A T-192 mais ampla segue aberta. O Vite foi encerrado. PostgreSQL e backend podem ser parados ao fim desta validação.

## Ambiente para validar dano por vantagem elemental

- **Data e horas** — 2026-12-05. Horas a preencher, duração `null`.
- **Ambiente** — O autor confirmou PostgreSQL e backend disponíveis. `GET /health` respondeu HTTP 200 em `http://localhost:3333`, contrato 1.66, e o Editor respondeu com o laboratório habilitado.
- **Dados de teste** — Publicada pelo Editor a montaria descartável `t192-healing.ponei-vantagem-agua` em `content/t192-healing/mount.json`. A habilidade `onda` é de Água, Área, Todos os oponentes e poder 16. Começa com um efeito legado composto de dano de efeito 2 e ganho de 1 ouro sob `onEnterThisZone`. O save descartável `7174cd08-50ad-4d8c-9315-4089398cfa35` está em Preparar com a montaria equipada e duas sentinelas de 60 PV, uma de Fogo e outra sem elemento. O save de origem permaneceu idêntico.
- **Verificações** — PUT e GET confirmaram a preservação do efeito legado e o acréscimo de `onElementalAdvantageHit` com `effectDamage` de valor 4. O primeiro ensaio com 30 PV derrubou a sentinela de Fogo com o dano base. Com 60 PV iniciais, o POST de `useAbility` e o GET seguinte confirmaram Fogo 60 → 30 → 25 PV e neutra 60 → 36 PV. O relatório registrou um único dano de efeito, de 5 PV, no alvo de Fogo devido ao bônus elemental de 25%. Carta e save foram restaurados e conferidos por GET.
- **Pendência** — Validar a autoria, a reabertura e o combate na interface conforme o devlog 257 do frontend. Manter PostgreSQL e backend disponíveis até o retorno.

## Ambiente para validar a cura reativa a Fogo com ouro

- **Data e horas** — 2026-12-05. Horas a preencher, duração `null`.
- **Referências** — Devlog 258 do frontend, T-192 da FEAT-37 (REQ-194 do FE), REQ-119 do BE e CONTRATO v1.67, §2.16 e «Escolha de efeitos disparados» da FEAT-13.
- **Ambiente** — API em `http://localhost:3333`, PostgreSQL disponível e Editor habilitado. O health informou contrato 1.66.
- **Conteúdo** — `content/t192-healing/equipment.json`. A espada publicada e editável `t192-healing.espada-cura-fogo` começa com uma passiva própria de combate com apenas um efeito legado composto, disparado por dano de Terra e com cura de 2 PV e ganho de 1 ouro. A variante publicada `t192-healing.espada-cura-fogo-sem-custo` já inclui a cura automática de Fogo de 1 PV.
- **Roteiro** — Salvar e reabrir a espada editável com cura imediata de Fogo de 1 PV, sem marca e com custo de 1 ouro no efeito. Conferir o efeito legado no GET. Os saves solo começam em Preparar com 20 PV. Encerrar o turno para disparar a habilidade inimiga de 2 PV de dano e, após eventual decisão, o ataque básico de 2 PV. O jogador tem Celeridade 20 e a sentinela 12 para que retorne um turno jogável após a sequência.

| Cenário | Save | Resultado esperado |
| --- | --- | --- |
| Pagar | `9c344662-51bb-41aa-adc1-264fbae3730b` | Pausa em 18 PV e 10 de ouro. Após pagar, 17 PV e 9 de ouro. |
| Recusar | `66425b1f-9b66-4ef6-9f0b-b3ddcdf562cd` | Pausa em 18 PV e 10 de ouro. Após recusar, 16 PV e 10 de ouro. |
| Ouro insuficiente | `ea2f9faf-e9fb-4d33-bd16-4ad669ac290b` | Pausa em 18 PV, 0 ouro e `canPay: false`. Após recusar, 16 PV e 0 ouro. |
| Sem custo | `9d0c0a11-6f88-4776-ad94-a15e85e64b82` | Cura automática, 17 PV e 10 de ouro. |
| Outro elemento | `6b5d668a-48ac-4f7d-a7c6-64f46cf9e60f` | Água, sem ativação, 16 PV e 10 de ouro. |

- **Verificações** — PUT e GET preservaram o efeito legado e o custo no efeito novo. As cinco sequências passaram via HTTP. O GET durante a pausa preservou a escolha e os IDs e expôs apenas `resolveTriggeredEffect` nas ações do jogador. Os estados finais retornaram ao turno do jogador sem escolha pendente. A carta editável foi restaurada ao efeito legado e os cinco saves voltaram a Preparar. O save de referência foi conferido por comparação com o snapshot original. O Vitest focado não iniciou porque o SWC não conseguiu carregar o módulo nativo neste ambiente.
- **Pendência** — Validar o roteiro do devlog 258 no Chromium com MSW desligado. Manter PostgreSQL e backend disponíveis até o retorno. A cobertura mais ampla da T-192 segue aberta.
