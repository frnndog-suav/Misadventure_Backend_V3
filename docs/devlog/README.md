# Devlog

Registro de cada etapa, escrito para que **outra IA consiga replicar o projeto** lendo as entradas em ordem.

## Formato de uma entrada (`NNN-<ID>-<slug>.md`)
- **Cabeçalho:** ID (T-xx ou FEAT-nn), data (AAAA-MM-DD), status (`aguardando revisão` | `concluída`), versão da spec, versão do contrato. Registros de ajustes passados por voz, ainda sem implementação, usam `implementação pendente`, que só vira `concluída` quando a tarefa estiver `[x]` na spec, mesmo que o registro já esteja em commit.
- **Objetivo**
- **Decisões** (e onde estão na spec: `D-xx`, `REQ-xx`)
- **Passos e comandos** (comandos completos, instalações com versão)
- **Arquivos** (criados / alterados)
- **Como verificar** (comandos, requests e respostas esperadas)
- **Problemas** (e como foram resolvidos)
- **Checks** (resultado real, com números)
- **Ponte com o frontend** (avisos emitidos, versões levadas)
- **Commit sugerido**

## Índice
| Nº | ID | Título | Status |
|---|---|---|---|
| 000 | FEAT-00 | Fundação: agentes, skills, guardas, spec | concluída |
| 001 | T-01 | Ferramentas e esqueleto NestJS | concluída |
| 002 | tempo | [Registro de tempo e progresso dos marcos jogáveis](tempo.html) | concluída |
| 003 | T-02 | Docker Compose, env e base do Drizzle | concluída |
| 004 | T-03 | `GET /health`, filtro de erros e CORS | concluída |
| 005 | T-04 | Domínio `GameConfig` (laboratório) | concluída |
| 006 | T-05 | Persistência da config (`game_config`, primeira migração) | concluída |
| 007 | T-06 | Rotas do laboratório (`/lab/config`) e FEAT-03 `implementado (BE)` | concluída |
| 008 | retorno | FEAT-03 `validado` pelo frontend (CONTRATO v0.9, ROADMAP v0.11) | concluída |
| 009 | T-07 | Domínio do catálogo (FEAT-04): tipos, integridade, porta, casos de uso | concluída |
| 010 | T-08 | Conteúdo e validador (FEAT-04): schema, leitor, `validate:content`, fixture, coleção `base` | concluída |
| 011 | T-09 | Rotas do catálogo (`/catalog/*`) e FEAT-04 `implementado (BE)` | concluída |
| 012 | T-10 | Core: agregado, eventos, portas e RNG sfc32 | concluída |
| 013 | T-11 | Domínio `campaign`: `Party`, saves, sessão, casos de uso | concluída |
| 014 | T-12 | Persistência do save (`parties`) e adaptadores Clock/Ids/Seed | concluída |
| 015 | T-13 | Rotas da campanha (`/parties`) e FEAT-05 `implementado (BE)` | concluída |
| 016 | retorno | FEAT-05 `validado` (CONTRATO v0.17, ROADMAP v0.21) | concluída |
| 017 | retorno | ROADMAP v0.22 (FEAT-30, só FE) | concluída |
| 018 | T-19 | Domínio do editor (FEAT-31): portas, 15 casos de uso, erros, fakes | concluída |
| 019 | T-20 | Armazenamento em arquivo (FEAT-31): `FileContentStore`, parser Zod, textos D-49 | concluída |
| 020 | T-21 | Rotas do editor (FEAT-31): 15 controllers, presenters, filtro; CONTRATO v0.23 `implementado (BE)` | concluída |
| 021 | FEAT-31-validada | Validação pelo frontend: CONTRATO v0.24 e ROADMAP v0.28 com a FEAT-31 `validado` | concluída |
| 022 | T-14 | Domínio do catálogo e config (FEAT-06): `arrowLayout`, Dimensão, classes, trava, REQ-26 | concluída |
| 023 | T-15 | Conteúdo, leitor e `GET /catalog/classes` (FEAT-06): `class.json`, fixture e base | concluída |
| 024 | T-16 | Domínio da preparação (FEAT-06): gerador do mapa, ordem D20, jogador inicial, `CreateParty` | concluída |
| 026 | T-18 | Editor da FEAT-06: classes, Carta de Dimensão, conteúdo em uso; CONTRATO v0.25 `implementado (BE)` | concluída |
| 027 | FEAT-06-validada | Validação pelo frontend: CONTRATO v0.26 e ROADMAP v0.31 com a FEAT-06 `validado` | concluída |
| 025 | T-17 | Save v2 e rotas da preparação (FEAT-06): migração `0002`, presenter, `DIMENSION_INVALID`, e2e | concluída |
| 028 | T-22 | Domínio do Movimentar (FEAT-07): `connectedZones`, `parsePartyAction`, `Party.move`, `TakePartyActionUseCase` | concluída |
| 029 | T-23 | Rota de ações (FEAT-07): `POST /parties/:partyId/actions`, `moveTargets`, erros de ação no filtro | concluída |
| 030 | T-24 | Domínio da vez (FEAT-08): `PartyTurn`, `Party.endTurn`, custo do `move`, `availableActions` | concluída |
| 031 | T-25 | Save v3 e rota da vez (FEAT-08): mapper v3 com leitura de v2, `turn` e `availableActions` no `Party`, `implementado (BE)`; FEAT-08 `validado` | concluída |
| 032 | T-26 | Domínio do deck (FEAT-09): config REQ-60, `starterDeckCopyLimit`, pasta, `Party.recover`/`adjustDeck`; mapper v4 adiantado | concluída |
| 033 | T-27 | Rota do deck (FEAT-09): presenter com build e pasta, e2e de REQ-60 a REQ-68, `client.http`, `implementado (BE)`; FEAT-09 `validado` | concluída |
| 034 | T-28 | Domínio de inventário, equipar e bolsa (FEAT-10): config REQ-69, inventário e equipamentos, `effectiveModifiers`, `Party.prepare`/`grant`, doação; mapper v5 adiantado | concluída |
| 035 | T-29 | Save v5, rotas e conteúdo de teste (FEAT-10): presenter com inventário/equipamentos/efetivos (D-81), rota de doação, 5 cartas na fixture, e2e; ouro de save antigo limitado (D-79); FEAT-10 `implementado (BE)`; FEAT-10 `validado` | concluída |
| 036 | T-30 | Conteúdo da FEAT-32: ferramentas (`toolKind`, `scavengeZoneTypes`), coletáveis (`scavengeTool`), `rewardDecks` na Carta de Dimensão, validação no boot e no editor, `CONTENT_REFERENCED` por deck de recompensas (D-91); fixture com 3 itens novos | concluída |
| 037 | T-31 | Domínio do cofre e do limbo (FEAT-32): config REQ-80, `Party.useVault` com 9 operações, `applyVaultOperations`, parser, eventos, `availableActions`; mapper v6 adiantado (D-92) | concluída |
| 038 | T-32 | Domínio do deck de recompensas e do Vasculhar (FEAT-32): `assembleRewardDecks`, `scavengeTargets`, `Party.scavenge`, `lastScavenge`, evento `Scavenged`, parser, `availableActions`; mapper v6 adiantado (D-93) | concluída |
| 039 | T-33 | FEAT-32 ponta a ponta: `PartyPresenter` com cofre, capacidades, `scavengeTargets`, `lastScavenge` e ações de zona; e2e da FEAT-32; mapper v6 testado; CONTRATO v0.47 `implementado (BE)` (D-94) | concluída |
| 040 | FEAT-32 | FEAT-32 validada pelo frontend: CONTRATO v0.48 `validado`, ROADMAP v0.53 | concluída |
| 041 | T-34 | Catálogo de variações de efeitos (FEAT-11): `docs/EFEITOS-CATALOGO.md` v0.1, validado provisoriamente pelo autor na v1.0 | concluída |
| 042 | FEAT-11 | Contrato da FEAT-11 proposto na v0.49 e acordado na v0.51 | concluída |
| 043 | T-35 | Domínio do modelo de efeitos (FEAT-11): tipos por `kind`, regras de REQ-99 em `checkCatalogIntegrity`, citação ao publicar, D-103; infra de conteúdo vermelha até a T-36 | concluída |
| 044 | T-36 | Conteúdo, schema e exibição (FEAT-11): `effect-schemas.ts` (espelho das 4 uniões), conversão de `content/` e da fixture (24 cartas, D-101), e2e do catálogo e do editor; D-104; reescrita de `base.misty-forest` pelo autor | concluída |
| 045 | T-37 | Passivos e status em `effectiveModifiers`, expiração por vez, rodada e movimento (REQ-102, REQ-103, D-105) | concluída |
| 046 | T-38 | Preparar: ativação, pagamento atômico, efeitos e ações disponíveis, status em memória (REQ-101, REQ-104 a REQ-107, D-106) | concluída |
| 047 | T-39 | FEAT-11 ponta a ponta: ativação HTTP, save v7, projeção de efeitos e status, Supertest, CONTRATO v0.52 e ROADMAP v0.54 | concluída |
| 048 | FEAT-12 | Contrato de eventos aleatórios e configuração do laboratório acordados, CONTRATO v0.57 e ROADMAP v0.58 | concluída |
| 049 | T-40 | [Configuração do laboratório, catálogo e decks mistos](049-T-40-configuracao-catalogo-e-decks.md) | concluída |
| 050 | T-41 | [Domínio e ações do encontro](050-T-41-encontros-aleatorios.md) | concluída |
| 051 | T-42 | [Recompensas pendentes e Vasculhar](051-T-42-recompensas-e-vasculhar.md) | concluída |
| 052 | T-43 | [Save e ações HTTP da FEAT-12](052-T-43-save-e-http.md) | concluída |
| 053 | T-44 | [Critérios e proposta de contrato do combate solo](053-T-44-combate-solo.md) | concluída |
| 054 | T-45 | [Catálogo, laboratório e decks de combate](054-T-45-catalogo-laboratorio-decks.md) | concluída |
| 055 | T-46 | [Estado de combate e dano](055-T-46-estado-de-combate-e-dano.md) | concluída |
| 056 | T-47 | [Habilidades, efeitos e IA](056-T-47-habilidades-efeitos-e-ia.md) | concluída |
| 057 | T-48 | [Desfechos e retorno à vez](057-T-48-desfechos-e-retorno-a-vez.md) | concluída |
| 058 | T-49 | [Save e HTTP de combate](058-T-49-save-e-http-de-combate.md) | concluída |
| 059 | FEAT-14 | [Acordo de contrato de nocaute, spawn e respawn](059-FEAT-14-contrato-nocaute.md) | concluída |
| 060 | T-50 | [Configuração de nocaute e ponto de respawn](060-T-50-configuracao-e-ponto-de-respawn.md) | concluída |
| 061 | T-51 | [Queda e continuidade do desfecho](061-T-51-queda-e-continuidade-do-desfecho.md) | concluída |
| 062 | T-52 | [Penalidades e passagem de vez](062-T-52-penalidades-e-passagem-de-vez.md) | concluída |
| 063 | T-53 | [Save, retomada e HTTP](063-T-53-save-retomada-e-http.md) | concluída |
| 064 | T-54 | [Campanhas determinísticas de nocaute](064-T-54-campanhas-de-nocaute.md) | concluída |
| 065 | FEAT-15 | [Revisão e acordo do contrato](065-FEAT-15-revisao-contrato.md) | concluída |
| 066 | FEAT-15 | [Planejamento solo no backend](066-FEAT-15-planejamento-solo.md) | concluída |
| 067 | T-55 | [Conteúdo e laboratório](067-T-55-conteudo-e-laboratorio.md) | concluída |
| 068 | T-56 | [Quadro, ações de zona e save](068-T-56-quadro-acoes-de-zona-e-save.md) | concluída |
| 069 | T-57 | [Tentativas, contadores e entrega de zona](069-T-57-tentativas-contadores-e-entrega-de-zona.md) | concluída |
| 070 | T-58 | [Provação e mentor](070-T-58-provacao-e-mentor.md) | concluída |
| 071 | T-59 | [Ativação ao salvar a build](071-T-59-ativacao-ao-salvar-a-build.md) | concluída |
| 072 | T-60 | [Campanhas da FEAT-15](072-T-60-campanhas-da-feat-15.md) | concluída |
| 073 | FEAT-16 | [Planejamento do Mercado](073-FEAT-16-planejamento.md) | concluída |
| 074 | FEAT-16 | [Contrato do Mercado proposto (BE): CONTRATO v0.79](074-FEAT-16-contrato-proposto.md) | concluída |
| 075 | FEAT-16 | [Contrato do Mercado acordado: CONTRATO v0.80](075-FEAT-16-contrato-acordado.md) | concluída |
| 076 | T-61 | [Conteúdo, editor e laboratório do mercado](076-T-61-conteudo-editor-e-laboratorio-do-mercado.md) | concluída |
| 077 | T-62 | [Estado dos mercados e save v9](077-T-62-estado-dos-mercados-e-save-v9.md) | concluída |
| 078 | T-63 | [Ir ao Mercado: compras, venda e projeção](078-T-63-ir-ao-mercado.md) | concluída |
| 079 | T-64 | [Serviços de expansão e capacidades efetivas](079-T-64-servicos-de-expansao.md) | concluída |
| 080 | T-65 | [Abrir booster](080-T-65-abrir-booster.md) | concluída |
| 081 | T-66 | [Campanhas da FEAT-16](081-T-66-campanhas-da-feat-16.md) | concluída |
| 082 | FEAT-16 | [FEAT-16 validada](082-FEAT-16-validada.md) | concluída |
| 083 | T-67 | [Conteúdo, editor e laboratório do ferreiro](083-T-67-conteudo-editor-e-laboratorio-do-ferreiro.md) | concluída |
| 084 | T-68 | [Estado do equipamento e save v10](084-T-68-estado-do-equipamento-e-save-v10.md) | concluída |
| 085 | T-69 | [Ir ao Ferreiro: consertar, refinar e criar](085-T-69-ir-ao-ferreiro.md) | concluída |
| 086 | T-70 | [Encantar](086-T-70-encantar.md) | concluída |
| 087 | T-71 | [Oficina do Artífice](087-T-71-oficina-do-artifice.md) | concluída |
| 088 | T-72 | [Venda de equipamento modificado](088-T-72-venda-de-equipamento-modificado.md) | concluída |
| 089 | T-73 | [Campanhas da FEAT-17](089-T-73-campanhas-da-feat-17.md) | concluída |
| 090 | FEAT-17 | [FEAT-17 validada](090-FEAT-17-validada.md) | concluída |
| 091 | T-74 | [Conteúdo da montaria](091-T-74-conteudo-da-montaria.md) | concluída |
| 092 | T-75 | [Estado da montaria e save v11](092-T-75-estado-da-montaria.md) | concluída |
| 093 | T-76 | [Estábulo](093-T-76-estabulo.md) | concluída |
| 094 | T-77 | [Espaço da montaria e transferência](094-T-77-espaco-da-montaria.md) | concluída |
| 095 | T-78 | [Movimentar com montaria](095-T-78-movimentar-com-montaria.md) | concluída |
| 096 | T-79 | [Montaria como recompensa](096-T-79-montaria-como-recompensa.md) | concluída |
| 097 | T-80 | [Campanhas da FEAT-18](097-T-80-campanhas-da-feat-18.md) | concluída |
| 098 | T-81 | [Conteúdo da conclusão e Pico no laboratório](098-T-81-conteudo-da-conclusao.md) | concluída |
| 099 | T-82 | [Área de itens de conclusão](099-T-82-itens-de-conclusao.md) | concluída |
| 100 | T-83 | [Elegibilidade e chefe final](100-T-83-elegibilidade-e-chefe-final.md) | concluída |
| 101 | T-84 | [Desfecho, prêmio e passagem](101-T-84-desfecho-premio-e-passagem.md) | concluída |
| 102 | T-85 | [Save congelado e retomada HTTP](102-T-85-save-congelado-e-retomada-http.md) | concluída |
| 103 | T-86 | [Campanhas da FEAT-19](103-T-86-campanhas-da-feat-19.md) | concluída |
| 104 | T-87 | [Coleções estendidas e reprint](104-T-87-colecoes-estendidas-e-reprint.md) | implementado (BE) |
| 105 | FEAT-33 | [Validação integrada na T-99](105-FEAT-33-validada.md) | concluída |
| 106 | FEAT-20 | [Planejamento e contraproposta](106-FEAT-20-planejamento.md) | acordo sincronizado |
| 107 | T-88 | [Criação com ajudantes](107-T-88-criacao-com-ajudantes.md) | concluída |
| 108 | T-89 | [Configuração e política da IA](108-T-89-configuracao-e-politica-da-ia.md) | concluída |
| 109 | T-90 | [Avanço automático e recuperação](109-T-90-avanco-automatico-e-recuperacao.md) | concluído |
| 110 | T-91 | [Campanhas e entrega para a T-104](110-T-91-campanhas-e-entrega.md) | concluída |
| 111 | FEAT-21 | [Contraproposta de contrato](111-FEAT-21-contraproposta.md) | concluída |
| 112 | FEAT-21 | [Acordo de contrato](112-FEAT-21-acordo.md) | concluída |
| 113 | FEAT-21 | [Implementação do backend e preparação da T-108](113-FEAT-21-implementacao.md) | concluída |
| 114 | FEAT-21 | [Fechamento da validação integrada da T-108](114-FEAT-21-validacao-integrada.md) | concluída |
| 115 | FEAT-22 | [Revisão e contraproposta de contrato](115-FEAT-22-contraproposta.md) | concluída |
| 116 | FEAT-22 | [Elenco solo e precedência HTTP](116-FEAT-22-ajustes-contrato.md) | concluída |
| 117 | FEAT-22 | [Acordo de contrato](117-FEAT-22-acordo-contrato.md) | concluída |
| 118 | FEAT-22 | [Planejamento do backend](118-FEAT-22-planejamento.md) | concluída |
| 119 | planejamento | [Pausa antes do multiplayer online](119-pausa-antes-do-multiplayer.md) | concluída |
| 120 | T-113 | [Recrutamento e elenco](120-T-113-recrutamento-e-elenco.md) | concluída |
| 121 | T-114 | [Ciclos de combate em grupo](121-T-114-ciclos-de-combate-em-grupo.md) | concluída |
| 122 | T-115 | [Recompensas e desfecho de combate em grupo](122-T-115-recompensas-e-desfecho-em-grupo.md) | concluída |
| 123 | T-116 | [Decisões HTTP e retomada de combate em grupo](123-T-116-decisoes-http-e-retomada-de-combate.md) | concluída |
| 124 | T-117 | [Campanhas e verificação da FEAT-22](124-T-117-campanhas-feat-22.md) | concluída, FEAT-22 validada |
| 125 | FEAT-30 | [Validação solo com API real](125-feat-30-validacao-solo-api.md) | validada no frontend |
| 126 | FEAT-23 | [Planejamento e proposta de negociação](126-FEAT-23-planejamento-negociacao.md) | concluída |
| 127 | T-118 | [Revisão do contrato de negociação](127-T-118-revisao-contrato-negociacao.md) | concluída, contrato acordado |
| 128 | T-119 | [Oferta e transferência no domínio](128-T-119-oferta-transferencia.md) | concluída |
| 129 | T-120 | [Negociação da IA, HTTP e retomada](129-T-120-negociacao-ia-http-retomada.md) | concluída |
| 130 | T-121 | [Campanhas da FEAT-23](130-T-121-campanhas-feat-23.md) | concluída |
| 131 | FEAT-23 | [Fechamento da FEAT-23](131-FEAT-23-fechamento.md) | concluída |
| 132 | T-122 | [Contrato da FEAT-24: métricas da IA no laboratório](132-T-122-contrato-feat-24.md) | concluída |
| 133 | T-123 | [Simulação de campanhas só de IA no domínio](133-T-123-simulacao-no-dominio.md) | concluída |
| 134 | T-124 | [Configuração e HTTP da simulação de IA](134-T-124-configuracao-e-http-da-simulacao.md) | concluída |
| 135 | T-125 | [Medição da simulação de IA](135-T-125-medicao-da-simulacao.md) | concluída |
| 136 | T-126 | [Desempenho da simulação de IA](136-T-126-desempenho-da-simulacao.md) | concluída |
| 137 | T-127 | [Teto 300 de rodadas da simulação](137-T-127-teto-300-rodadas.md) | concluída |
| 138 | FEAT-24 | [Fechamento da FEAT-24 (`validado`)](138-FEAT-24-validado.md) | concluída |
| 139 | — | [Pausa obrigatória do Momento 2](139-pausa-momento-2.md) | em pausa |
| 140 | T-128 | [Composição dos modificadores no domínio](140-T-128-composicao-modificadores.md) | concluída |
| 141 | T-129 | [Galeria de avatares](141-T-129-galeria-de-avatares.md) | concluída |
| 142 | T-130 | [Avatar no grupo](142-T-130-avatar-no-grupo.md) | concluída |
| 143 | T-131 | [`modifierBreakdown` no HTTP](143-T-131-modifier-breakdown-http.md) | concluída |
| 144 | T-132 | [Validação integrada da FEAT-34](144-T-132-validacao-integrada.md) | aguardando frontend |
| 145 | T-144 | [Contrato da FEAT-35](145-T-144-contrato-feat-35.md) | concluída |

## Como replicar
1. Instruções de trabalho próprias de cada IA, separadas entre si, com os princípios do projeto (domínio puro, determinístico, hexagonal; contrato primeiro; reutilização antes de criar; aviso ao frontend; instruções do README III.1).
2. `docs/SPEC-BACKEND.md` com a arquitetura e a árvore de pastas (§3.2).
3. Guarda automática do domínio, que roda após cada edição e bloqueia imports, I/O, relógio e aleatoriedade proibidos em `src/core/` e `src/domain/`. As mesmas regras no `eslint.config.mjs`.
4. Procedimentos para: implementar uma tarefa com testes primeiro, mudar a spec, conferir a definição de pronto, rodar testes, registrar a etapa, tratar o contrato, aplicar o retorno do frontend, validar cartas e registrar ajustes passados por voz (só registra).
5. Testes: só os afetados pela mudança, uma vez, sem repetir o que passou; suíte inteira só a pedido do autor.
6. `docs/` é a única documentação comum às IAs do projeto e usa texto neutro: não cita nome de IA, arquivo de instruções nem comando de uma ferramenta.
7. `docs/devlog/tempo.html`: registro de tempo (array `SESSOES`); uma linha por etapa, acrescentada só no registro da etapa, sem perguntar ao autor. Horas do registro automático, quando houver; sem medição, ficam a preencher pelo autor (`null`). Fora disso, não ler nem alterar.
8. Convenções do autor (2026-11-14): mensagem de commit sugerida sempre em inglês; Docker ligado só para testar e desligado ao terminar. Revisão 2026-11-15: o Docker é manual (o autor abre o Docker Desktop e sobe/para containers). O servidor do backend também é só do autor. Revisão 2026-12-29: o commit local é feito ao fim da etapa por quem a executou, com os checks verdes; push só com aprovação, e o commit não conta como revisão do autor.
| 146 | T-145 | [Domínio dos assets](146-T-145-dominio-dos-assets.md) | concluída |
| 147 | T-146 | [Infra e servidor de imagens](147-T-146-infra-e-servidor-de-imagens.md) | concluída |
| 148 | T-147 | [Arte das cartas](148-T-147-arte-das-cartas.md) | concluída |
| 149 | T-148 | [Avatares no editor](149-T-148-avatares-no-editor.md) | concluída |
| 150 | T-149 | [Export e import v2 com imagens](150-T-149-export-e-import-v2.md) | concluída |
| 151 | T-150 | [Validação integrada da FEAT-35](151-T-150-validacao-integrada.md) | concluída |
| 152 | T-151 | [Lista do editor com filtros](152-T-151-lista-do-editor-com-filtros.md) | concluída |
| 153 | T-152 | [Validação integrada da FEAT-36](153-T-152-validacao-integrada.md) | concluída |
| 154 | FEAT-37 | [Proposta de contrato para o laboratório e o Editor](154-FEAT-37-proposta-contrato.md) | proposta concluída |
| 155 | FEAT-37 | [Acordo de contrato com o frontend](155-FEAT-37-acordo-contrato.md) | concluída |
| 156 | FEAT-37 | [Planejamento da implementação no backend](156-FEAT-37-planejamento-backend.md) | concluída |
| 157 | T-153 | [Apelidos e vínculos da biblioteca](157-T-153-apelidos-e-vinculos-da-biblioteca.md) | concluída |
| 158 | T-154 | [Prévia e gravação de lotes](158-T-154-importacao-em-lote.md) | concluída |
| 159 | T-155 | [Verificação real e entrega para a T-178](159-T-155-verificacao-e-entrega.md) | concluída |
| 160 | FEAT-38 | [Acordo de contrato com o frontend](160-FEAT-38-acordo-contrato.md) | concluída |
| 161 | FEAT-38 | [Planejamento do backend](161-FEAT-38-planejamento-backend.md) | concluída |
| 162 | T-156 | [Editor e classificação de atributos](162-T-156-editor-classificacao-atributos.md) | concluída |
| 163 | T-157 | [Pré-pronto e decks guardados](163-T-157-pre-pronto-e-decks-guardados.md) | concluída |
| 164 | T-158 | [Disponibilidade e posse na build](164-T-158-disponibilidade-e-posse-na-build.md) | concluída |
| 165 | T-159 | [Boosters de atributos](165-T-159-boosters-de-atributos.md) | concluída |
| 166 | T-160 | [Verificação real e entrega para a T-182](166-T-160-verificacao-e-entrega.md) | concluída |
| 167 | T-185 (FE) | [Destino de missão no Editor](167-T-185-destino-de-missao-no-editor.md) | concluída |
| 168 | T-188 (FE) | [Ambiente para revisão dos formulários do Editor](168-T-188-ambiente-formularios-editor.md) | ambiente verificado |
| 169 | FEAT-11 / FEAT-37 | [Restrições de pagamento](169-FEAT-11-restricoes-de-pagamento.md) | acordo registrado |
| 170 | T-194 (FE) | [Restrições de pagamento no backend](170-T-194-restricoes-de-pagamento.md) | validado |
| 171 | T-192 (FE) | [Revisão dos efeitos embutidos](171-T-192-revisao-efeitos-embutidos.md) | aditivo de durações validado |
| 172 | T-192 (FE) | [Duração forOwnCombatTurns em efeito de habilidade](172-T-192-duracao-forowncombatturns.md) | evidência de domínio |
| 173 | T-192 (FE) | [forOwnCombatTurns em todos os modificadores](173-T-192-forowncombatturns-todos-modificadores.md) | evidência de domínio |
| 174 | T-192 (FE) | [forCombatCycles e untilOwnCombatTurnEnd em efeito de habilidade](174-T-192-duracoes-ciclos-e-fim-da-vez.md) | evidência de domínio |
| 175 | T-192 (FE) | [untilAttackMade, untilAttackMissed e untilDamageTaken em efeito de habilidade](175-T-192-duracoes-por-ataque.md) | evidência de domínio; vitória não remove duas durações |
| 176 | T-161 | [Fim do combate remove as durações por ataque e dano](176-T-161-fim-do-combate-remove-duracoes-por-ataque.md) | concluída |
| 177 | etapa | [Correção das 17 falhas de teste preexistentes](177-falhas-preexistentes-mapper-e-vez.md) | concluída |
| 178 | T-192 (FE) | [untilCombatWon em efeito de habilidade](178-T-192-ate-vencer-um-combate.md) | evidência de domínio |
| 179 | T-192 (FE) | [untilNextCombatEnd e forCombats em efeito de habilidade](179-T-192-duracoes-entre-combates.md) | evidência de domínio |
| 180 | T-192 (FE) | [untilAbilityUsed e forAbilitiesUsed em efeito de habilidade](180-T-192-duracoes-por-habilidade.md) | evidência de domínio |
| 181 | T-192 (FE) | [Durações de vez e de rodada em efeito de habilidade](181-T-192-duracoes-de-vez-e-rodada.md) | evidência de domínio |
| 182 | T-192 (FE) | [Durações de zona e de partida em efeito de habilidade](182-T-192-duracoes-de-zona-e-partida.md) | evidência de domínio |
| 183 | T-192 (FE) | [Renascer em outra zona conta como sair da zona](183-T-192-renascer-em-outra-zona-sai-da-zona.md) | README B.25 |
| 184 | T-192 (FE) | [Durações «enquanto a habilidade ou a fonte estiver ativa»](184-T-192-enquanto-habilidade-ou-fonte-ativa.md) | REQ-194 |
| 185 | T-162 | [`whileSourceActive` fora das habilidades](185-T-162-while-source-active-fora-das-habilidades.md) | REQ-226 |
| 186 | T-163 | [Duração da habilidade Contínua](186-T-163-duracao-da-continua.md) | REQ-227 |
| 187 | T-164 | [Apresentação das classes no catálogo e no Editor](187-T-164-apresentacao-das-classes.md) | REQ-228, REQ-229 |
| 188 | T-165 | [Capa da coleção](188-T-165-capa-da-colecao.md) | REQ-230 |
| 189 | T-166 | [Conferência da build](189-T-166-conferencia-da-build.md) | REQ-231 |
| 190 | T-167 | [Build no POST /parties](190-T-167-build-no-post-parties.md) | REQ-232 |
| 191 | T-168 | [Uploads do jogador](191-T-168-uploads-do-jogador.md) | REQ-233, REQ-234 |
| 192 | T-169 | [Preferências do jogador](192-T-169-preferencias-do-jogador.md) | REQ-235 |
| 193 | FEAT-39 | [FEAT-39 validada](193-FEAT-39-validado.md) | — |
| 194 | T-170 | [Miniaturas](194-T-170-miniaturas.md) | REQ-236, REQ-237, REQ-238 |
| 195 | T-171 | [Verificação e entrega da FEAT-40](195-T-171-entrega-feat-40.md) | REQ-236, REQ-237, REQ-238 |
| 196 | T-172 | [Lados das setas de conexão](196-T-172-lados-das-setas.md) | REQ-239, REQ-240 |
| 197 | FEAT-35 / FEAT-37 | [Acordo de origem da arte](197-FEAT-35-origem-da-arte.md) | REQ-241 / T-235 (FE) |
| 198 | FEAT-35 / FEAT-37 | [Implementação da origem da arte](198-FEAT-35-implementar-origem-da-arte.md) | REQ-241 / T-235 (FE) |
| 199 | T-195 | [Nocaute encerra buffs e desfecho vazio no combate](199-T-195-nocaute-buffs-desfecho-vazio.md) | REQ-241, REQ-242 |
| 200 | T-196 | [Testes de ponta a ponta do aditivo B.26](200-T-196-testes-b26.md) | REQ-241, REQ-242 |
| 201 | FEAT-13 / FEAT-20 | [Aditivo B.26 validado](201-B26-validado.md) | REQ-241, REQ-242 |
| 202 | 123-123-123 | [Coisa Ruim nos combates](202-123-123-123-combates.md) | REQ-163, REQ-241 |
| 203 | 123-123-123 | [Ambientação dos combates](203-123-123-123-ambientacao.md) | Conteúdo |
| 204 | T-197 | [Estado da cópia e bônus do refino (FEAT-41)](204-T-197-estado-da-copia-realinhar.md) | REQ-243, REQ-244, REQ-249 |
| 205 | T-198 | [Operação Realinhar (FEAT-41)](205-T-198-operacao-realinhar.md) | REQ-245, REQ-246, REQ-247, REQ-248 |
| 206 | 123-123-123 | [Textos das habilidades de equipamento](206-123-123-123-textos-de-habilidades.md) | Conteúdo |
| 207 | equipamentos | [Textos de habilidades e efeitos de equipamento (§5 do guia de cartas) e AB3](207-equipamentos-textos-e-ab3.md) | Conteúdo |
| 208 | AB3 | [Defesas elementais passivas do jogador](208-AB3-defesas-elementais.md) | REQ-120 |
| 209 | testes | [Isolamento das fixtures de conteúdo](209-testes-fixtures-conteudo.md) | REQ-10, REQ-41, REQ-49, REQ-100, REQ-206 |
| 210 | T-199 | [Conteúdo com Amplificar (FEAT-42)](210-T-199-conteudo-amplificar.md) | REQ-250 |
| 211 | T-200 | [Amplificar no combate (FEAT-42)](211-T-200-amplificar-combate.md) | REQ-251, REQ-252, REQ-253, REQ-254 |
| 212 | T-201 | [Amplificar: formas, Preparar, montaria e IA (FEAT-42)](212-T-201-amplificar-formas.md) | REQ-251, REQ-252, REQ-255, REQ-256 |
| 213 | T-202 | [Verificação e entrega da FEAT-42](213-T-202-verificacao-feat-42.md) | FEAT-42 |
| 214 | T-203 | [Equipamentos e mão (FEAT-42)](214-T-203-equipamentos.md) | REQ-102, REQ-250 a REQ-255 |
| 215 | FEAT-42 | [Preparação da T-275 do frontend](215-FEAT-42-validacao-real.md) | FEAT-42 |
| 216 | FEAT-42 | [Validação integrada da T-275](216-FEAT-42-validacao-integrada.md) | concluída |
| 217 | T-203 | [Aprovação dos equipamentos da FEAT-42](217-T-203-aprovacao.md) | REQ-102, REQ-250 a REQ-255 |
| 218 | FEAT-42 | [Encerramento após a T-276](218-FEAT-42-encerramento.md) | concluída |
| 219 | T-277 | [Alvos nas descrições](219-T-277-alvos.md) | aguarda conferência integrada |
| 220 | T-277 | [Retorno do Editor](220-T-277-editor.md) | aguarda revalidação |
| 221 | Coleção 123-123-123 | [Plano de conclusão e dossiê inicial](221-colecao-123-123-123.md) | organização concluída, dossiê em revisão |
| 222 | Coleção 123-123-123 | [O Reino em Obras e distribuição econômica](222-colecao-123-123-123.md) | planejamento inicial concluído |
| 223 | Coleção 123-123-123 | [Itens de conclusão do lote 01](223-colecao-123-123-123.md) | lote importado |
| 224 | Coleção 123-123-123 | [Ferramentas do lote 02](224-colecao-123-123-123.md) | lote importado |
| 225 | Coleção 123-123-123 | [Consumíveis do lote 03](225-colecao-123-123-123.md) | lote importado |
| 226 | Coleção 123-123-123 | [Afinidades e lote 04](226-colecao-123-123-123.md) | planejamento em revisão |
| 227 | Coleção 123-123-123 | [Eventos do lote 04](227-colecao-123-123-123.md) | importado sem artes |
| 228 | Coleção 123-123-123 | [Eventos do lote 05](228-colecao-123-123-123.md) | importado sem artes |
| 229 | Coleção 123-123-123 | [Eventos do lote 06](229-colecao-123-123-123.md) | importado sem artes |
| 230 | Coleção 123-123-123 | [Eventos do lote 07](230-colecao-123-123-123.md) | importado sem artes |
| 231 | Coleção 123-123-123 | [Eventos do lote 08](231-colecao-123-123-123.md) | importado sem artes |
| 232 | Coleção 123-123-123 | [Eventos do lote 09](232-colecao-123-123-123.md) | importado sem artes |
| 233 | Coleção 123-123-123 | [Eventos do lote 10](233-colecao-123-123-123.md) | importado sem artes |
| 234 | Coleção 123-123-123 | [Eventos do lote 11](234-colecao-123-123-123.md) | importado sem artes, etapa 05 concluída |
| 235 | Coleção 123-123-123 | [Diagnóstico dos 96 combates](235-colecao-123-123-123.md) | etapa 06 aguardando aprovação |
| 236 | Coleção 123-123-123 | [Ajustes dos combates](236-colecao-123-123-123.md) | etapa 06 aplicada, execução parcial e chefes pendentes |
| 237 | Coleção 123-123-123 | [Texto de Amplificar](237-colecao-123-123-123.md) | concluída |
| 238 | T-204 | [Lista global de habilidades (FEAT-43)](238-T-204-lista-global-habilidades.md) | concluída |
| 239 | T-205 | [Cartas por referência e migração (FEAT-43)](239-T-205-cartas-por-referencia.md) | concluída |
| 240 | T-206 | [Uso, edição viva e remoção de habilidades (FEAT-43)](240-T-206-uso-e-edicao-viva.md) | REQ-262 |
| 241 | T-207 | [Especializações nas restrições (FEAT-43)](241-T-207-especializacoes.md) | concluída |
| 242 | T-208 | [Slot de habilidade no ferreiro (FEAT-43)](242-T-208-slot-de-habilidade.md) | concluída |
| 243 | T-209 | [Habilidades na exportação e importação (FEAT-43)](243-T-209-habilidades-importacao.md) | concluída |
| 244 | T-210 | [Verificação e entrega da FEAT-43](244-T-210-verificacao-feat-43.md) | concluída |
| 245 | FEAT-43 | [Sincronização do aditivo de duração](245-FEAT-43-aditivo-duracao.md) | concluída |
| 246 | T-211 | [Duração relativa de habilidade (FEAT-43)](246-T-211-duracao-relativa.md) | concluída |
| 247 | FEAT-43 | [Relatório da T-287 e fechamento integrado](247-feat-43.md) | concluída |
| 248 | 123-123-123 | [Recuperação da arte de Água de Vau ao Contrário](248-colecao-123-123-123.md) | recuperação concluída |
| 249 | 123-123-123 | [Redação "pegue" na recuperação do descarte](249-colecao-123-123-123.md) | concluída |
| 250 | T-212 | [Saves paginados, filtrados e ordenados (FEAT-05)](250-T-212-saves-paginados.md) | concluída |
| 251 | FEAT-05 | [Aditivo de saves paginados validado](251-FEAT-05-saves-paginados-validado.md) | concluída |
| 252 | T-213 | [Pontos fortes e fracos da classe (FEAT-39)](252-T-213-pontos-fortes-fracos.md) | concluída |
| 253 | T-214 | [Galeria padrão de avatares](253-T-214-galeria-padrao.md) | concluída |
| 254 | T-215 | [Integridade dos uploads](254-T-215-integridade-uploads.md) | concluída |
| 255 | T-216 | [Conteúdo padrão das classes (FEAT-39)](255-T-216-conteudo-padrao-classes.md) | concluída |
| 256 | T-217 | [Efeitos ativáveis das cartas da mão (FEAT-11)](256-T-217-efeitos-da-mao.md) | concluída |
| 257 | FEAT-11 | [Aditivo da mão validado (T-315 do FE)](257-FEAT-11-mao-validado.md) | concluída |
| 258 | FIX | [Preparador da FEAT-42 restaura o laboratório](258-FIX-preparador-feat-42-restaura-laboratorio.md) | concluída |
| 259 | FEAT-19 | [Acordo sobre objetivos da coleção](259-FEAT-19-objetivos.md) | concluída |
| 260 | FEAT-44 | [Planejamento da melhoria da IA (FEAT-44 a 47)](260-FEAT-44-planejamento-ia.md) | concluída |
| 261 | T-218 | [Linha de base da simulação de IA](261-T-218-linha-de-base-ia.md) | concluída |
| 262 | T-219 | [Estimativas de dano, ameaça e risco](262-T-219-estimativas-de-combate.md) | concluída |
| 263 | T-220 | [Repertório de combate e informação onisciente](263-T-220-repertorio-de-combate.md) | concluída |
| 264 | T-221 | [Meta do turno, rota e momento certo](264-T-221-meta-do-turno.md) | concluída |
| 265 | T-237 | [Objetivos da coleção](265-T-237-objetivos.md) | concluída |
| 266 | T-222 | [Sequências curtas e desempenho](266-T-222-sequencias.md) | concluída |
| 267 | T-223 | [Cooperação da IA](267-T-223-cooperacao.md) | concluída |
| 268 | T-224 | [Aceite da FEAT-44](268-T-224-aceite-ia.md) | concluída |
| 269 | T-225 | [Tolerância da IA e proposta da FEAT-45](269-T-225-tolerancia-ia.md) | concluída |
| 270 | T-226 | [Tolerância na decisão e no laboratório](270-T-226-tolerancia-ia.md) | concluída |
| 271 | T-227 | [Comparação de tolerâncias e entrega da FEAT-45](271-T-227-entrega-ia.md) | concluída |
| 272 | FIX | [Ajudante de IA descansa com vida baixa](272-FIX-descanso-vida-baixa.md) | concluída |
| 273 | docs | [Spec, roadmap e índice alinhados ao que já foi entregue](273-docs-situacao-alinhada.md) | concluída |
| 274 | T-228 | [Critérios extras dos inimigos e proposta da FEAT-46](274-T-228-criterios-inimigos.md) | concluída |
| 275 | T-229 a T-231 | [Critérios dos inimigos implementados (FEAT-46)](275-T-229-T-231-criterios-inimigos.md) | concluída |
| 276 | T-232 | [Fases por vida, ataque anunciado e proposta da FEAT-47](276-T-232-fases-ataque-anunciado.md) | concluída |
| 277 | T-233 a T-236 | [Fases por vida e ataque anunciado implementados (FEAT-47)](277-T-233-T-236-fases-ataque-anunciado.md) | concluída |
| 278 | T-238 | [Carta nas decisões anteriores ao primeiro ciclo (FEAT-22, aditivo T-336)](278-T-238-carta-nas-decisoes.md) | concluída |
| 279 | FIX | [Ajudante de IA dá o golpe final em vez de fugir ou passar](279-FIX-vitoria-ao-alcance.md) | concluída |
| 280 | T-239 | [Um inimigo por bloco (aditivo FEAT-04/13/31)](280-T-239-um-inimigo-por-bloco.md) | concluída |
| 281 | FEAT-48 | [Contrato do modo de jogo e tempo da partida](281-FEAT-48-contrato.md) | concluída |
| 282 | T-240 | [Domínio do tempo da partida (FEAT-48)](282-T-240-dominio-do-tempo.md) | concluída |
| 283 | T-241 | [Persistência do tempo da partida (FEAT-48)](283-T-241-persistencia-do-tempo.md) | concluída |
| 284 | T-242 | [Rotas do tempo da partida e das dimensões (FEAT-48)](284-T-242-rotas-do-tempo.md) | concluída |
| 285 | T-243 | [Entrega da FEAT-48](285-T-243-entrega-feat-48.md) | concluída |
| 286 | FEAT-49 | [Contrato e planejamento da ordenação da campanha](286-FEAT-49-contrato-e-planejamento.md) | concluída |
| 287 | T-244 | [Ordens e tamanhos de página da campanha (FEAT-49)](287-T-244-ordens-e-paginas-da-campanha.md) | concluída |
| 288 | T-245 | [Entrega da FEAT-49](288-T-245-entrega-feat-49.md) | concluída |
| 289 | FEAT-34 | [Preservar avatar nas ações](289-FEAT-34-avatar-acoes.md) | aguardando validação |
| 290 | FEAT-50 | [Planejamento do combate por turnos visíveis](290-FEAT-50-planejamento.md) | concluída |
| 291 | T-246 | [Limite de 40 ciclos e avatar dos ajudantes](291-T-246-limite-de-ciclos-e-avatar-dos-ajudantes.md) | concluída |
| 292 | T-247 | [Opções indisponíveis no combate](292-T-247-opcoes-indisponiveis.md) | concluída |
| 293 | T-248 | [Dicas dos itens de conclusão](293-T-248-dicas-dos-itens-de-conclusao.md) | concluída |
| 294 | T-249 | [Transições com alvos e vida](294-T-249-transicoes-com-alvos-e-vida.md) | aguardando revisão |
| 295 | T-250 | [Conteúdo de revealEnemyInfo](295-T-250-revelar-informacoes.md) | concluída |
| 296 | T-251 | [Revelação no combate](296-T-251-revelacao-combate.md) | concluída |
| 297 | T-252 | [Cartas de revelação e dicas](297-T-252-cartas-e-dicas.md) | aguardando revisão |
| 298 | T-253 | [Entrega da FEAT-50](298-T-253-entrega-feat-50.md) | concluída |
| 299 | T-253 | [Encerramento da FEAT-50](299-T-253-encerramento-feat-50.md) | concluída |
| 300 | FEAT-51 a FEAT-54 | [Acordo do contrato](300-FEAT-51-acordo.md) | concluída |
| 301 | T-254 | [Reforço de ataque](301-T-254-reforco.md) | concluída |
| 302 | T-254 | [Grupos para validar a FEAT-52](302-T-254-grupos-feat-52.md) | concluída |
| 303 | T-254 | [Encerramento da FEAT-52](303-T-254-encerramento-feat-52.md) | concluída |
| 304 | T-255 | [Recuperar e dicas diretas](304-T-255-recuperar-e-dicas.md) | concluída |
| 305 | T-255 | [Encerramento da FEAT-51](305-T-255-encerramento-feat-51.md) | concluída |
| 306 | T-256 | [Técnica de classe](306-T-256-tecnica-de-classe.md) | concluída |
| 307 | T-257 | [Comando de calibragem dos inimigos](307-T-257-calibragem.md) | concluída |
| 308 | T-258 | [Aplicação da calibragem](308-T-258-calibragem.md) | concluída |
| 309 | T-258 | [Encerramento da FEAT-54](309-T-258-encerramento-feat-54.md) | concluída |
| 310 | FEAT-54 | [Revisão do Momento 2 e pausa](310-FEAT-54-pausa.md) | concluída |
| 311 | AJUSTES-VOZ | [Skill `/ajustes-voz`](311-AJUSTES-VOZ-skill.md) | concluída |
| 312 | FEAT-55 | [Modelos 3D pontuais registrados e adiados](312-FEAT-55-modelos-3d-adiada.md) | concluída |
| 313 | TESTES-AFETADOS | [Rodar só os testes necessários](313-TESTES-AFETADOS-instrucoes.md) | concluída |
| 314 | REUTILIZACAO | [Reutilização primeiro, trabalho mais rápido e instruções separadas](314-REUTILIZACAO-instrucoes.md) | aguardando revisão |
| 315 | INSTRUCOES | [Auditoria das instruções de trabalho](315-INSTRUCOES-auditoria.md) | aguardando revisão |
| 316 | FEAT-56 a FEAT-59 | [Revisão do contrato e diagnóstico do Reforço](316-FEAT-56-revisao-contrato.md) | aguardando revisão |
| 317 | T-259 e T-260 | [Prévia do Reforço em grupo e id do Ferreiro Arcano](317-T-259-T-260-correcoes.md) | aguardando revisão |
| 318 | CHORE | [Planejamento e verificação por escopo](318-chore-fluxo.md) | aguardando revisão |
| 319 | T-261 | [Grupo com classe inativa](319-T-261.md) | aguardando revisão |
| 320 | T-262 | [Travas e textos das classes](320-T-262.md) | aguardando revisão |
| 321 | T-263 | [Consulta ao descarte](321-T-263.md) | aguardando revisão |
| 322 | T-264 | [Entrega de grupos, catálogo e descarte](322-T-264.md) | aguardando revisão |
| 323 | T-265 a T-267 | [Técnica no combate, avisos e bloqueio do Reforço](323-T-265-T-267.md) | aguardando revisão |
| 324 | T-268 e T-269 | [Presença Opressora no conteúdo e entrega](324-T-268-T-269.md) | aguardando revisão |
| 325 | FEAT-39 e FEAT-56 a FEAT-59 | [Retorno parcial da integração](325-integracao-parcial.md) | aguardando revisão |
| 326 | FEAT-39 e FEAT-56 a FEAT-59 | [Campanhas adicionais de integração](326-integracao-adicional.md) | validação parcial |
| 327 | FEAT-57 e FEAT-59 | [Revelação em combate e análise do descarte](327-integracao-adicional.md) | validação parcial |
| 328 | FEAT-57 | [Migalha de Sorte](328-migalha-de-sorte.md) | aguardando revisão |
| 329 | FEAT-57 e FEAT-59 | [FEAT-57 validada e preparo da revelação](329-FEAT-57-validada.md) | aguardando revisão |
| 330 | FEAT-60 | [Planejamento dos efeitos das especializações](330-FEAT-60-planejamento.md) | aguardando revisão |
| 331 | FEAT-60 | [Efeitos das especializações: base e Guerreiro](331-FEAT-60-lotes-0-e-1.md) | aguardando revisão |
| 332 | FEAT-60 | [Retorno da validação dos lotes 0 e 1](332-feat-60-validacao.md) | aguardando revisão |
| 333 | FEAT-60 | [Planejamento do lote 2 das especializações](333-FEAT-60-lote-2-planejamento.md) | aguardando revisão |
| 334 | FEAT-60 | [Lote 2 acordado e motor dos efeitos](334-FEAT-60-lote-2-motor.md) | aguardando revisão |
| 335 | FEAT-60 | [Conteúdo e validação do lote 2](335-FEAT-60-lote-2-conteudo.md) | aguardando revisão |
| 336 | FEAT-60 | [Entrega do lote 2](336-FEAT-60-lote-2-entrega.md) | aguardando revisão |
| 337 | FEAT-60 | [Retorno da validação do lote 2](337-FEAT-60-lote-2-validacao.md) | aguardando revisão |
| 338 | FEAT-60 | [Planejamento do lote 3 das especializações](338-FEAT-60-lote-3-planejamento.md) | aguardando revisão |
| 339 | FEAT-60 | [Lote 3 no motor e no Editor](339-FEAT-60-lote-3-motor.md) | aguardando revisão |
| 340 | AMBIENTE-TESTE | [Ambiente de teste compartilhado](340-AMBIENTE-TESTE.md) | concluída por aceite do autor |
| 341 | FEAT-60 | [Lote 4: planejamento e entrega](341-FEAT-60-lote-4.md) | aguardando revisão |
| 342 | FEAT-60 | [Lote 5: planejamento e entrega](342-FEAT-60-lote-5.md) | aguardando revisão |
| 343 | FEAT-60 | [Lote 6: planejamento e entrega](343-FEAT-60-lote-6.md) | aguardando revisão |
| 344 | FEAT-60 | [Lote 7](344-FEAT-60-lote-7.md) | aguardando revisão |
| 345 | FEAT-60 | [Lote 8](345-FEAT-60-lote-8.md) | aguardando revisão |
| 346 | FEAT-60 | [Lote 9](346-FEAT-60-lote-9.md) | aguardando revisão |
| 347 | FEAT-60 | [Lote 7, aviso de veneno](347-FEAT-60-veneno.md) | aguardando revisão |
| 348 | AMBIENTE-TESTE | [Operações e isolamento do ambiente](348-ambiente-descartavel.md) | aguardando revisão |
