# Misadventures — Contrato frontend ↔ backend

> **Versão do contrato:** 1.220 · **Data:** 2026-12-30
>
> **Arquivo compartilhado:** a mesma cópia vive no repositório do frontend e no do backend. Quem altera incrementa a versão, registra no histórico (§5) e o autor copia o arquivo inteiro para o outro lado. O protocolo completo está em [`ROADMAP.md`](ROADMAP.md) §2.
>
> As regras do jogo estão em [`README.md`](README.md); este arquivo só define **o que trafega** entre os dois lados.

## 0. Situação de cada seção

| Situação | Significado |
|---|---|
| `proposto (FE)` / `proposto (BE)` | Um lado escreveu; o outro ainda não confirmou. |
| `acordado` | Os dois lados confirmaram; pode ser implementado. |
| `implementado (BE)` | O backend entregou e testou. |
| `validado` | O frontend rodou o cenário contra o backend real e passou. Só aqui a FEAT pode fechar. |

## 1. Convenções — `acordado`

### 1.1 Transporte
- Momentos 1 e 2 do roadmap: **HTTP + JSON**.
- Momento 3 (FEAT-26): **Socket.IO** para o tempo real (README II.2). Os formatos de estado e de eventos continuam os mesmos; muda só o transporte.
- O frontend lê o endereço do backend de configuração (`VITE_API_URL`, spec D-10).

### 1.2 Nomes
- Campos, rotas e eventos em **inglês**, `camelCase` nos campos JSON; rotas em `kebab-case`.
- Valores de enumeração são strings em `camelCase` (ex.: `"strength"`, `"startEvent"`).
- Variantes usam o campo discriminante `type`.
- Identificadores de entidades (`id`) são strings.
- A palavra `event` **nunca aparece sozinha**: o termo do jogo é sempre qualificado (`randomEvent`, `combatEvent`, `eventCard`, `eventDeck`, `startEvent`) e o registro técnico do que aconteceu é `domainEvent`.

### 1.3 Valores
- O backend envia os valores **já calculados e arredondados** como o jogador deve vê-los (vida, Pico, Vigor, modificadores, preços, custos). O frontend não refaz contas.
- Quando a tela precisa saber o que o jogador pode fazer (ações de zona disponíveis, custo em pontos de ação, alvos válidos), o backend envia a lista pronta.
- Datas e horários em ISO 8601 UTC (`"2026-11-13T18:00:00Z"`).

### 1.4 Erros
- Status HTTP 4xx/5xx com o corpo:

```json
{ "error": { "code": "UPPER_SNAKE_CASE", "message": "Texto para o jogador, em pt-BR.", "details": {} } }
```

- `code` vem da lista de §4; `details` é opcional.
- O frontend decide o comportamento pelo `code` e mostra `message`.

### 1.5 Versão
O backend informa qual versão deste contrato implementa (o endpoint é definido na seção da FEAT-01).

### 1.6 Estado e intenções
O frontend lê o **estado** e envia **intenções** (o que o jogador quer fazer). O backend valida a intenção, aplica as regras e devolve o novo estado (ou um erro de §1.4). O transporte dos acontecimentos intermediários está definido na FEAT-21, conforme a decisão da P-02.

## 2. Glossário termo → identificador — `acordado`

Base dos nomes no código dos dois lados e dos termos com destaque e tooltip (README II.4). Novos termos entram junto com a seção da FEAT que os usa.

### 2.1 Tempo (README 2.1)

| Termo | Identificador | Observação |
|---|---|---|
| Vez | `turn` | só fora do combate |
| Rodada | `round` | só fora do combate |
| Turno de combate | `combatTurn` | só dentro do combate |
| Ciclo de combate | `combatCycle` | só dentro do combate |

### 2.2 Mundo e partida (README 2.2, 3, 28)

| Termo | Identificador |
|---|---|
| Dimensão / Carta de Dimensão | `dimension` / `dimensionCard` |
| Zona / título / tipo de zona / local | `zone` / `title` / `zoneType` / `location` |
| Setas de conexão / travessia | `connectionArrows` / `crossing` |
| Mapa / cidade inicial | `map` / `startingCity` |
| Ação de zona / ponto de ação | `zoneAction` / `actionPoints` |
| Grupo (de campanha) / save / sessão / partida | `party` / `save` / `session` / `match` |
| Host / ajudante de IA / ajudante (de combate) | `host` / `aiHelper` / `combatHelper` |
| Jogo solo | `solo` |
| Spawn / ponto de respawn / nocaute | `spawn` / `respawnPoint` / `knockout` |
| Item de conclusão / prêmio máximo | `completionItem` / `grandPrize` |
| Coleção | `collection` |
| Deck de eventos / de recompensas / de missões / de reserva | `eventDeck` / `rewardDeck` / `questDeck` / `reserveDeck` |
| Evento aleatório / evento de combate / carta de evento | `randomEvent` / `combatEvent` / `eventCard` |
| Coisa boa / coisa ruim | `goodOutcome` / `badOutcome` |

### 2.3 Personagem (README 4 a 9)

| Termo | Identificador |
|---|---|
| Classe (primária) / especialização / trava | `playerClass` / `specialization` / `deckLock` |
| Carta de atributo / atributo | `attributeCard` / `attribute` |
| Básica / Sinérgica / Aprimorada | `basic` / `synergy` / `enhanced` |
| Deck de atributos / mão / pilha de descarte de atributos | `attributeDeck` / `hand` / `attributeDiscardPile` |
| Build / cartas em jogo | `build` / `cardsInPlay` |
| Recurso / equipamento / item / etiqueta (Tipos) | `resource` / `equipment` / `item` / `tags` |
| Inventário / pasta de TCG / cofre / bolsa / ouro | `inventory` / `binder` / `vault` / `purse` / `gold` |
| Montaria / limbo | `mount` / `limbo` |
| Vida / vida máxima | `health` / `maxHealth` |
| Modificador | `modifier` |
| Energia / Pico / Vigor / Exaustão | `energy` / `peak` / `vigor` / `exhaustion` |
| Raridade (Comum, Incomum, Rara, Épica, Lendária) | `rarity` (`common`, `uncommon`, `rare`, `epic`, `legendary`) |
| Booster | `booster` |

**Atributos** (`attribute`, README 4.1): Força `strength`, Destreza `dexterity`, Resistência `endurance`, Inteligência `intelligence`, Sabedoria `wisdom`, Carisma `charisma`, Espírito `spirit`, Sanidade `sanity`, Sorte `luck`. *(Resistência vira `endurance` para não confundir com a resistência a elementos.)*

**Modificadores** (`modifier`, README 7.1): Ataque `attack`, Defesa `defense`, Precisão `accuracy`, Esquiva `evasion`, Celeridade `celerity`, Perfuração `piercing`, Reflexão `reflection`.

### 2.4 Efeitos, combate e serviços (README 13 a 26)

| Termo | Identificador |
|---|---|
| Efeito / gatilho / custo / ativação / duração | `effect` / `trigger` / `cost` / `activation` / `duration` |
| Status / buff / debuff | `status` / `buff` / `debuff` |
| Habilidade / inimigo / elemento | `ability` / `enemy` / `element` |
| Amplificar / unidade de Amplificar (README 17.2, FEAT-42) | `amplify` / `units` |
| Missão de zona / de provação / do mentor | `zoneQuest` / `trialQuest` / `mentorQuest` |
| Mercado / Ferreiro / Estábulo | `market` / `blacksmith` / `stable` |

### 2.5 Ações de zona padrão (`zoneAction`, README 12.2)

| Ação | Identificador |
|---|---|
| Movimentar | `move` |
| Recuperar | `recover` |
| Preparar | `prepare` |
| Ajustar deck | `adjustDeck` |
| Negociar | `negotiate` |
| Abandonar missão | `abandonQuest` |
| Oficina do Artífice | `artificerWorkshop` |
| Iniciar evento | `startEvent` |
| Vasculhar | `scavenge` |
| Usar cofre | `useVault` |
| Pegar / Continuar / Finalizar missão | `takeQuest` / `continueQuest` / `finishQuest` |
| Pegar missão de provação | `takeTrialQuest` |
| Concluir dimensão | `completeDimension` |
| Ir ao Ferreiro | `visitBlacksmith` |
| Ir ao Mercado | `visitMarket` |
| Treinar com mentor | `trainWithMentor` |
| Salvar ponto de respawn | `saveRespawnPoint` |

### 2.6 Laboratório (README II.6, Apêndice A) — FEAT-03

| Termo | Identificador |
|---|---|
| Laboratório / configuração do jogo | `lab` / `gameConfig` |
| Jogadores mínimo / máximo (README 1.3) | `minPlayers` / `maxPlayers` |
| Pontos de ação por vez (README 11.1) | `actionPointsPerTurn` |
| Pico inicial / Vigor inicial (README 7.4) | `initialPeak` / `initialVigor` |
| Vida base / ouro inicial / mão inicial (README 9.1) | `baseHealth` / `initialGold` / `initialHandSize` |

### 2.7 Catálogo (README 3, 4.3, 5, 8.6, 14, 16, 18, 27) — FEAT-04

| Termo | Identificador |
|---|---|
| Catálogo / tipo de carta / texto de regra | `catalog` / `cardType` / `ruleText` |
| Flavor text / raridade | `flavorText` / `rarity` |
| Polaridade do efeito de zona (positivo/negativo) | `polarity` (`positive`, `negative`) |
| Tipo de carta de atributo | `attributeKind` |
| Categoria de equipamento (slot) / de item | `slot` / `itemCategory` |
| Requisito de Pico / restrição de classe / bloqueia escudo | `peakRequirement` / `classRestriction` / `blocksShield` |
| Refino / encantamento / ajuste de preço | `refinement` / `enchantment` / `priceMultiplier` |
| Estado do equipamento / quebrado / marca de reparo / encantamento ligado | `equipmentState` / `broken` / `repairMarks` / `active` |
| Receita / lista de encantamentos do ferreiro / encantamento extra (Ferreiro Arcano) | `recipe` / `blacksmith.enchantments` / `extra` |
| Requisitos de resolução / Sem fuga | `requirements` / `noEscape` |
| Limiar de fuga | `escapeThreshold` |
| Tipo / criatura / categoria / comportamento do inimigo | `enemyTypes` / `creature` / `enemyCategory` / `behavior` |

**Tipos de zona** (`zoneType`, README 3.3): Montanhosa `mountainous`, Florestal `forest`, Costeira `coastal`, Lacustre `lacustrine`, Pantanosa `swamp`, Campestre `grassland`, Desértica `desert`, Vulcânica `volcanic`, Fluvial `fluvial`, Subterrânea `underground`, Urbana `urban`, Rural `rural`, Habitada `inhabited`, Fortificada `fortified`, Religiosa `religious`, Industrial `industrial`.

**Categorias de equipamento** (`slot`, README 5.1): Cabeça `head`, Tronco `torso`, Inferior `legs`, Calçado `feet`, Capa `cape`, Arma `weapon`, Escudo `shield`, Acessório `accessory`.

**Categorias de item** (`itemCategory`, README 5.2): Consumíveis `consumable`, Materiais `material`, Relíquias `relic`, Ferramentas `tool`, Tesouros `treasure`, Documentos `document`, Boosters `booster`, Objetos especiais `special`.

**Classes** (`playerClass`, README 8.6): Guerreiro `warrior`, Mago `mage`, Ladino `rogue`, Clérigo `cleric`, Patrulheiro `ranger`, Druida `druid`, Monge `monk`, Bardo `bard`, Alquimista `alchemist`, Artífice `artificer`, Bruxo `warlock`, Feiticeiro `sorcerer`.

**Elementos** (`element`, README 16.2): Terra `earth`, Água `water`, Fogo `fire`, Ar `air`, Gélido `frost`, Elétrico `electric`, Orgânico `organic`, Tóxico `toxic`, Arcano `arcane`, Obscuro `dark`, Celestial `celestial`, Dracônico `draconic`, Cósmico `cosmic`, Sônico `sonic`, Psíquico `psychic`, Sanguíneo `blood`, Espiritual `spiritual`.

**Tipos de inimigo** (`enemyTypes`, README 18.2): Fera `beast`, Humanoide `humanoid`, Morto-vivo `undead`, Espírito `spirit`, Demônio `demon`, Celestial `celestial`, Elemental `elemental`, Constructo `construct`, Dracônico `draconic`, Aberração `aberration`, Planta `plant`.

**Categorias de inimigo** (`enemyCategory`, README 18.3): Comum `common`, Elite `elite`, Chefe `boss`.

**Comportamento** (`behavior`, README 18.1): Agressivo `aggressive`, Defensivo `defensive`, Suporte `support`, Caçador `hunter`.

**Critérios de alvo do inimigo** (`EnemyTargetPriority`, README B.30 b, FEAT-46): menor Defesa `lowestDefense`, menor vida `lowestHealth`, último atacante `lastAttacker`, maior ameaça `highestThreat`, pode ser nocauteado `knockoutChance`, curandeiro `healer`. **Critérios extras de habilidade** (`EnemyAbilityPriority`): Área `area`, finalizar `finisher`.

**Fases e ataque anunciado** (README B.30 c, FEAT-47): fases `phases`, limite de vida da fase `healthBelowPercent`, habilidade anunciada `telegraphed`, anúncio pendente `announcement`.

### 2.8 Campanha (README 28.1) — FEAT-05

| Termo | Identificador |
|---|---|
| Membro do grupo / nome do personagem | `member` / `characterName` |
| Situação do grupo: sem sessão / em sessão | `status` (`idle`, `inSession`) |
| Continuar / Encerrar sessão / Abandonar a partida | `startSession` / `endSession` / `abandonParty` |
| Última gravação do save | `savedAt` |

*(Grupo, save, sessão, host e jogo solo já estão em §2.2.)*

### 2.9 Editor de conteúdo (README 27, II.6) — FEAT-31

| Termo | Identificador |
|---|---|
| Editor de conteúdo | `contentEditor` (rotas `/lab/content`) |
| Rascunho / publicada / situação | `draft` / `published` / `status` (`ContentStatus`) |
| Identificador (slug) da carta | `slug` |
| Publicar / duplicar | `publish` / `duplicate` |
| Validar como dimensão / problemas | `validateDimension` / `problems` |
| Exportar / importar / substituir | `export` / `import` / `replace` |

### 2.10 Preparação da partida (README 3.2, 3.5, 4.4, 8, 9, 10.1, 11.2) — FEAT-06

| Termo | Identificador |
|---|---|
| Ordem de lançamento / zona de chegada | `releaseOrder` / `arrivalZoneTitle` |
| Forma das 2 setas: opostas / vizinhas | `arrowLayout` (`straight`, `corner`) |
| Direção na mesa (norte, leste, sul, oeste) | `direction` (`north`, `east`, `south`, `west`) |
| Lados das setas de conexão de uma zona | `arrowSides` (lista de `direction`) |
| Definição de classe / deck pré-pronto | `classDefinition` / `starterDeck` |
| Atributos essenciais / modificadores base | `essentialAttributes` / `baseModifiers` |
| Trava cumprida | `deckLockMet` |
| Ordem dos jogadores | `turnOrder` |
| Vida base / vida atual | `baseHealth` / `health` |
| Tamanho mínimo da build | `minDeckSize` |
| Trava de classe com 1 / 2 essenciais | `lockOneEssential` / `lockTwoEssentials` |
| Tentativas máximas do gerador de mapa | `mapMaxAttempts` |

*(Dimensão, Carta de Dimensão, travessia, mapa, cidade inicial, classe, trava, build, mão, Pico, Vigor e vida máxima já estão em §2.2 e §2.3.)*

### 2.11 Mapa e Movimentar (README 3.5, 12.2) — FEAT-07

| Termo | Identificador |
|---|---|
| Ação do jogador (intenção) | `PartyAction` (rota `/parties/:partyId/actions`) |
| Destinos do Movimentar | `moveTargets` |

*(Movimentar = `move`, §2.5; travessia = `crossing`, §2.2.)*

### 2.12 A vez (README 11.1, 12.1) — FEAT-08

| Termo | Identificador |
|---|---|
| Pontos de ação (restantes na vez) | `actionPoints` |
| Pontos de ação por vez | `actionPointsPerTurn` (já na FEAT-03) |
| Encerrar a vez | `endTurn` |
| Ações disponíveis agora | `availableActions` |
| Sem pontos de ação | `noActionPoints` |

*(Vez = `turn` e rodada = `round`, §2.1.)*

### 2.13 Deck de atributos (README 4.3, 4.4, 6.3, 8.2, 12.5) — FEAT-09

| Termo | Identificador |
|---|---|
| Build (lista de cartas do deck salva) | `build` |
| Tamanho da build (cartas em jogo) | `buildSize` |
| Pasta de TCG / capacidade | `tcgFolder` / `tcgFolderCapacity` |
| Recuperar | `recover` |
| Opções do Recuperar: (a) comprar até N na mão / (b) mão no deck / (c) descarte no deck / (d) só vida e Vigor | `drawToHand` / `shuffleHand` / `shuffleDiscard` / `none` |
| Ajustar deck | `adjustDeck` |
| Cópias máx. de sinérgicas/aprimoradas no deck | `maxCopiesPerCard` |
| Build irregular (abaixo do mínimo) | `buildBelowMinimum` |

### 2.14 Inventário, equipar e bolsa (README 5.1, 5.3, 6.2, 7.4, 12.2) — FEAT-10

| Termo | Identificador |
|---|---|
| Inventário / capacidade / quantidade empilhada no slot | `inventory` / `inventoryCapacity` / `quantity` |
| Equipamentos em uso (por categoria) | `equipment` |
| Capacidade da bolsa | `purseCapacity` |
| Modificadores efetivos (base + equipamentos, × Pico) | `effectiveModifiers` |
| Preparar: equipar / guardar | `prepare` (`operation`: `equip` / `unequip`) |
| Doação do laboratório | `labGrant` (rota `/lab/parties/:partyId/members/:memberId/grants`) |

*(Inventário, bolsa e ouro já estão em §2.3; Preparar = `prepare`, §2.5; categorias de equipamento = `slot`, §2.7.)*

### 2.15 Cofre, limbo e Vasculhar (README 3.4, 6.4, 6.5, 12.6) — FEAT-32

| Termo | Identificador |
|---|---|
| Slots do cofre / slots de decks / ouro do cofre | `vault.slots` / `vault.decks` (capacidade `vaultDeckSlots`) / `vault.gold` |
| Capacidades do cofre | `vaultCapacity` / `vaultDeckSlots` / `vaultGoldCapacity` |
| Operação do cofre: guardar / retirar / guardar ouro / retirar ouro / Descartar | `store` / `take` / `storeGold` / `takeGold` / `discard` |
| Guardar deck / desmontar deck / trocar a build / editar a build | `saveDeck` / `unpackDeck` / `swapBuild` / `editBuild` |
| Limbo | `limbo` (não trafega) |
| Ferramenta (tipo) / zonas onde vasculha / ferramenta que coleta a carta | `toolKind` / `scavengeZoneTypes` / `scavengeTool` |
| Cartas que se pode pedir no Vasculhar | `scavengeTargets` |
| Resultado do último Vasculhar | `lastScavenge` |

*(Cofre = `vault`, §2.3; Usar cofre = `useVault` e Vasculhar = `scavenge`, §2.5; deck de recompensas = `rewardDeck`, §2.2.)*

### 2.16 Efeitos e status (README 13, 13.1 a 13.6) — FEAT-11

| Termo | Identificador | Observação |
|---|---|---|
| Efeito / texto do efeito | `effect` / `text` | `text` é só para exibir |
| Tipo de gatilho / custo / ativação / duração | `kind` | discriminante dentro de `trigger`, `cost[]`, `activation[]`, `duration` |
| Marcação (buff/debuff) | `mark` (`buff`, `debuff`) | zona e dimensão usam `polarity` |
| Efeito passivo | — | sem `trigger` e sem `cost` |
| Efeito ativável agora | `activatableEffects` | lista pronta do backend |
| Status do jogador | `statuses` / `statusId` | criado ao ativar efeito com duração |
| Ativar efeito (Preparar, parte b) | `prepare` (`operation`: `activate`) | |
| Pagamento escolhido | `payment` (`handCards`) | cartas da mão para o custo de descartar |
| Escolha de cartas da mão pedida | `handPayment` (`count`, `text`) | pronta do backend (v0.50) |
| Quantidade variável (13.2) | `Quantity` (`base`, `multiplier`, `minimum`) | "mín. N" = `minimum` |
| Fase do evento aleatório | `EventPhase` (`anticipation`, `encounter`, `success`, `setback`) | executada na FEAT-12 |

### 2.17 Mercado (README 6.4, 24) — FEAT-16

| Termo | Identificador | Observação |
|---|---|---|
| Mercado da zona (estoque + singles) | `market` (`stock`, `singles`) | na carta de zona; `PlayerState.market` é a projeção com preços |
| Ir ao Mercado | `visitMarket` (`operations`) | lote, como `useVault` |
| Fator do mercado | `factorPercent` | pontos percentuais |
| Vitrine de singles / slot | `showcase` / `slotIndex` | |
| Ajuste de preço da carta | `priceMultiplier` | |
| Preço base de estoque / lote | `stockPrice` / `stockQuantity` | |
| Coleção do booster | `boosterCollectionId` | |
| Abrir booster | `openBooster` | no Preparar e no Usar cofre |
| Expansão (serviço do mercado) | `expansions` / `MarketExpansion` (`vaultSlots`, `deckSlots`, `tcgFolder`, `purse`, `vaultGold`) | |

### 2.18 Conclusão da dimensão (README 3.2, 28.1) — FEAT-19

| Termo | Identificador | Observação |
|---|---|---|
| Concluir dimensão | `completeDimension` | ação contextual, 1 PA |
| Conclusão (da Carta de Dimensão) | `completion` (`zoneTitle`, `requirement`, `grandPrize`, `finalBoss`) | |
| Chefe final | `finalBoss` | impresso na Carta de Dimensão |
| Área de itens de conclusão | `PlayerState.completionItems` | sem slot |
| Resumo da conclusão | `lastDimensionCompletion` | |
| Save congelado | `status: 'frozen'` | |
| Objetivos da coleção (dimensões concluídas e passos da atual) | `objectives` (`completedDimensions`, `current.steps`) | aditivo v1.133 |
| Passo: reunir os itens / concluir a dimensão | `gatherItems` / `completeDimension` | |

### 2.19 HUD: composição e avatar (README 7.1, 7.4, 28.1) — FEAT-34

| Termo | Identificador | Observação |
|---|---|---|
| Composição do modificador | `PlayerState.modifierBreakdown` | parcelas `ModifierComponent` (`label`, `operation`, `amount`) |
| Avatar | `avatarId` / `AvatarOption` | imagem pela `imageUrl` do backend (FEAT-35); sem ela, o substituto do frontend |

### 2.20 Imagens do conteúdo (README 27, II.6) — FEAT-35

| Termo | Identificador | Observação |
|---|---|---|
| Imagem | `Asset` / `assetId` | id = SHA-256 do conteúdo + extensão; rotas `/lab/content/assets` |
| Arte da carta | `artAssetId` / `imageUrl` | `imageUrl` sempre pronta do backend |
| Servidor de imagens | `PUBLIC_ASSETS_URL` | `nginx` fora do backend |

### 2.21 Mesa de coleções no editor (README 27, II.6) — FEAT-36

| Termo | Identificador | Observação |
|---|---|---|
| Filtros do editor | `EditorCardFilters` | query da lista de cartas do editor |
| Só cartas sem arte / com arte | `hasArt` = `false` / `true` | |
| Tipo de inimigo (um) | `enemyType` | casa com qualquer inimigo do evento cujo `enemyTypes` contém o valor |

*(Raridade, tipo de zona, slot, categoria de item, categoria de inimigo e restrição de classe já estão em §2.3 e §2.7.)*

### 2.22 Novo jogo e personalização do jogador (README 4.3, 4.4, 8, 27, 28.1) — FEAT-39

| Termo | Identificador | Observação |
|---|---|---|
| Afinidade de atributo (essencial, alta, média, baixa) | `attributeAffinity` (`essential`, `high`, `medium`, `low`) | por classe, os 9 atributos |
| Capa da coleção | `coverAssetId` / `coverImageUrl` | |
| Conferência da build | `buildCheck` (rota `build-check`) | |
| Preferências do jogador | `playerPreferences` (rotas `/player/*`) | |
| Fundo do mapa | `mapBackground` | |
| Pontos fortes / pontos fracos da classe | `strengths` / `weaknesses` | textos de apresentação (aditivo v1.121) |
| Miniatura (FEAT-40) | `thumbnailUrl` / `coverThumbnailUrl` | |
| Realinhar / modificador principal da cópia / realinhado (FEAT-41) | `realign` / `primaryModifierIndex` / `realigned` | README 25.6 |

### 2.23 Lista global de habilidades e restrições (README 17, 17.3, 25.3) — FEAT-43

| Termo | Identificador | Observação |
|---|---|---|
| Lista global de habilidades | `LibraryAbility` (rotas `/lab/content/abilities`) | fora das coleções |
| Quem pode ter (jogador, inimigo, ambos) | `holder` (`player`, `enemy`, `both`) | `enemy` = pool exclusiva (17.5) |
| Restrição de equipamento | `equipmentRestriction` (`slots`, `tags`, `classes`, `specializations`, `rarities`) | onde pode ser impressa ou encantada |
| Restrição de especialização | `specializationRestriction` | equipamento e habilidade |
| Slot de habilidade | `EnchantmentKind` `ability` | README 25.3 |
| Referência às habilidades | `abilityIds` / `abilityId` | entrada do editor |

### 2.24 Modo de jogo e tempo da partida (README 1.4, 28.1) — FEAT-48

| Termo | Identificador | Observação |
|---|---|---|
| Ordem da campanha | `CatalogDimension` (`GET /catalog/dimensions`) | dimensões lançadas, por `releaseOrder` |
| Tempo da partida (na dimensão) | `playTimeSeconds` | segundos inteiros, contados pelo backend |
| Aviso de tempo / contando / pausado | `play-time` / `active` / `paused` | |
| Resumo da conclusão visto | `dimension-completion/acknowledge` | apaga o tempo |

### 2.25 Informações do inimigo e dicas (README 13.3, 18.1) — FEAT-50

| Termo | Identificador | Observação |
|---|---|---|
| Informação do inimigo (modificadores, habilidades, Vigor, fases) | `EnemyInfo` (`modifiers`, `abilities`, `vigor`, `phases`) | |
| Informação revelada | `revealedInfo` | por inimigo, até o fim do combate |
| Revelar informação do inimigo | `revealEnemyInfo` | ativação de efeito |
| Opção indisponível no combate | `unavailableOptions` / `reasonText` | motivo pronto do backend |
| Dica do item de conclusão | `hint` | na Carta de Dimensão e em `objectives` |

### 2.26 Reforço e Técnica de classe (README 8.9, 19.3) — FEAT-52 e FEAT-53

| Termo | Identificador | Observação |
|---|---|---|
| Reforço (de ataque) | `attackBoost` / `boostCopyIds` | só no ataque básico |
| Carta principal / secundária | `role` (`main`, `secondary`) | em `boostableCards` |
| Técnica de classe | `classTechnique` / `useClassTechnique` | não é `ability` |

### 2.27 Pedidos da revisão de voz (README 8.2, 8.9, 11.4, 19.3) — FEAT-56 a FEAT-59 — `acordado`

| Termo | Identificador | Observação |
|---|---|---|
| Cartas do descarte, em ordem de entrada | `attributeDiscardPile` | FEAT-57 |
| Foi ao mercado / ao ferreiro / recuperou | `marketVisited` / `blacksmithVisited` / `recovered` | acontecimentos, FEAT-58 |
| Impedir o Reforço / alvos que aceitam Reforço | `forbidAttackBoost` / `boostTargetIds` | FEAT-59 |
| Limite de uso do efeito | `limit` (`uses`, `per`) | FEAT-60 |
| Bônus para si e aliados no combate | `combatAuraFlat` | FEAT-60 |
| Vida em % / equipamento em uso | `whileHealthPercent` / `whileEquipped` | FEAT-60 |
| Ao fazer um ataque básico / ao fim do ciclo | `onBasicAttack` / `onCombatCycleEnd` | FEAT-60 |
| Encantamento extra (Ferreiro Arcano) | `extraEnchantment` | FEAT-60 |
| Contra um alvo de certo tipo | `whileTargetEnemyType` | FEAT-60, lote 2 |
| Ao causar dano com habilidade do elemento | `onElementAbilityDamage` | FEAT-60, lote 2 |
| Contra um alvo com certa vida | `whileTargetHealthPercent` | FEAT-60, lote 3 |
| Primeiro ataque, antes de o alvo agir | `whileFirstStrike` | FEAT-60, lote 3 |
| Sem equipamento no slot | `whileSlotEmpty` | FEAT-60, lote 3 |
| Ao pagar um custo com vida | `onLifeCostPaid` | FEAT-60, lote 3 |
| Redução para todos os inimigos no combate | `enemyAuraFlat` | FEAT-60, lote 3 |
| Bônus conforme a habilidade usada | `whileUsingAbility` | FEAT-60, lote 4 |
| Custo em Vigor / cargas da habilidade | `abilityVigorCostModifier` / `channelChargeModifier` | FEAT-60, lote 4 |
| Efeitos negativos mais fortes em inimigos | `enemyDebuffBoost` | FEAT-60, lote 4 |
| Janela de escolha de um efeito | `effectChoice` / `resolveEffectChoice` | FEAT-60, lote 4 |
| Até o fim do próximo combate ou da vez | `untilCombatOrTurnEnd` | FEAT-60, lote 5 |
| Vigor para o dono e os aliados na zona | `restoreVigorInZone` | FEAT-60, lote 5 |
| Ignora efeitos negativos de entrar em uma zona | `ignoreZoneEntryHarm` | FEAT-60, lote 5 |
| Curas mais fortes | `healingBonus` | FEAT-60, lote 6 |
| Consumíveis de uma etiqueta mais fortes | `consumableBonus` | FEAT-60, lote 6 |
| Consumíveis de dano mais fortes, em todos os inimigos | `damageConsumableBonus` | FEAT-60, lote 6 |
| Bônus por equipamento refinado | `refinedEquipmentBonus` | FEAT-60, lote 6 |
| Menos materiais ao Criar | `craftMaterialDiscount` | FEAT-60, lote 6 |
| Carta extra e uso grátis do Vasculhar | `extraScavenge`, `freeScavenge` | FEAT-60, lote 6 |
| Preços do mercado | `marketPriceModifier` | FEAT-60, lote 6 |
| Ao vencer um combate; rolagem por ouro | `onCombatWon`, `rollGold` | FEAT-60, lote 6 |
| Trava da classe e da especialização | `lockMinimums` | aditivo FEAT-39 |

## 3. Features

Uma seção por FEAT do roadmap, criada pelo lado que propõe a mudança e confirmada pelo outro. Modelo:

```
### FEAT-nn — <título> — `proposto (FE)`
Regras: README <seções>
#### Endpoints
| Método | Rota | Pedido | Resposta | Erros |
#### Tipos
(TypeScript, como vão para o código; uniões discriminadas por `type`)
#### Cenários de validação
- Dado <estado no backend>, quando <pedido>, então <resposta exata>.
  (os mesmos cenários alimentam as fixtures do MSW e os testes do backend)
```

### FEAT-01 — Esqueleto técnico (endpoint mínimo) — `implementado (BE)`

Regras: README II.2, II.3 (requisitos técnicos; nenhuma regra de jogo envolvida).

Fecho da FEAT-01: um endpoint que prova a ponte FE↔BE de ponta a ponta e informa a versão deste contrato que o backend implementa (§1.5).

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| GET | `/health` | — | `200` `HealthResponse` | `500` `INTERNAL_ERROR` |

Qualquer rota desconhecida (qualquer método) responde `404` com o corpo de §1.4 e código `NOT_FOUND` — valida o formato de erro de ponta a ponta.

Falha inesperada em qualquer endpoint (exceção não tratada, banco fora do ar) responde `500` com o corpo de §1.4, código `INTERNAL_ERROR` e mensagem "Erro inesperado no servidor. Tente novamente.". Sem cenário de validação: provocar um 500 exigiria endpoint de depuração fora do laboratório; o backend cobre o caso com um teste e2e do filtro de erros.

#### Tipos

```ts
/** GET /health — prova a ponte FE↔BE e informa a versão do contrato (§1.5). */
interface HealthResponse {
  status: 'ok'
  /** Versão deste arquivo que o backend implementa (ex.: "0.3"). */
  contractVersion: string
}
```

#### Cenários de validação

- Dado o backend no ar, quando `GET /health`, então `200` com `{ "status": "ok", "contractVersion": <versão do cabeçalho deste arquivo no momento da validação> }`.
- Dado o backend no ar, quando `GET /rota-que-nao-existe`, então `404` com `{ "error": { "code": "NOT_FOUND", "message": "Recurso não encontrado." } }`.

### FEAT-03 — Esqueleto do laboratório (configuração ajustável) — `validado`

Regras: README II.6 e Apêndice A. As rotas só existem com o laboratório ligado; desligado, qualquer `/lab/*` responde `404` `NOT_FOUND`, como uma rota desconhecida (FEAT-01). A checagem de admin (README II.6) entra com a autenticação (FEAT-25).

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| GET | `/lab/config` | — | `200` `LabConfig` | `404` `NOT_FOUND` |
| PATCH | `/lab/config` | `LabConfigPatch` | `200` `LabConfig` | `400` `LAB_CONFIG_INVALID`, `404` `NOT_FOUND` |
| POST | `/lab/config/reset` | — | `200` `LabConfig` | `404` `NOT_FOUND` |

O `PATCH` é parcial e **tudo ou nada**: se qualquer chave for inválida, nada é salvo. `{}` é aceito e não muda nada. Os ajustes ficam salvos e sobrevivem a um reinício do backend.

#### Tipos

```ts
/** Valores ajustáveis (Apêndice A). Cada FEAT seguinte acrescenta as suas chaves. */
interface GameConfigValues {
  minPlayers: number // README 1.3
  maxPlayers: number // README 1.3
  actionPointsPerTurn: number // README 11.1
  initialPeak: number // README 7.4
  initialVigor: number // README 7.4
  baseHealth: number // README 9.1
  initialGold: number // README 9.1
  initialHandSize: number // README 9.1
  // FEAT-06
  minDeckSize: number // README 4.4
  lockOneEssential: number // README 8.2 (classe com 1 essencial)
  lockTwoEssentials: number // README 8.2 (classe com 2 essenciais, de cada)
  mapMaxAttempts: number // README 3.5
  defaultAttack: number // README 8.7, linha Padrão
  defaultDefense: number
  defaultAccuracy: number
  defaultEvasion: number
  defaultCelerity: number
  defaultPiercing: number
  defaultReflection: number
  // FEAT-09
  maxCopiesPerCard: number // README 4.3
  tcgFolderCapacity: number // README 6.3
  recoverHealthPercent: number // README 12.5
  recoverVigorPercent: number // README 7.3
  recoverHandSize: number // README 12.2, opção (a)
  // FEAT-10
  inventoryCapacity: number // README 6.2
  purseCapacity: number // README 5.3
  // FEAT-32
  vaultCapacity: number // README 6.4
  vaultDeckSlots: number // README 6.4 (a build em uso ocupa um)
  vaultGoldCapacity: number // README 6.4
  // FEAT-12 (implementado BE)
  escapeVigorPercent: number
  reserveDeck: ReserveDeckEntry[]
}

type ReserveDeckEntry =
  | { type: 'gold'; amount: number; weight: number }
  | { type: 'card'; cardId: string; weight: number }

type GameConfigKey = keyof GameConfigValues

/** GET /lab/config, PATCH /lab/config e POST /lab/config/reset. */
interface LabConfig {
  /** Valores em vigor. */
  values: GameConfigValues
  /** Padrões do Apêndice A. */
  defaults: GameConfigValues
  /** Inteiros, inclusivos. */
  limits: Record<Exclude<GameConfigKey, 'reserveDeck'>, { min: number; max: number }> & {
    reserveDeck: { minEntries: number; minWeight: number }
  }
}

/** PATCH /lab/config — só as chaves a alterar. */
type LabConfigPatch = Partial<GameConfigValues>

/** `details` do erro LAB_CONFIG_INVALID. */
interface LabConfigInvalidDetails {
  fields: {
    /** `null` só com `invalidBody`; com `unknownKey`, o nome recebido. */
    field: string | null
    reason: 'invalidBody' | 'unknownKey' | 'notInteger' | 'outOfRange' | 'minAboveMax'
  }[]
}
```

`invalidBody`: o corpo não é um objeto JSON ou está malformado. `minAboveMax`: `minPlayers > maxPlayers` depois de aplicar o pedido; lista as duas chaves. O frontend monta o texto para o jogador a partir de `reason` e de `limits`.

Padrões e limites:

| Chave | Padrão | Mínimo–máximo |
|---|---|---|
| `minPlayers` | 1 | 1–6 (`minPlayers ≤ maxPlayers`) |
| `maxPlayers` | 6 | 1–6 |
| `actionPointsPerTurn` | 3 | 1–10 |
| `initialPeak` | 10 | 1–1000 |
| `initialVigor` | 10 | 0–1000 |
| `baseHealth` | 20 | 1–1000 |
| `initialGold` | 10 | 0–100000 |
| `initialHandSize` | 7 | 0–60 |
| `minDeckSize` (FEAT-06) | 60 | 1–200 |
| `lockOneEssential` (FEAT-06) | 18 | 0–200 |
| `lockTwoEssentials` (FEAT-06) | 10 | 0–200 |
| `mapMaxAttempts` (FEAT-06) | 1000 | 1–100000 |
| `defaultAttack` / `defaultDefense` (FEAT-06) | 5 / 3 | 0–1000 cada |
| `defaultAccuracy` / `defaultEvasion` (FEAT-06) | 50 / 20 | 0–1000 cada |
| `defaultCelerity` / `defaultPiercing` / `defaultReflection` (FEAT-06) | 10 / 0 / 0 | 0–1000 cada |
| `maxCopiesPerCard` (FEAT-09) | 4 | 1–200 |
| `tcgFolderCapacity` (FEAT-09) | 30 | 0–1000 |
| `recoverHealthPercent` / `recoverVigorPercent` (FEAT-09) | 15 / 5 | 0–100 cada |
| `recoverHandSize` (FEAT-09) | 7 | 0–200 |
| `inventoryCapacity` (FEAT-10) | 10 | 0–100 |
| `purseCapacity` (FEAT-10) | 300 | 0–1000000 |
| `vaultCapacity` / `vaultDeckSlots` / `vaultGoldCapacity` (FEAT-32) | 30 / 10 / 2000 | 0–1000 / 1–100 / 0–10000000 |
| `escapeVigorPercent` (FEAT-12) | 20 | 0–100 |

A FEAT-12 acrescenta os limites de `reserveDeck` conforme o cenário de configuração na sua seção.

#### Cenários de validação

Todos partem do laboratório ligado e, salvo indicação, de nenhum ajuste salvo.

- Quando `GET /lab/config`, então `200` com `values` e `defaults` iguais à coluna Padrão e `limits` iguais à coluna Mínimo–máximo.
- Quando `PATCH /lab/config` com `{ "actionPointsPerTurn": 4 }`, então `200` com `values.actionPointsPerTurn = 4` e as demais chaves no padrão; um `GET /lab/config` seguinte devolve o mesmo `values`.
- Quando `PATCH /lab/config` com `{ "actionPointsPerTurn": 0, "foo": 1 }`, então `400` com `{ "error": { "code": "LAB_CONFIG_INVALID", "message": "Configuração do laboratório inválida.", "details": { "fields": [{ "field": "actionPointsPerTurn", "reason": "outOfRange" }, { "field": "foo", "reason": "unknownKey" }] } } }`; um `GET` seguinte mostra os padrões.
- Quando `PATCH /lab/config` com `{ "minPlayers": 5, "maxPlayers": 3 }`, então `400` `LAB_CONFIG_INVALID` com `details.fields = [{ "field": "minPlayers", "reason": "minAboveMax" }, { "field": "maxPlayers", "reason": "minAboveMax" }]`.
- Quando `PATCH /lab/config` com `{ "initialGold": 2.5 }`, então `400` `LAB_CONFIG_INVALID` com `details.fields = [{ "field": "initialGold", "reason": "notInteger" }]`.
- Dado o ajuste `{ "actionPointsPerTurn": 4 }` salvo, quando `POST /lab/config/reset`, então `200` com `values` igual a `defaults`.
- Dado o laboratório desligado, quando `GET /lab/config`, então `404` com `{ "error": { "code": "NOT_FOUND", "message": "Recurso não encontrado." } }`.

### FEAT-04 — Catálogo de cartas e coleções — `validado`

Regras: README 3.3, 3.4, 4.3, 5.1, 5.2, 8.6, 14.1, 16.2, 18.1 a 18.3, 24.3 (raridade) e 27. Só leitura: o catálogo é o conteúdo publicado (cartas como dados) e não muda durante a partida.

**Fora desta FEAT** (entram nas FEATs que os usam): Carta de Dimensão, missões, montarias, conteúdo de boosters, ofertas de serviço das zonas (estoque do mercado, montarias do estábulo, encantamentos do ferreiro), limite de cópias e trava do deck, e o estado da carta na partida (quebrado, "Reparado ×N", refino atual).

**Textos de regra:** efeitos, habilidades, requisitos de evento, coisa boa e coisa ruim chegam nesta FEAT como `RuleText` (texto em pt-BR, só para exibir). A estrutura deles vem na FEAT-11 e troca só o tipo desses campos.

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| GET | `/catalog/collections` | — | `200` `CollectionSummary[]` | — |
| GET | `/catalog/collections/:collectionId/cards` | query opcional `type` = um `CardType` | `200` `Card[]` | `400` `CATALOG_QUERY_INVALID`, `404` `COLLECTION_NOT_FOUND` |
| GET | `/catalog/cards/:cardId` | — | `200` `Card` | `404` `CARD_NOT_FOUND` |

Listas ordenadas por `id`. O `id` de uma carta tem a forma `<collectionId>.<slug>` e nunca muda depois de publicado (saves vão referenciá-lo).

#### Tipos

```ts
type CardType = 'zone' | 'attribute' | 'equipment' | 'item' | 'randomEvent' | 'combatEvent' | 'dimension' // dimension: FEAT-06

type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' // README 24.3

/** README 3.3 */
type ZoneType =
  | 'mountainous' | 'forest' | 'coastal' | 'lacustrine' | 'swamp' | 'grassland'
  | 'desert' | 'volcanic' | 'fluvial' | 'underground' | 'urban' | 'rural'
  | 'inhabited' | 'fortified' | 'religious' | 'industrial'

/** README 5.1 */
type EquipmentSlot =
  | 'head' | 'torso' | 'legs' | 'feet' | 'cape' | 'weapon' | 'shield' | 'accessory'

/** README 5.2 */
type ItemCategory =
  | 'consumable' | 'material' | 'relic' | 'tool' | 'treasure' | 'document' | 'booster' | 'special'

/** README 16.2 */
type Element =
  | 'earth' | 'water' | 'fire' | 'air' | 'frost' | 'electric' | 'organic' | 'toxic' | 'arcane'
  | 'dark' | 'celestial' | 'draconic' | 'cosmic' | 'sonic' | 'psychic' | 'blood' | 'spiritual'

/** README 18.2 */
type EnemyType =
  | 'beast' | 'humanoid' | 'undead' | 'spirit' | 'demon' | 'celestial'
  | 'elemental' | 'construct' | 'draconic' | 'aberration' | 'plant'

/** README 18.3 (o chefe final fica na Carta de Dimensão, fora desta FEAT) */
type EnemyCategory = 'common' | 'elite' | 'boss'

/** README 18.1 / 19.6 */
type EnemyBehavior = 'aggressive' | 'defensive' | 'support' | 'hunter'

/** README 8.6 */
type PlayerClass =
  | 'warrior' | 'mage' | 'rogue' | 'cleric' | 'ranger' | 'druid'
  | 'monk' | 'bard' | 'alchemist' | 'artificer' | 'warlock' | 'sorcerer'

// Attribute, Modifier e ZoneAction: glossário §2.3 e §2.5.

/** Texto de regra para exibir (pt-BR). Estruturado na FEAT-11. */
interface RuleText {
  text: string
}

interface Ability {
  name: string
  text: string
}

interface CollectionSummary {
  id: string
  name: string
  /** Total de cartas da coleção por tipo (0 quando não há). */
  cardCounts: Record<CardType, number>
}

type Card = ZoneCard | AttributeCard | EquipmentCard | ItemCard | RandomEventCard | CombatEventCard | DimensionCard

/** README 3.4 */
interface ZoneCard {
  type: 'zone'
  id: string
  collectionId: string
  /** Nome próprio, único na coleção. */
  title: string
  zoneType: ZoneType
  /** Local (texto livre, pt-BR), ex.: "Bosque". */
  location: string
  /** 1 a 4; zona `urban` sempre 4. */
  connectionArrows: number
  /** FEAT-06. Só com 2 setas: `straight` = lados opostos, `corner` = lados vizinhos. `null` com 1, 3 ou 4 setas (só há uma forma; a carta gira). */
  arrowLayout: 'straight' | 'corner' | null
  /** Aditivo FEAT-06 / FEAT-31 (`proposto (FE)`). Os lados da carta onde ficam as setas, na orientação do desenho (o gerador do mapa gira a carta, README 3.5). Sem repetição, na ordem `north`, `east`, `south`, `west`; tamanho = `connectionArrows`; `urban` sempre os quatro. Com 2 lados, `arrowLayout` é derivado: opostos = `straight`, vizinhos = `corner`. */
  arrowSides: Direction[]
  /** Sempre tem `startEvent`; `urban` sempre tem `useVault` e `saveRespawnPoint`, e só `urban` tem `saveRespawnPoint`. */
  zoneActions: ZoneAction[]
  effects: (RuleText & { polarity: 'positive' | 'negative' })[]
}

/** README 4.3 */
interface AttributeCard {
  type: 'attribute'
  id: string
  collectionId: string
  name: string
  flavorText: string | null
  rarity: Rarity
  /** `basic`/`enhanced`: 1 atributo. `synergy`: 2 a 4 atributos diferentes. Cada um vale 1. */
  attributeKind: 'basic' | 'synergy' | 'enhanced'
  attributes: Attribute[]
  /** Vazio em `basic` e `synergy`; pelo menos 1 em `enhanced`. */
  effects: RuleText[]
}

/** README 5.1 */
interface EquipmentCard {
  type: 'equipment'
  id: string
  collectionId: string
  name: string
  flavorText: string | null
  rarity: Rarity
  slot: EquipmentSlot
  tags: string[]
  /** O primeiro é o modificador principal (usado pelo refino). */
  modifiers: { modifier: Modifier; value: number }[]
  peakRequirement: number | null
  /** Vazio = sem restrição. */
  classRestriction: PlayerClass[]
  /** Sempre `false` fora de `weapon`. */
  blocksShield: boolean
  abilities: Ability[]
  effects: RuleText[]
  /** `null` = não refinável. `maxLevel` de 1 a 10. */
  refinement: { maxLevel: number; materials: RuleText } | null
  /** `null` = não encantável. */
  enchantment: RuleText | null
  /** ×0,8 a ×1,5. */
  priceMultiplier: number
}

/** README 5.2 */
interface ItemCard {
  type: 'item'
  id: string
  collectionId: string
  name: string
  flavorText: string | null
  rarity: Rarity
  itemCategory: ItemCategory
  tags: string[]
  effects: RuleText[]
}

/** README 14.1 */
interface RandomEventCard {
  type: 'randomEvent'
  id: string
  collectionId: string
  title: string
  flavorText: string | null
  /** Pelo menos 1. */
  requirements: RuleText[]
  goodOutcome: RuleText
  badOutcome: RuleText
  noEscape: boolean
}

/** README 14.1, 18.1 — o requisito é vencer o combate. */
interface CombatEventCard {
  type: 'combatEvent'
  id: string
  collectionId: string
  title: string
  flavorText: string | null
  /** Pelo menos 1. */
  enemies: Enemy[]
  goodOutcome: RuleText
  badOutcome: RuleText
  noEscape: boolean
}

/** README 18.1 — impresso dentro da carta, não é carta à parte. Um bloco é um inimigo; a entrada ainda aceita `count` (aditivo "Um inimigo por bloco"). */
interface Enemy {
  name: string
  flavorText: string | null
  /** 1 ou mais, sem repetição. */
  enemyTypes: EnemyType[]
  /** Texto livre, ex.: "Goblin". */
  creature: string
  enemyCategory: EnemyCategory
  element: Element | null
  /** ≥ 1. */
  health: number
  /** Valores finais (o Pico não se aplica), inteiros ≥ 0. */
  modifiers: Record<Modifier, number>
  /** `null` = sem Vigor. */
  vigor: number | null
  abilities: Ability[]
  behavior: EnemyBehavior
}

/** FEAT-06 — README 3.2. No máximo 1 por coleção; as zonas da dimensão são as zonas da coleção (README 27). Conclusão, itens de conclusão, chefe final e prêmio entram na FEAT-19. */
interface DimensionCard {
  type: 'dimension'
  id: string
  collectionId: string
  name: string
  flavorText: string | null
  /** Ordem de lançamento (≥ 1, única). Todo grupo novo começa pela menor (README 28.1). */
  releaseOrder: number
  /** Título da zona `urban` de chegada (cidade inicial); `null` = sorteada entre as `urban` sem efeito `negative`. */
  arrivalZoneTitle: string | null
  effects: RuleText[]
}

/** `details` do erro CATALOG_QUERY_INVALID. */
interface CatalogQueryInvalidDetails {
  field: 'type'
  reason: 'unknownCardType'
}
```

#### Cenários de validação

Rodam contra o **conteúdo de teste** do backend (coleção `fixture`, nome "Coleção de Teste", `test/fixtures/content/`, uma carta de cada tipo, ids abaixo). A cópia exata de cada carta vai junto no aviso da `implementado (BE)` para as fixtures do MSW.

- Quando `GET /catalog/collections`, então `200` com `[{ "id": "fixture", "name": "Coleção de Teste", "cardCounts": { "zone": 4, "attribute": 3, "equipment": 1, "item": 1, "randomEvent": 1, "combatEvent": 1, "dimension": 1 } }]` (contagens da FEAT-06).
- Quando `GET /catalog/collections/fixture/cards`, então `200` com 12 cartas, nesta ordem de `id` (lista da FEAT-06): `fixture.blade-of-dusk` (equipment), `fixture.dexterity-basic` (attribute), `fixture.endurance-basic` (attribute), `fixture.gray-harbor` (zone), `fixture.healing-potion` (item), `fixture.howling-wolves` (combatEvent), `fixture.old-mine` (zone), `fixture.stone-bend` (zone), `fixture.strength-basic` (attribute), `fixture.test-dimension` (dimension), `fixture.whispering-grove` (zone), `fixture.wounded-traveler` (randomEvent).
- Quando `GET /catalog/collections/fixture/cards?type=attribute`, então `200` com `[{ "type": "attribute", "id": "fixture.strength-basic", "collectionId": "fixture", "name": "Força", "flavorText": null, "rarity": "common", "attributeKind": "basic", "attributes": ["strength"], "effects": [] }]`.
- Quando `GET /catalog/collections/fixture/cards?type=monster`, então `400` com `{ "error": { "code": "CATALOG_QUERY_INVALID", "message": "Filtro do catálogo inválido.", "details": { "field": "type", "reason": "unknownCardType" } } }`.
- Quando `GET /catalog/collections/nope/cards`, então `404` com `{ "error": { "code": "COLLECTION_NOT_FOUND", "message": "Coleção não encontrada." } }`.
- Quando `GET /catalog/cards/fixture.strength-basic`, então `200` com a mesma carta do 3º cenário.
- Quando `GET /catalog/cards/fixture.nope`, então `404` com `{ "error": { "code": "CARD_NOT_FOUND", "message": "Carta não encontrada." } }`.

### FEAT-05 — Campanha solo (grupo de 1 e saves) — `validado`

Regras: README 28.1 (partida e save, salvamento automático, grupos e saves, host, abandonar, encerrar sessão) e 1.3. O jogador sozinho é um **grupo de 1**; o grupo **é** o save. Até a autenticação (FEAT-25), a lista de saves é a de todo o servidor (não há dono). Classe, deck, mapa e dimensão chegam ao `Party` na FEAT-06; ajudantes de IA, na FEAT-20. O salvamento automático no fim de cada vez fica observável na FEAT-08; aqui, todo pedido que muda o grupo e é aceito já devolve o estado gravado.

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| POST | `/parties` | `CreatePartyRequest` | `201` `Party` | `400` `PARTY_INVALID` |
| GET | `/parties` | — (query no aditivo de saves paginados) | `200` `PartySummary[]` (`PartyPage` desde o aditivo de saves paginados, v1.117) | — (`400` `PARTY_QUERY_INVALID` no aditivo) |
| GET | `/parties/:partyId` | — | `200` `Party` | `404` `PARTY_NOT_FOUND` |
| POST | `/parties/:partyId/session` | — | `200` `Party` | `404` `PARTY_NOT_FOUND` |
| POST | `/parties/:partyId/session/end` | — | `200` `Party` | `404` `PARTY_NOT_FOUND`, `409` `PARTY_SESSION_NOT_ACTIVE` |
| DELETE | `/parties/:partyId` | — | `204` (sem corpo) | `404` `PARTY_NOT_FOUND` |

- **Continuar** (`POST …/session`) num grupo que já está `inSession` responde `200` com o grupo sem mudança (ex.: a aba foi fechada sem encerrar a sessão).
- **Encerrar sessão** grava o save e o deixa `idle` ("pausado para todos", README 28.1).
- **Abandonar** (`DELETE`) apaga o save inteiro; depois disso, o grupo responde `404`. No solo, o único membro é o host.
- `GET /parties` ordena do `savedAt` mais recente para o mais antigo (empate: `id` crescente).

#### Tipos

```ts
type PartyStatus = 'idle' | 'inSession'

/** POST /parties. Espaços nas pontas são removidos antes de validar e gravar. */
interface CreatePartyRequest {
  /** Nome do grupo (save), 1–40 caracteres. */
  name: string
  /** Nome do personagem do jogador, 1–24 caracteres. */
  characterName: string
  /** FEAT-06. Classe primária inicial; precisa existir em `GET /catalog/classes`. */
  playerClass: PlayerClass
}

interface PartyMember {
  id: string
  characterName: string
  /** Na FEAT-20 entra `'aiHelper'`. */
  kind: 'human'
  isHost: boolean
  /** FEAT-06. */
  player: PlayerState
}

/** GET /parties/:partyId e respostas das intenções. Cresce a partir da FEAT-06. */
interface Party {
  id: string
  name: string
  status: PartyStatus
  members: PartyMember[]
  /** FEAT-06. */
  dimension: PartyDimension
  /** FEAT-06. Ids de membro, do 1º ao último (D20, README 11.2). */
  turnOrder: string[]
  /** ISO 8601 UTC. */
  createdAt: string
  /** Última gravação do save, ISO 8601 UTC. */
  savedAt: string
}

/** Item de GET /parties (tela de saves). */
interface PartySummary {
  id: string
  name: string
  status: PartyStatus
  /** Na ordem dos membros. */
  characterNames: string[]
  createdAt: string
  savedAt: string
}

/** `details` do erro PARTY_INVALID. */
interface PartyInvalidDetails {
  fields: {
    /** `null` só com `invalidBody`. */
    field: 'name' | 'characterName' | 'playerClass' | 'members' | null // playerClass: FEAT-06
    reason: 'invalidBody' | 'required' | 'notString' | 'blank' | 'tooLong' | 'unknownClass' | 'belowMinPlayers' // unknownClass: FEAT-06
  }[]
}
```

`invalidBody`: o corpo não é um objeto JSON ou está malformado. `blank`: só espaços. `tooLong`: acima do limite do campo. `unknownClass` (FEAT-06): texto que não é uma classe do catálogo. `belowMinPlayers`: o laboratório exige mais jogadores (`minPlayers`) do que o grupo de 1 tem. Ordem de `fields`: `name`, `characterName`, `playerClass`, `members`.

Mensagens: `PARTY_INVALID` "Dados do grupo inválidos."; `PARTY_NOT_FOUND` "Grupo não encontrado."; `PARTY_SESSION_NOT_ACTIVE` "Não há sessão em andamento neste grupo.".

#### Cenários de validação

Partem de nenhum save e do laboratório nos padrões. Os `id` e as datas são gerados pelo backend: compare a forma (string não vazia, ISO 8601 UTC), não o valor.

- Quando `POST /parties` com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }`, então `201` com `name: "Os Teimosos"`, `status: "idle"`, `members` com um único `{ "characterName": "Lia", "kind": "human", "isHost": true }` (e um `id`), e `createdAt` igual a `savedAt`.
- Quando `POST /parties` com `{ "name": "   ", "characterName": "Um nome com mais de vinte e quatro letras", "playerClass": "warrior" }`, então `400` com `{ "error": { "code": "PARTY_INVALID", "message": "Dados do grupo inválidos.", "details": { "fields": [{ "field": "name", "reason": "blank" }, { "field": "characterName", "reason": "tooLong" }] } } }`; um `GET /parties` seguinte devolve `[]`.
- Dado `minPlayers = 2` no laboratório, quando `POST /parties` com `{ "name": "Solo", "characterName": "Lia", "playerClass": "warrior" }`, então `400` `PARTY_INVALID` com `details.fields = [{ "field": "members", "reason": "belowMinPlayers" }]`.
- Dado o grupo "Os Teimosos" criado, quando `GET /parties`, então `200` com um item `{ "name": "Os Teimosos", "status": "idle", "characterNames": ["Lia"], … }`; e `GET /parties/<id>` devolve o mesmo `Party` da criação.
- Dado o grupo `idle`, quando `POST /parties/<id>/session`, então `200` com `status: "inSession"`; repetir o pedido devolve `200` com o mesmo grupo.
- Dado o grupo `inSession`, quando `POST /parties/<id>/session/end`, então `200` com `status: "idle"` e `savedAt` ≥ o anterior; repetir o pedido devolve `409` com `{ "error": { "code": "PARTY_SESSION_NOT_ACTIVE", "message": "Não há sessão em andamento neste grupo." } }`.
- Dado o grupo criado, quando `DELETE /parties/<id>`, então `204`; `GET /parties/<id>` seguinte devolve `404` com `{ "error": { "code": "PARTY_NOT_FOUND", "message": "Grupo não encontrado." } }` e `GET /parties` devolve `[]`.

### FEAT-31 — Editor de conteúdo (coleções e cartas) — `validado`

Regras: README 27, II.6, 3.5 (validação da dimensão; Apêndice B I5 e K7) e Apêndice B **T1** (id imutável depois de publicado; nada usado em saves é excluído). Os formatos das cartas são os da FEAT-04 (`Card` e afins); esta seção só acrescenta o que o editor precisa.

**Acesso:** como na FEAT-03, as rotas `/lab/content/*` só existem com o laboratório ligado; desligado, `404` `NOT_FOUND`. Admin entra na FEAT-25.

**Gravação:** o backend grava o conteúdo em **arquivos JSON** no diretório de conteúdo (`CONTENT_DIR`), versionáveis no git. O formato dos arquivos é do backend; o que trafega é o desta seção.

**Rascunho e publicação:** cada carta tem `status` `draft` ou `published`. **Mudança no catálogo da FEAT-04 (sem mudança de formato):** `GET /catalog/*` passa a devolver só cartas `published`, e `cardCounts` conta só as publicadas. As cartas que já existem nos arquivos (inclusive as 6 da coleção `fixture`) são `published`. Uma coleção aparece no catálogo mesmo sem cartas publicadas (contagens zeradas).

**Validação:** toda conferência de conteúdo (formato, limites, combinações entre campos do README 3.4, 4.3, 5.1, 5.2, 14.1, 18.1) é do backend, ao salvar **e** ao publicar: um rascunho também precisa estar completo e no formato do `Card` (assim o catálogo nunca recebe carta fora do formato). O texto de cada erro vem pronto em pt-BR (spec D-49).

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| GET | `/lab/content/collections` | — | `200` `EditorCollectionSummary[]` | — |
| POST | `/lab/content/collections` | `CollectionInput` | `201` `EditorCollection` | `400` `CONTENT_INVALID`, `409` `CONTENT_ID_TAKEN` |
| GET | `/lab/content/collections/:collectionId` | — | `200` `EditorCollection` | `404` `COLLECTION_NOT_FOUND` |
| PATCH | `/lab/content/collections/:collectionId` | `CollectionPatch` | `200` `EditorCollection` | `400` `CONTENT_INVALID`, `404` `COLLECTION_NOT_FOUND` |
| DELETE | `/lab/content/collections/:collectionId` | — | `204` | `404` `COLLECTION_NOT_FOUND`, `409` `CONTENT_IN_USE` |
| POST | `/lab/content/collections/:collectionId/validate-dimension` | — | `200` `DimensionValidation` | `404` `COLLECTION_NOT_FOUND` |
| GET | `/lab/content/collections/:collectionId/export` | — | `200` `CollectionExport` | `404` `COLLECTION_NOT_FOUND` |
| POST | `/lab/content/import` | query opcional `replace` = `true`/`false` (padrão `false`); corpo `CollectionExport` | `201` `ImportResult` | `400` `CONTENT_INVALID`, `409` `CONTENT_ID_TAKEN`, `409` `CONTENT_IN_USE` |
| GET | `/lab/content/collections/:collectionId/cards` | query opcionais `type` (`CardType`), `status` (`ContentStatus`), `q` (texto; busca no nome/título, sem diferenciar maiúsculas e acentos) | `200` `EditorCardSummary[]` | `400` `CONTENT_INVALID`, `404` `COLLECTION_NOT_FOUND` |
| POST | `/lab/content/collections/:collectionId/cards` | `CardInput` | `201` `EditorCard` (`draft`) | `400` `CONTENT_INVALID`, `404` `COLLECTION_NOT_FOUND`, `409` `CONTENT_ID_TAKEN` |
| GET | `/lab/content/cards/:cardId` | — | `200` `EditorCard` | `404` `CARD_NOT_FOUND` |
| PUT | `/lab/content/cards/:cardId` | `CardInput` (substitui a carta inteira) | `200` `EditorCard` | `400` `CONTENT_INVALID`, `404` `CARD_NOT_FOUND`, `409` `CONTENT_ID_TAKEN`, `409` `CONTENT_LOCKED` |
| POST | `/lab/content/cards/:cardId/publish` | — | `200` `EditorCard` (`published`) | `400` `CONTENT_INVALID`, `404` `CARD_NOT_FOUND` |
| POST | `/lab/content/cards/:cardId/duplicate` | — | `201` `EditorCard` (`draft`, id novo) | `404` `CARD_NOT_FOUND` |
| DELETE | `/lab/content/cards/:cardId` | — | `204` | `404` `CARD_NOT_FOUND`, `409` `CONTENT_IN_USE` |

Listas ordenadas por `id`. `PUT` num rascunho com outro `slug` **renomeia** a carta (o `id` devolvido é o novo; o antigo deixa de existir); numa carta `published`, outro `slug` → `409` `CONTENT_LOCKED`. Publicar uma carta já publicada devolve `200` sem mudança. `duplicate` escolhe o slug `<slug>-copia` (ou `-copia-2`, `-copia-3`… se ocupado). Editar uma carta `published` grava direto e ela continua `published`.

#### Tipos

```ts
type ContentStatus = 'draft' | 'published'

interface CollectionInput {
  /** Slug: letras minúsculas, números e hífens. Imutável (Apêndice B, T1). */
  id: string
  name: string
  description: string
}

/** Só o que muda; o `id` nunca muda. */
interface CollectionPatch {
  name?: string
  description?: string
}

interface EditorCollectionSummary {
  id: string
  name: string
  description: string
  publishedCount: number
  draftCount: number
}

interface EditorCollection extends EditorCollectionSummary {
  /** Todas as cartas (rascunhos e publicadas), por tipo e por raridade; 0 quando não há. Zona e eventos não têm raridade e não entram em `rarityCounts`. */
  cardCounts: Record<CardType, number>
  rarityCounts: Record<Rarity, number>
  /** Etiquetas (`tags`) já usadas em equipamentos e itens da coleção, sem repetição, em ordem alfabética (sugestão do formulário). */
  tags: string[]
}

/** O `Card` da FEAT-04 sem `id` e `collectionId` (o backend monta `<collectionId>.<slug>`), mais o `slug`. */
type CardInput = DistributiveOmit<Card, 'id' | 'collectionId'> & { slug: string }
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

interface EditorCard {
  status: ContentStatus
  card: Card
}

interface EditorCardSummary {
  id: string
  type: CardType
  /** `name`, ou `title` em zona e eventos. */
  name: string
  status: ContentStatus
}

/** Só cartas `published` entram (README 3.5). */
interface DimensionValidation {
  valid: boolean
  /** Textos pt-BR prontos; vazio quando `valid`. */
  problems: string[]
}

interface CollectionExport {
  formatVersion: 1
  collection: CollectionInput
  cards: EditorCard[]
  /** `EditorClass` vem da FEAT-06; até ela, sempre `[]`. Um arquivo sem `classes` é lido como `[]`. */
  classes: EditorClass[]
}

interface ImportResult {
  collectionId: string
  cardCount: number
  /** FEAT-06; até ela, sempre 0. */
  classCount: number
}

/** `details` de CONTENT_INVALID e CONTENT_ID_TAKEN. */
interface ContentInvalidDetails {
  fields: {
    /** Caminho do campo no corpo enviado, com pontos e índices: "name", "modifiers.1.value", "enemies.0.health", "cards.3.card.name"; "" = o corpo inteiro (JSON malformado ou não objeto); nos filtros da lista, o nome do parâmetro ("type", "status"). */
    path: string
    /** Texto pt-BR pronto para mostrar ao lado do campo (spec D-49). */
    message: string
  }[]
}
```

Mensagens (`message` do §1.4): `CONTENT_INVALID` "Conteúdo inválido."; `CONTENT_ID_TAKEN` "Este identificador já está em uso."; `CONTENT_IN_USE` "Este conteúdo é usado por algum save e não pode ser apagado."; `CONTENT_LOCKED` "O identificador de uma carta publicada não pode mudar.". Os textos de `fields[].message` são do backend; os dos cenários abaixo são os esperados. Outros textos fixos: JSON malformado → path `""`, "Envie um objeto JSON."; filtro `status` desconhecido → "Situação desconhecida."; parâmetro repetido na lista → "Informe a busca uma vez só."; `replace` diferente de `true`/`false` → "Use true ou false.".

**`CONTENT_IN_USE`:** até a FEAT-06 nenhum save referencia cartas, então o erro existe no formato mas não tem cenário; o cenário entra na FEAT-06.

#### Cenários de validação

Partem do laboratório ligado e de um `CONTENT_DIR` com só a coleção `fixture` da FEAT-04 (6 cartas `published`, `description` `""`).

- Quando `GET /lab/content/collections`, então `200` com `[{ "id": "fixture", "name": "Coleção de Teste", "description": "", "publishedCount": 6, "draftCount": 0 }]`.
- Quando `GET /lab/content/collections/fixture`, então `200` com o resumo acima mais `cardCounts` 1 em cada tipo, `rarityCounts` só com as raridades das 3 cartas de atributo, equipamento e item (as demais 0) e `tags` com as etiquetas de `fixture.blade-of-dusk` e `fixture.healing-potion`, sem repetição e em ordem alfabética.
- Quando `POST /lab/content/collections` com `{ "id": "bosque", "name": "Bosque Sombrio", "description": "Coleção de teste do editor." }`, então `201` com `{ "id": "bosque", "name": "Bosque Sombrio", "description": "Coleção de teste do editor.", "publishedCount": 0, "draftCount": 0, "cardCounts": { todos 0 }, "rarityCounts": { todos 0 }, "tags": [] }`; repetir o pedido → `409` com `{ "error": { "code": "CONTENT_ID_TAKEN", "message": "Este identificador já está em uso.", "details": { "fields": [{ "path": "id", "message": "Já existe uma coleção com este identificador." }] } } }`.
- Quando `POST /lab/content/collections` com `{ "id": "Bosque X", "name": " ", "description": "" }`, então `400` com `{ "error": { "code": "CONTENT_INVALID", "message": "Conteúdo inválido.", "details": { "fields": [{ "path": "id", "message": "Use só letras minúsculas, números e hífens." }, { "path": "name", "message": "Informe o nome." }] } } }`.
- Dado `bosque`, quando `PATCH /lab/content/collections/bosque` com `{ "name": "Bosque Antigo" }`, então `200` com `name: "Bosque Antigo"` e o mesmo `id`.
- Dado `bosque`, quando `POST /lab/content/collections/bosque/cards` com `{ "slug": "forca", "type": "attribute", "name": "Força", "flavorText": null, "rarity": "common", "attributeKind": "basic", "attributes": ["strength"], "effects": [] }`, então `201` com `{ "status": "draft", "card": { "type": "attribute", "id": "bosque.forca", "collectionId": "bosque", "name": "Força", "flavorText": null, "rarity": "common", "attributeKind": "basic", "attributes": ["strength"], "effects": [] } }`; `GET /catalog/collections/bosque/cards` devolve `[]` (rascunho fora do catálogo).
- Dado `bosque`, quando `POST /lab/content/collections/bosque/cards` com o corpo anterior trocando `slug` por `"forca-sorte"` e `attributes` por `["strength", "luck"]`, então `400` `CONTENT_INVALID` com `details.fields = [{ "path": "attributes", "message": "Carta básica tem exatamente 1 atributo." }]`.
- Dado `bosque.forca` em rascunho, quando `PUT /lab/content/cards/bosque.forca` com o mesmo corpo e `"slug": "forca-bruta"`, então `200` com `card.id = "bosque.forca-bruta"`; `GET /lab/content/cards/bosque.forca` seguinte → `404` `CARD_NOT_FOUND`.
- Dado `bosque.forca-bruta` em rascunho, quando `POST /lab/content/cards/bosque.forca-bruta/publish`, então `200` com `status: "published"`; `GET /catalog/cards/bosque.forca-bruta` → `200` com a carta; `PUT` com `"slug": "outra"` → `409` com `{ "error": { "code": "CONTENT_LOCKED", "message": "O identificador de uma carta publicada não pode mudar." } }`; `PUT` com o mesmo slug e `"name": "Força Bruta"` → `200`, continua `published`.
- Dado `bosque.forca-bruta`, quando `POST /lab/content/cards/bosque.forca-bruta/duplicate`, então `201` com `status: "draft"` e `card.id = "bosque.forca-bruta-copia"` (demais campos iguais).
- Dado a cópia, quando `GET /lab/content/collections/bosque/cards?status=draft`, então `200` com `[{ "id": "bosque.forca-bruta-copia", "type": "attribute", "name": "Força Bruta", "status": "draft" }]`; com `?q=bruta` → as duas cartas; com `?type=monster` → `400` `CONTENT_INVALID` com `details.fields = [{ "path": "type", "message": "Tipo de carta desconhecido." }]`.
- Dado a cópia, quando `DELETE /lab/content/cards/bosque.forca-bruta-copia`, então `204`; um `GET` seguinte → `404` `CARD_NOT_FOUND`.
- Quando `POST /lab/content/collections/fixture/validate-dimension`, então `200` com `{ "valid": false, "problems": ["A coleção precisa de pelo menos 1 zona Urbana publicada."] }` (a única zona da `fixture` não é Urbana). Textos exatos, nesta ordem: "A coleção precisa de pelo menos 1 zona Urbana publicada."; "As zonas publicadas têm N setas; são precisas pelo menos M (2 × (zonas − 1))." (N e M calculados).
- Dado `bosque` com `bosque.forca-bruta` publicada, quando `GET /lab/content/collections/bosque/export`, então `200` com `{ "formatVersion": 1, "collection": { "id": "bosque", "name": "Bosque Antigo", "description": "Coleção de teste do editor." }, "cards": [{ "status": "published", "card": { … } }] }`.
- Dado esse export guardado, quando `POST /lab/content/import` com ele, então `409` `CONTENT_ID_TAKEN` com `details.fields = [{ "path": "collection.id", "message": "Já existe uma coleção com este identificador." }]`; com `?replace=true` → `201` com `{ "collectionId": "bosque", "cardCount": 1 }`; depois de `DELETE /lab/content/collections/bosque` (`204`), o import sem `replace` → `201` com o mesmo resultado.
- Quando `POST /lab/content/import` com `{}`, então `400` `CONTENT_INVALID` com `details.fields` contendo `{ "path": "formatVersion", "message": "Versão do arquivo não suportada." }`; nada é gravado.
- Quando `GET /lab/content/collections/nope`, então `404` com `{ "error": { "code": "COLLECTION_NOT_FOUND", "message": "Coleção não encontrada." } }`.
- Dado o laboratório desligado, quando `GET /lab/content/collections`, então `404` `NOT_FOUND`.

### FEAT-06 — Preparação da partida — `validado`

Regras: README 10.1, 3.2 (zona de chegada), 3.5 (montagem do mapa e validação da composição), 4.4 (deck pré-pronto), 7.4 (vida máxima), 8.2 (trava), 8.6/8.7 (classes e modificadores base), 9.1 (valores iniciais), 11.2 (ordem por D20), 20.1 (spawn e respawn), 27, 28.1 (todo grupo novo começa pela primeira dimensão lançada) e Apêndice B T1.

A preparação acontece **dentro** do `POST /parties`: o grupo já nasce na primeira dimensão (a Carta de Dimensão `published` de menor `releaseOrder`), com o mapa montado, a ordem decidida e cada jogador na cidade inicial, com o deck pré-pronto da classe escolhida embaralhado e 7 cartas na mão. Não existe grupo sem preparação.

**Conteúdo novo e editor (FEAT-31):** a FEAT-06 traz a **Carta de Dimensão**, a **forma das setas** das zonas e as **classes com deck pré-pronto**. Os três entram no editor de conteúdo nesta FEAT (decisão do autor): a Carta de Dimensão e o `arrowLayout` pelo próprio `CardInput` (que é o `Card`), e as classes por rotas novas em `/lab/content`. Como as cartas, uma classe é `draft` ou `published`, e só as publicadas aparecem em `GET /catalog/classes` e podem ser escolhidas. O `playerClass` de uma classe publicada nunca muda (T1).

**Validação da dimensão:** a composição (README 3.5, gerador item 2) é conferida ao **criar o grupo**, com só o conteúdo `published`, e pelo `validate-dimension` da FEAT-31, com os mesmos textos. Se ela falhar, ou se o gerador passar de `mapMaxAttempts` tentativas, ou se não houver Carta de Dimensão publicada, o `POST /parties` responde `409` `DIMENSION_INVALID` com os problemas (erro de conteúdo, para o designer).

**Mudanças em outras seções** (o frontend precisa ajustar e revalidar as telas afetadas):
- **FEAT-03 (`validado`):** `GameConfigValues` ganha 11 chaves (tabela de padrões e limites).
- **FEAT-04 (`validado`):** `ZoneCard.arrowLayout`; `CardType` e `Card` ganham `dimension`/`DimensionCard` (e `cardCounts` ganha `dimension`); a coleção `fixture` cresce (cenários 1 e 2 atualizados).
- **FEAT-05 (`validado`):** `CreatePartyRequest.playerClass` (obrigatório); `Party.dimension`, `Party.turnOrder`, `PartyMember.player`; `PartyInvalidDetails` com `playerClass` e `unknownClass`. Os cenários passam a mandar `"playerClass": "warrior"`. Saves criados antes desta versão são **apagados** pela migração do backend (não têm classe).
- **FEAT-31 (`proposto (FE)`):** o editor aceita o tipo `dimension` e o `arrowLayout`; `CollectionExport.classes` e `ImportResult.classCount` (definidos na seção FEAT-31) passam a ser preenchidos; `DimensionValidation` passa a considerar a Carta de Dimensão; `CONTENT_IN_USE` ganha cenário. Com a `fixture` maior, os cenários dela mudam: `publishedCount` 12; `cardCounts` com `zone: 4`, `attribute: 3`, `dimension: 1` e os demais 1; `validate-dimension` da `fixture` → `{ "valid": true, "problems": [] }` (o exemplo inválido passa para `bosque`, abaixo).

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| GET | `/catalog/classes` | — | `200` `ClassDefinition[]` (só `published`) | — |
| POST | `/parties` | `CreatePartyRequest` (com `playerClass`) | `201` `Party` | `400` `PARTY_INVALID`, `409` `DIMENSION_INVALID` |
| GET | `/lab/content/collections/:collectionId/classes` | — | `200` `EditorClassSummary[]` | `404` `COLLECTION_NOT_FOUND` |
| POST | `/lab/content/collections/:collectionId/classes` | `ClassInput` | `201` `EditorClass` (`draft`) | `400` `CONTENT_INVALID`, `404` `COLLECTION_NOT_FOUND`, `409` `CONTENT_ID_TAKEN` |
| GET | `/lab/content/classes/:playerClass` | — | `200` `EditorClass` | `404` `CLASS_NOT_FOUND` |
| PUT | `/lab/content/classes/:playerClass` | `ClassInput` (substitui a classe inteira) | `200` `EditorClass` | `400` `CONTENT_INVALID`, `404` `CLASS_NOT_FOUND`, `409` `CONTENT_ID_TAKEN`, `409` `CONTENT_LOCKED` |
| POST | `/lab/content/classes/:playerClass/publish` | — | `200` `EditorClass` (`published`) | `400` `CONTENT_INVALID`, `404` `CLASS_NOT_FOUND` |
| DELETE | `/lab/content/classes/:playerClass` | — | `204` | `404` `CLASS_NOT_FOUND`, `409` `CONTENT_IN_USE` |

- Listas de classes ordenadas por `playerClass`. Cada `PlayerClass` existe no máximo uma vez em todo o conteúdo (rascunho ou publicada); repetir → `409` `CONTENT_ID_TAKEN`.
- `PUT` numa classe `draft` com outro `playerClass` a renomeia; numa `published`, → `409` `CONTENT_LOCKED`. Publicar uma já publicada → `200` sem mudança.
- **Ao salvar** (rascunho ou publicada): formato, 1 ou 2 essenciais diferentes, 7 modificadores inteiros ≥ 0, `starterDeck` sem `cardId` repetido, cada um uma carta `attribute` existente (rascunho ou publicada) e `copies` inteiro ≥ 1. **Ao publicar**, também: toda carta do deck `published`, total de cópias = `minDeckSize` e trava cumprida (ambos pelos padrões do laboratório), e nenhuma outra classe publicada com os mesmos essenciais (README 8.5).
- **Conteúdo usado por um save** (`CONTENT_IN_USE`, T1): a Carta de Dimensão e as zonas do mapa de um grupo, as cartas de atributo dos decks dos jogadores e as classes deles. Excluí-los (ou a coleção deles, ou substituí-la no import) → `409` `CONTENT_IN_USE`.
- **Carta usada por uma classe** (`CONTENT_REFERENCED`): uma carta de atributo que está no `starterDeck` de alguma classe não pode ser excluída nem renomeada → `409` `CONTENT_REFERENCED`.
- `GET /parties/:partyId` e as demais respostas de `Party` (FEAT-05) trazem os campos novos.

#### Tipos

```ts
/** GET /catalog/classes — README 8.6, 8.7, 4.4. */
interface ClassDefinition {
  playerClass: PlayerClass
  collectionId: string
  /** pt-BR, ex.: "Guerreiro". */
  name: string
  /** 1 ou 2 atributos diferentes. */
  essentialAttributes: Attribute[]
  /** Modificadores base da classe (README 8.7). */
  baseModifiers: Record<Modifier, number>
  /** Deck pré-pronto: cartas de atributo e cópias; total = minDeckSize padrão, trava cumprida. */
  starterDeck: StarterDeckEntry[]
}

interface StarterDeckEntry {
  cardId: string
  copies: number
}

/** Editor (FEAT-31). */
type ClassInput = Omit<ClassDefinition, 'collectionId'>

interface EditorClass {
  status: ContentStatus
  classDefinition: ClassDefinition
}

interface EditorClassSummary {
  playerClass: PlayerClass
  name: string
  status: ContentStatus
}

/** Direções da mesa (não da carta: a carta gira). `y` cresce para o sul. */
type Direction = 'north' | 'east' | 'south' | 'west'

interface PartyDimension {
  dimensionCardId: string
  /** Zona onde todos chegam (spawn); sempre em (0, 0). */
  startingCityZoneId: string
  map: PartyMap
}

/** README 3.5. Todas as zonas publicadas da coleção da dimensão, todas viradas para cima (README 3.6). */
interface PartyMap {
  zones: MapZone[]
  crossings: Crossing[]
}

interface MapZone {
  zoneId: string
  x: number
  y: number
  /** Para onde as setas apontam depois da rotação escolhida pelo gerador. */
  arrows: Direction[]
}

/** Travessia: duas zonas vizinhas com setas que apontam uma para a outra (nos dois sentidos). */
interface Crossing {
  /** Em ordem de `id`. */
  zoneIds: [string, string]
}

/** Estado do jogador na partida. Valores já calculados (§1.3). */
interface PlayerState {
  /** Na ordem em que foram obtidas. `deckLockMet`: a build cumpre a trava (README 8.2). */
  playerClasses: { playerClass: PlayerClass; deckLockMet: boolean }[]
  gold: number
  baseHealth: number
  /** ⌊baseHealth × (1 + peak ÷ 100)⌋ (README 7.4). */
  maxHealth: number
  /** Vida atual. */
  health: number
  peak: number
  vigor: number
  /** Da classe ativa mais antiga; sem classe ativa, os padrões do laboratório (README 8.2, 8.4). */
  modifiers: Record<Modifier, number>
  /** Ids das cartas de atributo na mão, na ordem em que foram compradas. */
  hand: string[]
  attributeDeckCount: number
  attributeDiscardPileCount: number
  /** Zona onde o jogador está. */
  zoneId: string
  respawnZoneId: string
}

/** `details` do erro DIMENSION_INVALID. */
interface DimensionInvalidDetails {
  /** `null` quando não há Carta de Dimensão publicada. */
  dimensionCardId: string | null
  /** Os mesmos textos pt-BR do `validate-dimension` (FEAT-31), mais o do limite de tentativas do gerador. */
  problems: string[]
}
```

Mensagens: `DIMENSION_INVALID` "Não foi possível preparar a dimensão. Avise o designer da coleção."; `CLASS_NOT_FOUND` "Classe não encontrada."; `CONTENT_REFERENCED` "Esta carta está no deck pré-pronto de uma classe e não pode ser apagada nem renomeada.".

#### Cenários de validação

Rodam contra o conteúdo de teste do backend (`CONTENT_DIR=test/fixtures/content`), coleção `fixture`, tudo `published`:
- zonas `fixture.gray-harbor` ("Porto Cinzento", `urban`, 4 setas), `fixture.whispering-grove` (2 setas, `straight`), `fixture.stone-bend` (2 setas, `corner`), `fixture.old-mine` (1 seta);
- dimensão `fixture.test-dimension` ("Dimensão de Teste", `releaseOrder: 1`, `arrivalZoneTitle: "Porto Cinzento"`);
- cartas `basic` `fixture.strength-basic`, `fixture.endurance-basic`, `fixture.dexterity-basic`;
- classes `warrior` (essenciais `strength` e `endurance`; 30 + 30 cópias; modificadores 6/5/45/15/8/0/0) e `rogue` (essencial `dexterity`; 40 `dexterity` + 20 `strength`; 5/2/46/22/12/0/0).

Sorteios usam semente aleatória: mapa, mão e rolagens mudam a cada grupo. Compare as invariantes, não as posições. A cópia exata do conteúdo vai junto no aviso da `implementado (BE)`. Os textos de `problems` e de `fields[].message` também entram nessa hora.

- Quando `GET /catalog/classes`, então `200` com 2 itens, `rogue` e depois `warrior`; `warrior` é `{ "playerClass": "warrior", "collectionId": "fixture", "name": "Guerreiro", "essentialAttributes": ["strength", "endurance"], "baseModifiers": { "attack": 6, "defense": 5, "accuracy": 45, "evasion": 15, "celerity": 8, "piercing": 0, "reflection": 0 }, "starterDeck": [{ "cardId": "fixture.endurance-basic", "copies": 30 }, { "cardId": "fixture.strength-basic", "copies": 30 }] }`.
- Quando `GET /catalog/cards/fixture.test-dimension`, então `200` com `{ "type": "dimension", "id": "fixture.test-dimension", "collectionId": "fixture", "name": "Dimensão de Teste", "flavorText": null, "releaseOrder": 1, "arrivalZoneTitle": "Porto Cinzento", "effects": [] }`.
- Quando `GET /catalog/cards/fixture.stone-bend`, então `200` com `connectionArrows: 2` e `arrowLayout: "corner"`; `fixture.gray-harbor` tem `arrowLayout: null`.
- Quando `POST /parties` com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }`, então `201` e:
  - `dimension.dimensionCardId = "fixture.test-dimension"`, `dimension.startingCityZoneId = "fixture.gray-harbor"`;
  - `dimension.map.zones` tem as 4 zonas, cada uma uma vez, em células diferentes; `fixture.gray-harbor` em `(0, 0)` com as 4 direções; `fixture.old-mine` com 1 direção; `fixture.whispering-grove` com 2 opostas; `fixture.stone-bend` com 2 vizinhas;
  - `dimension.map.crossings` tem pelo menos 3 itens, só entre células vizinhas, e liga as 4 zonas;
  - `turnOrder` = `[<id do único membro>]`;
  - `members[0].player` = `{ "playerClasses": [{ "playerClass": "warrior", "deckLockMet": true }], "gold": 10, "baseHealth": 20, "maxHealth": 22, "health": 22, "peak": 10, "vigor": 10, "modifiers": { "attack": 6, "defense": 5, "accuracy": 45, "evasion": 15, "celerity": 8, "piercing": 0, "reflection": 0 }, "attributeDeckCount": 53, "attributeDiscardPileCount": 0, "zoneId": "fixture.gray-harbor", "respawnZoneId": "fixture.gray-harbor", "hand": <7 ids, cada um fixture.strength-basic ou fixture.endurance-basic> }`;
  - `GET /parties/<id>` devolve o mesmo `Party`.
- Dado `lockTwoEssentials = 31` no laboratório, quando `POST /parties` com `playerClass: "warrior"`, então `201` com `playerClasses: [{ "playerClass": "warrior", "deckLockMet": false }]` e `modifiers` = `{ "attack": 5, "defense": 3, "accuracy": 50, "evasion": 20, "celerity": 10, "piercing": 0, "reflection": 0 }`.
- Quando `POST /parties` com `{ "name": "Os Teimosos", "characterName": "Lia" }`, então `400` `PARTY_INVALID` com `details.fields = [{ "field": "playerClass", "reason": "required" }]`.
- Quando `POST /parties` com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "mage" }` (sem classe publicada), então `400` `PARTY_INVALID` com `details.fields = [{ "field": "playerClass", "reason": "unknownClass" }]`; um `GET /parties` seguinte devolve `[]`.
- Dado o grupo "Os Teimosos" criado, quando `DELETE /lab/content/cards/fixture.gray-harbor`, `DELETE /lab/content/cards/fixture.endurance-basic`, `DELETE /lab/content/classes/warrior` ou `DELETE /lab/content/collections/fixture`, então `409` com `{ "error": { "code": "CONTENT_IN_USE", "message": "Este conteúdo é usado por algum save e não pode ser apagado." } }`; depois de `DELETE /parties/<id>`, `DELETE /lab/content/cards/fixture.stone-bend` → `204`.
- Sem grupos, quando `DELETE /lab/content/cards/fixture.dexterity-basic`, então `409` com `{ "error": { "code": "CONTENT_REFERENCED", "message": "Esta carta está no deck pré-pronto de uma classe e não pode ser apagada nem renomeada." } }`.
- Dado `bosque` (FEAT-31) sem zonas nem Carta de Dimensão, quando `POST /lab/content/collections/bosque/validate-dimension`, então `200` com `valid: false` e `problems` com um texto para a falta de Carta de Dimensão publicada e um para a falta de zona Urbana publicada.
- Dado `bosque`, quando `POST /lab/content/collections/bosque/classes` com `{ "playerClass": "warrior", "name": "Guerreiro", "essentialAttributes": ["strength", "endurance"], "baseModifiers": { … }, "starterDeck": [] }`, então `409` `CONTENT_ID_TAKEN` com `details.fields = [{ "path": "playerClass", … }]` (`warrior` já existe na `fixture`); com `"playerClass": "mage"`, `"essentialAttributes": ["intelligence", "spirit"]` e `"starterDeck": [{ "cardId": "fixture.strength-basic", "copies": 60 }]` → `201` com `{ "status": "draft", "classDefinition": { "playerClass": "mage", "collectionId": "bosque", … } }`; `POST /lab/content/classes/mage/publish` → `400` `CONTENT_INVALID` (trava do Mago não cumprida); `GET /catalog/classes` continua com 2 itens.
- Dado `mage` em rascunho, quando `DELETE /lab/content/classes/mage`, então `204`; `GET /lab/content/classes/mage` seguinte → `404` com `{ "error": { "code": "CLASS_NOT_FOUND", "message": "Classe não encontrada." } }`.
- `DIMENSION_INVALID` não tem cenário com a `fixture` (ela é uma dimensão válida). O backend cobre o caso com testes do gerador e da composição.

**Textos (implementado (BE), 2026-11-17):** `problems` de `DimensionValidation` e de `DimensionInvalidDetails`, nesta ordem:
- "A coleção precisa de 1 Carta de Dimensão publicada."
- "A coleção precisa de pelo menos 1 zona Urbana publicada."
- "A zona de chegada "<título>" da Carta de Dimensão não é uma zona Urbana publicada da coleção."
- "Sem zona de chegada na Carta de Dimensão, a coleção precisa de pelo menos 1 zona Urbana publicada sem efeito negativo."
- "As zonas publicadas têm N setas; são precisas pelo menos M (2 × (zonas − 1))."
- só no `POST /parties`: "O gerador não montou o mapa dentro do limite de tentativas (mapMaxAttempts = N)."

Sem Carta de Dimensão publicada, o `problems` também traz o texto da zona Urbana. `fields[].message` novo do editor de classes: carta do deck não publicada (ao publicar) → path `starterDeck.N.cardId`, "Toda carta do deck pré-pronto precisa estar publicada.". `CollectionExport.classes` traz `EditorClass[]` da coleção (por `playerClass`) e `ImportResult.classCount` conta as classes do arquivo; os paths do import seguem `classes.N.classDefinition.*` e `classes.N.status`. Excluir uma coleção cuja carta está no deck pré-pronto de uma classe de **outra** coleção, ou substituí-la no import removendo essa carta → `409` `CONTENT_REFERENCED`.

Testes e2e do backend por cenário: `list-classes`, `get-card`, `create-party/*`, `content-in-use.e2e-spec.ts` (REQ-39, REQ-40), `create-class/index.controller.e2e-spec.ts` (REQ-38), `validate-dimension` (REQ-36), `import-collection`/`export-collection` (REQ-48).

### FEAT-07 — Mapa e Movimentar — `validado`

Regras: README 12.2 (Movimentar: só para zona **conectada**; pode repetir na mesma vez), 3.5 (encaixe: travessia nos dois sentidos; vizinhas sem setas que se apontam e setas mortas não ligam) e 3.6 (todas as zonas viradas para cima).

O mapa já vem em `Party.dimension.map` (FEAT-06) e as zonas no catálogo (FEAT-04). Esta seção acrescenta a lista pronta de destinos (§1.3) e a primeira **intenção** de jogo (§1.6), por uma rota única de ações: as próximas FEATs só acrescentam tipos a `PartyAction`.

**Custo:** a partir da FEAT-08, mover gasta 1 ponto de ação (README 12.2) e quem age é o jogador da vez; veja a seção FEAT-08.

**Mudanças em outras seções:**
- **FEAT-06 (`validado`):** `PlayerState.moveTargets`.
- **FEAT-05 (`validado`):** `PARTY_SESSION_NOT_ACTIVE` passa a valer também para ações num grupo sem sessão (só a descrição em §4 muda; a mensagem é a mesma).

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| POST | `/parties/:partyId/actions` | `PartyAction` | `200` `Party` (já com o efeito da ação) | `404` `PARTY_NOT_FOUND`, `400` `ACTION_INVALID`, `409` `PARTY_SESSION_NOT_ACTIVE`, `409` `ACTION_NOT_ALLOWED` |

Ordem das conferências: grupo inexistente (404) → pedido malformado (400 `ACTION_INVALID`) → grupo sem sessão (409 `PARTY_SESSION_NOT_ACTIVE`) → zona fora do mapa (400 `ACTION_INVALID`, `zoneNotInMap`) → zona sem travessia (409 `ACTION_NOT_ALLOWED`). Em qualquer erro nada é gravado. No sucesso, o save é gravado (`savedAt` avança).

#### Tipos

```ts
/** Intenção de jogo (§1.6). União por `type`; FEAT-08+ acrescentam variantes. */
type PartyAction = MoveAction

/** Movimentar (README 12.2). `zoneId` precisa estar em `moveTargets` do jogador. */
interface MoveAction {
  type: 'move'
  zoneId: string
}

interface PlayerState {
  // … campos da FEAT-06 …
  /** Zonas com travessia com `zoneId` (destinos válidos do Movimentar), sem repetição, em ordem de id. */
  moveTargets: string[]
}

/** `details` do erro ACTION_INVALID. */
interface ActionInvalidDetails {
  fields: {
    /** `null` só com `invalidBody`; nome do campo a mais com `unknownKey`. */
    field: 'type' | 'zoneId' | string | null
    reason: 'invalidBody' | 'required' | 'notString' | 'unknownAction' | 'unknownKey' | 'zoneNotInMap'
  }[]
}

/** `details` do erro ACTION_NOT_ALLOWED. FEAT-08+ acrescentam motivos. */
interface ActionNotAllowedDetails {
  reason: 'notConnected'
}
```

`invalidBody`: o corpo não é um objeto JSON ou está malformado. `unknownAction`: `type` que não é uma ação conhecida. `unknownKey`: campo que a ação não tem. `zoneNotInMap`: `zoneId` que não é zona do mapa do grupo. `notConnected`: zona do mapa sem travessia com a zona atual (inclusive a própria zona atual). Ordem de `fields`: `type`, `zoneId`, campos a mais na ordem do pedido.

Mensagens: `ACTION_INVALID` "Ação inválida."; `ACTION_NOT_ALLOWED` "Esta ação não é permitida agora.".

#### Cenários de validação

Contra a `fixture` (FEAT-06). O mapa é sorteado: compare as invariantes. Seja `G` um grupo criado com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }` e posto em sessão (`POST /parties/<id>/session`).

- Quando `GET /parties/<G>`, então `members[0].player.moveTargets` é exatamente o conjunto das zonas que formam um `crossing` com `fixture.gray-harbor`, em ordem de id, com pelo menos 1 item.
- Quando `POST /parties/<G>/actions` com `{ "type": "move", "zoneId": <primeiro de moveTargets> }`, então `200` com `player.zoneId` = essa zona, `respawnZoneId: "fixture.gray-harbor"`, o resto de `player` igual, `moveTargets` = as zonas com travessia com a nova zona (inclui `fixture.gray-harbor`) e `savedAt` ≥ o anterior; `GET /parties/<G>` devolve o mesmo. Repetir com `{ "type": "move", "zoneId": "fixture.gray-harbor" }` → `200` de volta à cidade.
- Com o jogador em `fixture.gray-harbor`, quando `{ "type": "move", "zoneId": "fixture.gray-harbor" }`, então `409` com `{ "error": { "code": "ACTION_NOT_ALLOWED", "message": "Esta ação não é permitida agora.", "details": { "reason": "notConnected" } } }`; `GET` seguinte mostra o mesmo `savedAt`.
- Quando `{ "type": "move", "zoneId": "fixture.nowhere" }`, então `400` `ACTION_INVALID` com `details.fields = [{ "field": "zoneId", "reason": "zoneNotInMap" }]`.
- Quando `{ "type": "fly", "zoneId": 3 }`, então `400` `ACTION_INVALID` com `details.fields = [{ "field": "type", "reason": "unknownAction" }]`; com `{ "type": "move", "zoneId": 3, "speed": 2 }` → `fields = [{ "field": "zoneId", "reason": "notString" }, { "field": "speed", "reason": "unknownKey" }]`; com `{}` → `fields = [{ "field": "type", "reason": "required" }]`; com corpo `[1]` ou JSON malformado → `fields = [{ "field": null, "reason": "invalidBody" }]`.
- Depois de `POST /parties/<G>/session/end`, quando `{ "type": "move", "zoneId": <qualquer de moveTargets> }`, então `409` com `{ "error": { "code": "PARTY_SESSION_NOT_ACTIVE", "message": "Não há sessão em andamento neste grupo." } }`.
- Quando `POST /parties/00000000-0000-0000-0000-000000000000/actions` com um `move`, então `404` `PARTY_NOT_FOUND`.

### FEAT-08 — A vez — `validado`

Regras: README 11.1 (3 pontos de ação por vez; Movimentar gasta 1; encerrar a vez quando quiser; com 0 pontos a vez **não** termina sozinha, Apêndice B K2), 11.2 (ordem fixa), 2.1 (vez e rodada), 12.1/12.2 (custo do Movimentar), 11.4 (fora da vez ninguém inicia ação) e 28.1 (salvamento no fim de cada vez). No jogo solo os relógios da vez estão desligados (11.3 item 6, B J2): não há tempo nesta seção.

Os pontos por vez vêm de `actionPointsPerTurn` (FEAT-03), **copiado para o grupo na criação**: mudar o laboratório depois não muda grupos já criados. Quem age é o jogador da vez (`turn.memberId`); no solo é o único membro. Cada ação aceita continua gravando o save (`savedAt` avança), e `endTurn` também grava.

**Mudanças em outras seções:**
- **FEAT-05/06 (`validado`):** `Party.turn`; `PlayerState.availableActions`. O `POST /parties` já devolve `turn` na rodada 1.
- **FEAT-07 (`validado`):** sai a nota "Até a FEAT-08"; `move` passa a gastar 1 ponto; `PartyAction` ganha `EndTurnAction`; `ActionNotAllowedDetails.reason` ganha `noActionPoints`; `unknownKey` também vale para `endTurn`. Saves de antes desta versão continuam: são lidos na rodada 1, na vez do 1º de `turnOrder`, com pontos cheios.

#### Endpoints

Nenhuma rota nova: `POST /parties/:partyId/actions` (FEAT-07) aceita `{ "type": "endTurn" }`.

Ordem das conferências do `move`: grupo inexistente (404) → pedido malformado (400) → sem sessão (409 `PARTY_SESSION_NOT_ACTIVE`) → zona fora do mapa (400 `zoneNotInMap`) → **sem pontos (409 `noActionPoints`)** → sem travessia (409 `notConnected`). Do `endTurn`: 404 → 400 → 409 sem sessão.

#### Tipos

```ts
interface Party {
  // … campos das FEATs 05 e 06 …
  /** FEAT-08. De quem é a vez agora. */
  turn: PartyTurn
}

interface PartyTurn {
  /** Rodada atual, começa em 1 (README 2.1). */
  round: number
  /** Id do membro da vez (um de `turnOrder`). */
  memberId: string
  /** Pontos de ação que restam nesta vez (0 a `actionPointsPerTurn`). */
  actionPoints: number
}

interface PlayerState {
  // … campos das FEATs 06 e 07 …
  /**
   * FEAT-08. Tipos de `PartyAction` que este jogador pode mandar agora, em ordem fixa
   * (`move`, `endTurn`). Para o membro da vez: `move` se tem ponto e `moveTargets` não
   * está vazio; `endTurn` sempre. Para os demais: `[]`. Só ações já existentes; as FEATs
   * seguintes acrescentam as suas.
   */
  availableActions: PartyActionType[]
}

type PartyAction = MoveAction | EndTurnAction
type PartyActionType = PartyAction['type']

/** Encerrar a vez (README 11.1). Os pontos que sobraram se perdem. */
interface EndTurnAction {
  type: 'endTurn'
}

/** `details` do erro ACTION_NOT_ALLOWED. */
interface ActionNotAllowedDetails {
  reason: 'notConnected' | 'noActionPoints'
}
```

`noActionPoints`: a ação custa ponto e `turn.actionPoints` é 0. `endTurn`: a vez passa ao membro seguinte em `turnOrder` com `actionPoints = actionPointsPerTurn`; passando do último para o primeiro, `round` sobe 1. Com 1 membro: mesmo `memberId`, `round + 1`, pontos cheios.

Mensagens: as de FEAT-07 (`ACTION_NOT_ALLOWED` "Esta ação não é permitida agora.").

#### Cenários de validação

Contra a `fixture`, com o laboratório no padrão (`actionPointsPerTurn: 3`). Seja `G` criado com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }` e posto em sessão; `M` = `members[0].id`; `A` = primeiro de `moveTargets`; `H` = `fixture.gray-harbor` (cidade inicial).

- Quando `POST /parties` (criação), então `turn = { "round": 1, "memberId": M, "actionPoints": 3 }` e `members[0].player.availableActions = ["move", "endTurn"]`.
- Quando `move` para `A`, depois para `H`, depois para `A`, então três `200` com `turn.actionPoints` 2, 1 e 0; no terceiro, `availableActions = ["endTurn"]`.
- Com 0 pontos, quando `{ "type": "move", "zoneId": H }`, então `409` com `{ "error": { "code": "ACTION_NOT_ALLOWED", "message": "Esta ação não é permitida agora.", "details": { "reason": "noActionPoints" } } }`; `GET` seguinte mostra o mesmo `savedAt` e o jogador ainda em `A`.
- Com 0 pontos, quando `{ "type": "endTurn" }`, então `200` com `turn = { "round": 2, "memberId": M, "actionPoints": 3 }`, `player.zoneId = A` e `availableActions = ["move", "endTurn"]`; `savedAt` ≥ o anterior; `GET` devolve o mesmo.
- Com 3 pontos, quando `endTurn` logo em seguida, então `200` com `round: 3` e 3 pontos (os pontos não acumulam).
- Quando `{ "type": "endTurn", "now": true }`, então `400` `ACTION_INVALID` com `details.fields = [{ "field": "now", "reason": "unknownKey" }]`.
- Depois de `POST /parties/<G>/session/end`, quando `{ "type": "endTurn" }`, então `409` `PARTY_SESSION_NOT_ACTIVE`; ao continuar a sessão (`POST /parties/<G>/session`), `turn` é o mesmo de antes.
- Com o laboratório em `actionPointsPerTurn: 5` (`PATCH /lab/config`), um grupo criado depois começa com `actionPoints: 5`; `G`, criado antes, continua recebendo 3 a cada `endTurn`. (Volte com `POST /lab/config/reset`.)

### FEAT-09 — Deck de atributos — `validado`

Regras: README 4.3 (limite de cópias de sinérgicas e aprimoradas **só dentro do deck**), 4.4 (build e cartas em jogo; "Mexer na build": recolher, salvar, embaralhar, comprar a mesma quantidade), 6.3 (pasta de TCG: só cartas de atributo, 30 cartas, começa vazia; uma carta só sai da build se couber na pasta, B C19), 8.2 (trava checada ao salvar a build; build abaixo do mínimo não é salva; build que não cumpre a trava é aceita e só desliga a classe), 9.2 (deck esgotado não perde o jogo), 12.2/12.5 (Recuperar e Ajustar deck, 1 ponto cada; Recuperar repetível) e 7.3 item 6.

**A pasta nesta FEAT:** ela existe e começa vazia. Nada no jogo a enche ainda (boosters, singles e recompensas vêm nas FEATs 10, 12 e 16); então, contra o backend real, o Ajustar deck só pode ser feito sem mudanças, ou recusado. As trocas com a pasta estão definidas aqui e cobertas pelos e2e do backend com saves montados.

**Mudanças em outras seções:**
- **FEAT-03 (`validado`):** `GameConfigValues` ganha `maxCopiesPerCard`, `tcgFolderCapacity`, `recoverHealthPercent`, `recoverVigorPercent`, `recoverHandSize` (tabela de limites atualizada lá).
- **FEAT-06/FEAT-31 (`validado`):** ao **publicar** uma classe (e na integridade do conteúdo no boot), carta sinérgica ou aprimorada com `copies` acima de `maxCopiesPerCard` (padrão do laboratório) → `400` `CONTENT_INVALID`, path `starterDeck.N.copies`, texto "Carta sinérgica ou aprimorada pode ter no máximo N cópias no deck pré-pronto.". `PlayerState` ganha `build`, `buildSize`, `tcgFolder`, `tcgFolderCapacity`.
- **FEAT-07/08 (`validado`):** `PartyAction` ganha `RecoverAction` e `AdjustDeckAction`; `availableActions` ganha `recover` e `adjustDeck`; motivos novos em `ActionInvalidDetails` e `ActionNotAllowedDetails`. Saves de antes desta versão continuam: são lidos com a pasta vazia e os valores novos nos padrões do laboratório.

#### Endpoints

Nenhuma rota nova: `POST /parties/:partyId/actions` (FEAT-07) aceita `recover` e `adjustDeck`; responde `200` `Party`.

Ordem das conferências do `recover`: 404 → pedido malformado (400) → sem sessão (409 `PARTY_SESSION_NOT_ACTIVE`) → sem pontos (409 `noActionPoints`).
Do `adjustDeck`: 404 → 400 → 409 sem sessão → `noActionPoints` → `notOwned` → `copyLimitExceeded` → `buildBelowMinimum` → `tcgFolderFull`.

#### Tipos

```ts
interface PlayerState {
  // … campos das FEATs 06 a 08 …
  /** FEAT-09. Build salva, agrupada por carta, em ordem de `cardId`. */
  build: CardCopies[]
  /** FEAT-09. Soma das cópias da build = attributeDeckCount + hand.length + attributeDiscardPileCount. */
  buildSize: number
  /** FEAT-09. Cartas de atributo na pasta de TCG, em ordem de `cardId`. Começa `[]`. */
  tcgFolder: CardCopies[]
  /** FEAT-09. Capacidade total da pasta (cartas), da config do grupo. */
  tcgFolderCapacity: number
  /**
   * Ordem fixa: `move`, `recover`, `adjustDeck`, `endTurn`. Para o membro da vez,
   * `recover` e `adjustDeck` entram com `actionPoints ≥ 1`.
   */
  availableActions: PartyActionType[]
}

interface CardCopies {
  cardId: string
  copies: number // ≥ 1
}

type PartyAction = MoveAction | EndTurnAction | RecoverAction | AdjustDeckAction

/** Recuperar (README 12.2, 12.5). 1 ponto de ação. */
interface RecoverAction {
  type: 'recover'
  option: 'drawToHand' | 'shuffleHand' | 'shuffleDiscard' | 'none'
}

/** Ajustar deck (README 4.4, 6.3). 1 ponto de ação. Envia a build nova INTEIRA. */
interface AdjustDeckAction {
  type: 'adjustDeck'
  build: CardCopies[]
}

/** `details` do erro ACTION_INVALID (FEAT-07), motivos acrescentados. */
interface ActionInvalidDetails {
  fields: {
    field: string | null // ex.: "option", "build", "build.2", "build.2.copies"
    reason:
      | 'invalidBody' | 'required' | 'notString' | 'unknownAction' | 'unknownKey' | 'zoneNotInMap'
      | 'unknownOption'      // FEAT-09: option fora das três
      | 'notArray'           // FEAT-09: build não é lista
      | 'invalidItem'        // FEAT-09: item da build não é objeto
      | 'notPositiveInteger' // FEAT-09: copies não é inteiro ≥ 1
      | 'duplicateCard'      // FEAT-09: cardId repetido (no segundo)
  }[]
}

/** `details` do erro ACTION_NOT_ALLOWED. */
interface ActionNotAllowedDetails {
  reason:
    | 'notConnected' | 'noActionPoints'
    | 'notOwned'          // FEAT-09: cópias acima do que há na build + pasta
    | 'copyLimitExceeded' // FEAT-09: sinérgica/aprimorada acima de maxCopiesPerCard
    | 'buildBelowMinimum' // FEAT-09: build com menos de minDeckSize cartas (irregular)
    | 'tcgFolderFull'     // FEAT-09: o que sai da build não cabe na pasta
  /** Só em `notOwned` e `copyLimitExceeded`: a primeira carta com problema, na ordem da build enviada. */
  cardId?: string
}
```

**Recuperar:** gasta 1 ponto; vida sobe `max(1, ⌊maxHealth × recoverHealthPercent ÷ 100⌋)` e Vigor `max(1, ⌊peak × recoverVigorPercent ÷ 100⌋)`, sem passar de `maxHealth` e `peak`. `drawToHand`: compra do topo até a mão ter `recoverHandSize` cartas ou o deck acabar (mão já cheia não compra). `shuffleHand`: a mão inteira vai para o deck, que é embaralhado; a mão fica vazia. `shuffleDiscard`: a pilha de descarte vai para o deck, que é embaralhado. `none` mantém as cartas em ordem e não consome RNG. Aceito mesmo sem efeito.

**Ajustar deck:** o conjunto disponível é build + pasta. A build enviada vira a build salva; o que sobra vai para a pasta. Mão e descarte voltam ao deck, o deck é embaralhado e o jogador compra a **mesma quantidade** de cartas que tinha na mão. `playerClasses[].deckLockMet` e `modifiers` são recalculados. Enviar a build atual (sem mudar nada) é válido e gasta 1 ponto.

Mensagens: as de FEAT-07 (`ACTION_INVALID` / `ACTION_NOT_ALLOWED`).

#### Cenários de validação

Contra a `fixture`, laboratório no padrão. Seja `G` criado com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }` e posto em sessão; `S` = `fixture.strength-basic`, `E` = `fixture.endurance-basic`.

- Quando `POST /parties`, então `members[0].player` traz `build = [{ "cardId": E, "copies": 30 }, { "cardId": S, "copies": 30 }]`, `buildSize: 60`, `tcgFolder: []`, `tcgFolderCapacity: 30` e `availableActions = ["move", "recover", "adjustDeck", "endTurn"]`.
- Quando `{ "type": "recover", "option": "drawToHand" }`, então `200` com `turn.actionPoints: 2`, `health: 22`, `vigor: 10` (já no máximo), `hand` com 7 cartas e `attributeDeckCount: 53` (nada comprado).
- Quando `{ "type": "recover", "option": "shuffleHand" }`, então `200` com `hand: []`, `attributeDeckCount: 60`, `actionPoints` − 1; e um `drawToHand` seguinte devolve `hand` com 7 e `attributeDeckCount: 53`.
- Quando `{ "type": "adjustDeck", "build": [{ "cardId": E, "copies": 30 }, { "cardId": S, "copies": 30 }] }` com 7 na mão, então `200` com a mesma `build`, `tcgFolder: []`, `hand` com 7, `attributeDeckCount: 53`, `attributeDiscardPileCount: 0`, `deckLockMet: true` e `actionPoints` − 1.
- Quando `adjustDeck` com `S` em 29 cópias (59 no total), então `409` `ACTION_NOT_ALLOWED` com `details = { "reason": "buildBelowMinimum" }`; nada muda (`GET` com o mesmo `savedAt`).
- Quando `adjustDeck` com `S` em 31 cópias, então `409` com `details = { "reason": "notOwned", "cardId": S }`.
- Quando `adjustDeck` com `fixture.dexterity-basic` em 1 cópia (além da build atual), então `409` com `details = { "reason": "notOwned", "cardId": "fixture.dexterity-basic" }`.
- Quando `{ "type": "recover", "option": "nap" }`, então `400` `ACTION_INVALID` com `fields = [{ "field": "option", "reason": "unknownOption" }]`; com `{ "type": "adjustDeck", "build": [{ "cardId": S, "copies": 0 }, { "cardId": S, "copies": 1 }] }` → `fields = [{ "field": "build.0.copies", "reason": "notPositiveInteger" }, { "field": "build.1.cardId", "reason": "duplicateCard" }]`.
- Com 0 pontos, `recover` e `adjustDeck` → `409` `noActionPoints`; `availableActions = ["endTurn"]` quando também não há como mover.
- Com o laboratório em `recoverHandSize: 10`, um grupo criado depois, com `drawToHand`, fica com 10 cartas na mão e `attributeDeckCount: 50`; `G` continua comprando só até 7.

Só nos e2e do backend (a pasta não enche no jogo ainda): trocar `S` por cartas da pasta, tirar cartas para a pasta, `tcgFolderFull`, `copyLimitExceeded`, `shuffleDiscard` com pilha não vazia e a leitura de saves antigos.

### FEAT-10 — Inventário, equipar e bolsa — `validado`

Regras: README 5.1 (1 equipamento por categoria; equipamento guardado não funciona; arma que bloqueia escudo, B J1), 5.3 (bolsa; ouro acima da capacidade é perdido), 6.2 (inventário de 10 slots; empilhamento), 7.3 item 8 (requisito de Pico), 7.4 (pipeline do modificador), 8.2 (classe inativa ainda equipa item restrito), 9.1 (começa sem equipamentos nem recursos), 11.1 item 5 e B K2 (Preparar é gratuita, também com 0 pontos), 12.2 (Preparar, parte a: trocar equipamentos) e 17.3 item 1.

**Fora desta FEAT:** Preparar (b) usar recursos e ativar efeitos/habilidades (FEAT-11) e (c) abrir boosters (FEAT-16); cofre, limbo, deck de recompensas e Vasculhar (FEAT-32); estado do equipamento (quebrado, reparo, refino: FEATs 13 e 17); montaria (FEAT-18).

**Como montar o estado:** nada no jogo dá recursos ou ouro antes das FEATs 12 e 16. Por isso esta FEAT traz uma rota do **laboratório** que doa cartas e ouro a um membro. Ela não é ação do jogo: vale com o grupo sem sessão, fora da vez e sem gastar pontos. Respeita as capacidades e recusa quando não cabe.

**Mudanças em outras seções:**
- **FEAT-03 (`validado`):** `GameConfigValues` ganha `inventoryCapacity` e `purseCapacity` (tabela de limites atualizada lá).
- **FEAT-06 (`validado`):** `PlayerState` ganha `inventory`, `inventoryCapacity`, `equipment`, `purseCapacity` e `effectiveModifiers`. `modifiers` continua sendo o valor **base** (classe ou padrões). Na criação, `gold` nunca passa de `purseCapacity` (o excedente de `initialGold` é perdido, README 5.3).
- **FEAT-07/08/09 (`validado`):** `PartyAction` ganha `PrepareAction`; `availableActions` ganha `prepare` (ordem nova); motivos novos em `ActionInvalidDetails` e `ActionNotAllowedDetails`. Saves de antes desta versão continuam: são lidos com o inventário vazio, nada equipado e os valores novos nos padrões do laboratório.
- **FEAT-31 (`validado`):** cartas no `inventory`, em `equipment` e na `tcgFolder` de algum save também estão **em uso** (`CONTENT_IN_USE` ao excluir ou substituir).

#### Endpoints

| Método | Rota | Corpo | Sucesso | Erros |
|---|---|---|---|---|
| POST | `/parties/:partyId/actions` (FEAT-07) | `PrepareAction` | `200` `Party` | os da FEAT-07 |
| POST | `/lab/parties/:partyId/members/:memberId/grants` | `LabGrantRequest` | `200` `Party` | `400` `LAB_GRANT_INVALID`, `404` `PARTY_NOT_FOUND`, `404` `MEMBER_NOT_FOUND`, `404` `CARD_NOT_FOUND`, `409` `LAB_GRANT_NO_SPACE`, `404` `NOT_FOUND` (laboratório desligado) |

Ordem das conferências do `prepare`: 404 → pedido malformado (400) → sem sessão (409 `PARTY_SESSION_NOT_ACTIVE`) → regra (409 `ACTION_NOT_ALLOWED`). No `equip`: `notInInventory` → `notEquipment` → `peakRequirementNotMet` → `classRestricted` → `shieldBlocked` → `inventoryFull`. No `unequip`: `slotEmpty` → `inventoryFull`. Não existe `noActionPoints` (gratuita).

Ordem da doação: laboratório desligado (404 `NOT_FOUND`) → `PARTY_NOT_FOUND` → `MEMBER_NOT_FOUND` → corpo (400) → `CARD_NOT_FOUND` (inexistente ou não publicada) → tipo de carta que não se doa (400 `notGrantable`) → sem espaço (409).

#### Tipos

```ts
interface PlayerState {
  // … campos das FEATs 06 a 09 …
  /** FEAT-10. Slots do inventário, na ordem de chegada. Começa `[]`. */
  inventory: InventorySlot[]
  /** FEAT-10. Da config do grupo. `inventory.length ≤ inventoryCapacity`. */
  inventoryCapacity: number
  /** FEAT-10. As 8 categorias, sempre presentes; `null` = slot vazio. Começa tudo `null`. */
  equipment: Record<EquipmentSlot, string | null>
  /** FEAT-10. Da config do grupo. `gold ≤ purseCapacity`. */
  purseCapacity: number
  /**
   * FEAT-10. Pipeline de README 7.4 com o que existe hoje:
   * ⌊max(0, (modifiers[m] + equipamentos em uso que funcionam) × (100 + peak) ÷ 100)⌋.
   * Funciona = sem requisito de Pico ou peak ≥ peakRequirement. Equipamento no inventário não conta.
   */
  effectiveModifiers: Record<Modifier, number>
  /**
   * Ordem fixa: `move`, `recover`, `prepare`, `adjustDeck`, `endTurn`. Para o membro da vez,
   * `prepare` entra (com qualquer `actionPoints`) quando há algum equipamento no inventário ou em uso.
   */
  availableActions: PartyActionType[]
}

/**
 * Empilham (1 slot, `quantity` sem limite): item `consumable`, `material`, `treasure`, `booster`.
 * Não empilham (1 slot por cópia, `quantity: 1`): `equipment` e item `relic`, `tool`, `document`, `special`.
 * Carta que empilha não muda a posição do slot; slot novo entra no fim; slot que esvazia sai.
 */
interface InventorySlot {
  cardId: string
  quantity: number // ≥ 1
}

type PartyAction = MoveAction | EndTurnAction | RecoverAction | AdjustDeckAction | PrepareAction

/** Preparar (README 12.2, parte a). Gratuita; só o membro da vez; repetível. */
type PrepareAction =
  /** Tira 1 cópia do inventário e a põe no slot da categoria dela; o que estava no slot vai para o fim do
   *  inventário. Arma que bloqueia escudo com escudo em uso: o escudo também vai para o inventário. */
  | { type: 'prepare'; operation: 'equip'; cardId: string }
  /** Guarda o equipamento do slot no fim do inventário. */
  | { type: 'prepare'; operation: 'unequip'; slot: EquipmentSlot }

/** `details` do erro ACTION_INVALID, motivos acrescentados. */
interface ActionInvalidDetails {
  fields: {
    field: string | null // ex.: "operation", "cardId", "slot"
    reason:
      | /* … motivos das FEATs 07 e 09 … */ 'invalidBody' | 'required' | 'notString' | 'unknownAction' | 'unknownKey'
      | 'unknownOperation' // FEAT-10: operation fora de equip|unequip (vem sozinho)
      | 'unknownSlot'      // FEAT-10: slot fora das 8 categorias
  }[]
}

/** `details` do erro ACTION_NOT_ALLOWED, motivos acrescentados. */
interface ActionNotAllowedDetails {
  reason:
    | /* … motivos das FEATs 07 a 09 … */ 'notConnected' | 'noActionPoints'
    | 'notInInventory'        // FEAT-10: a carta não está no inventário
    | 'notEquipment'          // FEAT-10: a carta não é equipamento
    | 'peakRequirementNotMet' // FEAT-10: peak < peakRequirement
    | 'classRestricted'       // FEAT-10: nenhuma classe do jogador está na restrição
    | 'shieldBlocked'         // FEAT-10: escudo com arma que bloqueia escudo em uso
    | 'inventoryFull'         // FEAT-10: não há slot para o que sai do slot de equipamento
    | 'slotEmpty'             // FEAT-10: guardar um slot vazio
  cardId?: string
}

/** POST /lab/parties/:partyId/members/:memberId/grants */
type LabGrantRequest =
  /** Carta `equipment`/`item` → inventário (empilhamento de InventorySlot); `attribute` → pasta de TCG. */
  | { type: 'card'; cardId: string; quantity: number } // quantity inteiro ≥ 1
  /** Ouro → bolsa; o que passar de `purseCapacity` é perdido (README 5.3). */
  | { type: 'gold'; amount: number } // inteiro ≥ 1

/** `details` do erro LAB_GRANT_INVALID. */
interface LabGrantInvalidDetails {
  fields: {
    field: string | null // `null` só com invalidBody
    reason:
      | 'invalidBody' | 'required' | 'notString' | 'unknownKey'
      | 'unknownGrantType'   // type fora de card|gold (vem sozinho)
      | 'notPositiveInteger' // quantity/amount não é inteiro ≥ 1
      | 'notGrantable'       // field "cardId": a carta não é equipment, item nem attribute
  }[]
}

/** `details` do erro LAB_GRANT_NO_SPACE. Nada muda. */
interface LabGrantNoSpaceDetails {
  reason: 'inventoryFull' | 'tcgFolderFull'
}
```

Mensagens (pt-BR): `LAB_GRANT_INVALID` "Doação inválida."; `MEMBER_NOT_FOUND` "Membro não encontrado neste grupo."; `LAB_GRANT_NO_SPACE` "Não há espaço para essa doação.". As de `prepare` são as de FEAT-07 (`ACTION_INVALID` / `ACTION_NOT_ALLOWED`).

#### Cenários de validação

Contra a `fixture` (com as cartas que o backend acrescenta nesta FEAT), laboratório no padrão. Seja `G` criado com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }` e posto em sessão, `M` o id do membro e `/grants` = `/lab/parties/G/members/M/grants`. Cartas: `B` = `fixture.blade-of-dusk` (arma, +3 Ataque, +1 Precisão, bloqueia escudo), `W` = `fixture.short-sword` (arma, +2 Ataque, não bloqueia), `D` = `fixture.oak-shield` (escudo, +2 Defesa), `H` = `fixture.iron-helm` (cabeça, +1 Defesa, requisito de Pico 50), `R` = `fixture.arcane-wand` (arma, só `mage`), `P` = `fixture.healing-potion` (consumível), `K` = `fixture.pickaxe` (ferramenta).

- Quando `POST /parties`, então `members[0].player` traz `inventory: []`, `inventoryCapacity: 10`, `purseCapacity: 300`, `equipment` com as 8 categorias `null`, `effectiveModifiers = { "attack": 6, "defense": 5, "accuracy": 49, "evasion": 16, "celerity": 8, "piercing": 0, "reflection": 0 }` e `availableActions = ["move", "recover", "adjustDeck", "endTurn"]` (sem `prepare`: nada a equipar).
- Quando `POST /grants` com `{ "type": "card", "cardId": P, "quantity": 2 }` e depois com `P` em 3, então `inventory = [{ "cardId": P, "quantity": 5 }]`; com `{ "type": "card", "cardId": K, "quantity": 2 }`, então dois slots `{ "cardId": K, "quantity": 1 }` depois do de `P`.
- Quando `POST /grants` com `{ "type": "gold", "amount": 295 }`, então `gold: 300` (5 perdidas); com `{ "type": "card", "cardId": "fixture.strength-basic", "quantity": 2 }`, então `tcgFolder = [{ "cardId": "fixture.strength-basic", "copies": 2 }]`.
- Com `B` doado, `availableActions` passa a ter `prepare` (`["move", "recover", "prepare", "adjustDeck", "endTurn"]`). Quando `{ "type": "prepare", "operation": "equip", "cardId": B }`, então `200` com `equipment.weapon: B`, `B` fora do `inventory`, `effectiveModifiers.attack: 9`, `effectiveModifiers.accuracy: 50` e `turn.actionPoints: 3` (gratuita).
- Com `B` em uso e `D` no inventário, quando `equip` `D`, então `409` `ACTION_NOT_ALLOWED` `{ "reason": "shieldBlocked" }`. Com `W` em uso, `equip` `D` → `200` com `equipment.shield: D`; depois, com o inventário cheio (10 slots), `equip` `B` → `409` `{ "reason": "inventoryFull" }` (o escudo não tem para onde ir); com 1 slot livre, `equip` `B` → `200` com `W` e `D` no fim do `inventory`, nessa ordem.
- Quando `equip` `H` com Pico 10, então `409` `{ "reason": "peakRequirementNotMet" }`; `equip` `R` → `409` `{ "reason": "classRestricted" }`; `equip` `P` → `409` `{ "reason": "notEquipment" }`; `equip` de carta fora do inventário → `409` `{ "reason": "notInInventory" }`.
- Quando `{ "type": "prepare", "operation": "unequip", "slot": "weapon" }`, então `200` com `equipment.weapon: null`, a arma no fim do `inventory` e `effectiveModifiers.attack: 6`; `unequip` `head` (vazio) → `409` `{ "reason": "slotEmpty" }`.
- Com 0 pontos de ação, `equip` continua `200` e `prepare` continua em `availableActions`.
- Quando `{ "type": "prepare", "operation": "wear" }`, então `400` `ACTION_INVALID` com `fields = [{ "field": "operation", "reason": "unknownOperation" }]`; `{ "type": "prepare", "operation": "unequip", "slot": "hat" }` → `fields = [{ "field": "slot", "reason": "unknownSlot" }]`.
- Com o grupo sem sessão, `prepare` → `409` `PARTY_SESSION_NOT_ACTIVE`; a doação continua `200`.
- `POST /grants` com `{ "type": "card", "cardId": "fixture.gray-harbor", "quantity": 1 }` → `400` `LAB_GRANT_INVALID` com `fields = [{ "field": "cardId", "reason": "notGrantable" }]`; com `"cardId": "fixture.nope"` → `404` `CARD_NOT_FOUND`; com o inventário cheio e uma carta que não empilha → `409` `LAB_GRANT_NO_SPACE` `{ "reason": "inventoryFull" }`; com um `memberId` que não é do grupo → `404` `MEMBER_NOT_FOUND`.
- Quando `DELETE /lab/content/cards/K` (rota da FEAT-31) com `K` no inventário de `G`, então `409` `CONTENT_IN_USE`.

Só nos e2e do backend: leitura de saves antigos e o Pico abaixo do requisito com o equipamento já em uso (o Pico ainda não muda no jogo).

### FEAT-32 — Cofre, limbo, deck de recompensas e Vasculhar — `validado`

Regras: README 3.4 (deck de recompensas por tipo de zona; Vasculhar não usa o deck de reserva; toda Urbana tem Usar cofre), 4.4 (passos ao mexer na build), 6.4 (cofre: slots, slots de decks com a build em uso, ouro, cópias físicas, Descartar), 6.5 (limbo: nada volta), 8.2, 12.2 (Usar cofre e Vasculhar: 1 ponto, repetíveis) e 12.6 (Vasculhar), B 12 e B 35.

**Fora desta FEAT:** abrir booster no cofre e as expansões (FEAT-16); "compre N recompensas", "busque a carta X" e o deck de reserva (FEAT-12); "quebra após N usos" das ferramentas (FEATs 13/17); itens de conclusão (FEAT-19); montaria (FEAT-18).

**Decisões que o frontend precisa saber:**
- **Usar cofre é um lote:** um pedido com a lista de operações, aplicadas em ordem e de uma vez, por 1 ponto de ação. Se uma falha, nada muda e o erro diz qual (`operationIndex`). O frontend monta o lote na tela do cofre e envia ao confirmar.
- **O limbo não é guardado nem exibido** (README 6.5): descartar do cofre só remove a carta.
- **Vasculhar numa etapa só:** o jogador escolhe uma carta de `scavengeTargets` (o que a ferramenta dele coleta naquela zona, segundo a Carta de Dimensão) **sem ver o deck**. Se a carta não está mais no deck, o ponto é gasto e nada vem. O resultado vem pronto em `PlayerState.lastScavenge` (v0.45, pedido do FE).
- **Vasculhar com o inventário cheio** segue a FEAT-12. Gasta 1 PA, entrega por empilhamento quando possível e abre uma escolha quando a cópia encontrada exige espaço.
- **Mover ouro nunca perde ouro:** o que não cabe na bolsa ou no cofre é recusado.

**Mudanças em outras seções:**
- **FEAT-03 (`validado`):** `GameConfigValues` ganha `vaultCapacity`, `vaultDeckSlots`, `vaultGoldCapacity` (tabela de limites atualizada lá).
- **FEAT-04 (`validado`):** `ItemCard` ganha `toolKind`, `scavengeZoneTypes`, `scavengeTool`; `EquipmentCard` ganha `scavengeTool`; `DimensionCard` ganha `rewardDecks`. A `fixture` muda (abaixo).
- **FEAT-06/07/08/09/10 (`validado`):** `PlayerState` ganha `vault`, `vaultCapacity`, `vaultDeckSlots`, `vaultGoldCapacity`, `scavengeTargets`, `lastScavenge`; `PartyAction` ganha `UseVaultAction` e `ScavengeAction`; `availableActions` ganha `scavenge` e `useVault` (ordem nova); motivos novos em `ActionInvalidDetails` e `ActionNotAllowedDetails`. Saves de antes desta versão continuam: cofre vazio, valores novos nos padrões do laboratório, `lastScavenge: null` e **sem deck de recompensas** (ali o Vasculhar nunca acha nada). **Cenários antigos mudam:** a cidade inicial da `fixture` (e toda Urbana) tem `useVault`, então o `availableActions` esperado na cidade nos cenários das FEATs 08, 09 e 10 ganha `useVault` antes de `endTurn` (com `actionPoints ≥ 1`), e `scavenge` quando houver vara de pesca no inventário.
- **FEAT-31 (`validado`):** o editor valida os campos novos (`CONTENT_INVALID`, `path` no campo); carta citada em `rewardDecks` → `CONTENT_REFERENCED` ao excluir ou renomear; cartas do cofre e dos decks de recompensas de um save estão **em uso** (`CONTENT_IN_USE`).

#### Endpoints

| Método | Rota | Corpo | Sucesso | Erros |
|---|---|---|---|---|
| POST | `/parties/:partyId/actions` (FEAT-07) | `UseVaultAction`, `ScavengeAction` | `200` `Party` | os da FEAT-07 |

Ordem das conferências: 404 → pedido malformado (400) → sem sessão (409 `PARTY_SESSION_NOT_ACTIVE`) → `noActionPoints` → `zoneActionUnavailable` → regra. No `useVault`, a regra é a da **primeira operação** que falha, simulando em ordem. No `scavenge`: `notScavengeable` → `inventoryFull`.

#### Tipos

```ts
interface GameConfigValues {
  // … chaves das FEATs 03 a 10 …
  // FEAT-32
  vaultCapacity: number     // README 6.4: padrão 30, limites 0–1000
  vaultDeckSlots: number    // README 6.4: padrão 10, limites 1–100 (a build em uso ocupa um)
  vaultGoldCapacity: number // README 6.4: padrão 2000, limites 0–10000000
}

interface ItemCard {
  // … campos da FEAT-04 …
  /** FEAT-32. Só em `itemCategory: "tool"` (senão `null`). Texto kebab-case, ex.: "pickaxe". */
  toolKind: string | null
  /** FEAT-32. Tipos de zona onde a ferramenta vasculha. Não vazia se e só se `toolKind` não é `null`; sem repetição. */
  scavengeZoneTypes: ZoneType[]
  /** FEAT-32. `toolKind` da ferramenta que coleta esta carta (o "ícone da ferramenta", README 12.6); `null` = não coletável. */
  scavengeTool: string | null
}

interface EquipmentCard {
  // … campos da FEAT-04 …
  /** FEAT-32. Como em ItemCard. */
  scavengeTool: string | null
}

interface DimensionCard {
  // … campos da FEAT-06 …
  /** FEAT-32. Composição do deck de recompensas de cada tipo de zona (README 3.4). Tipo sem entrada não tem deck. */
  rewardDecks: {
    zoneType: ZoneType // sem repetição
    /** Pelo menos 1; cartas `attribute`, `equipment` ou `item`, sem `cardId` repetido; `copies` inteiro ≥ 1. */
    cards: { cardId: string; copies: number }[]
  }[]
}

interface PlayerState {
  // … campos das FEATs 06 a 10 …
  /** FEAT-32. Começa `{ slots: [], decks: [], gold: 0 }`. */
  vault: Vault
  /** FEAT-32. Da config do grupo. `vault.slots.length ≤ vaultCapacity`. */
  vaultCapacity: number
  /** FEAT-32. Da config do grupo. `vault.decks.length + 1 ≤ vaultDeckSlots` (a build em uso é um slot). */
  vaultDeckSlots: number
  /** FEAT-32. Da config do grupo. `vault.gold ≤ vaultGoldCapacity`. */
  vaultGoldCapacity: number
  /**
   * FEAT-32. Cartas que o jogador pode pedir no Vasculhar, em ordem de `cardId`. Vazio se a zona não tem `scavenge`.
   * Senão: cartas do `rewardDecks` da Carta de Dimensão para o tipo da zona cuja `scavengeTool` é o `toolKind` de
   * uma ferramenta no `inventory` que vasculha esse tipo de zona. Vem da composição, não do deck atual.
   */
  scavengeTargets: string[]
  /**
   * FEAT-32 (v0.45). Resultado do Vasculhar aceito mais recente deste jogador: a carta pedida e se veio para o `inventory`.
   * `null` na criação e em saves antigos. Cada `scavenge` aceito o substitui; as demais ações não mexem nele.
   */
  lastScavenge: { cardId: string; found: boolean } | null
  /**
   * Ordem fixa: `move`, `recover`, `prepare`, `adjustDeck`, `scavenge`, `useVault`, `endTurn`.
   * FEAT-32, para o membro da vez com `actionPoints ≥ 1`: `scavenge` se `scavengeTargets` não é vazio;
   * `useVault` se a zona atual tem `useVault` em `zoneActions`.
   */
  availableActions: PartyActionType[]
}

interface Vault {
  /** Atributos, equipamentos e itens. **Tudo empilha:** 1 slot por `cardId`, na ordem de chegada; slot que esvazia sai. */
  slots: { cardId: string; quantity: number }[] // quantity ≥ 1
  /** Decks guardados (não incluem a build em uso). Cada um só com cartas `attribute`, em ordem de `cardId`. */
  decks: { cardId: string; copies: number }[][]
  gold: number
}

type PartyAction =
  | MoveAction | EndTurnAction | RecoverAction | AdjustDeckAction | PrepareAction
  | UseVaultAction | ScavengeAction

/** Usar cofre (README 6.4, 12.2). 1 ponto; só numa zona com `useVault`; repetível. Operações aplicadas em ordem. */
interface UseVaultAction {
  type: 'useVault'
  operations: VaultOperation[] // 1 a 50
}

type VaultOperation =
  /** Atributo: sai da `tcgFolder`. Equipamento/item: sai do `inventory` (slots de 1 cópia: os primeiros). Entra em `vault.slots`. */
  | { operation: 'store'; cardId: string; quantity: number }
  /** Sai de `vault.slots`. Atributo → `tcgFolder`; equipamento/item → `inventory` (empilhamento de InventorySlot). */
  | { operation: 'take'; cardId: string; quantity: number }
  /** Bolsa → cofre. */
  | { operation: 'storeGold'; amount: number }
  /** Cofre → bolsa. */
  | { operation: 'takeGold'; amount: number }
  /** Sai de `vault.slots` para o limbo (destruída, README 6.5). */
  | { operation: 'discard'; cardId: string; quantity: number }
  /** Cartas de atributo de `vault.slots` viram um deck guardado novo (no fim de `vault.decks`). Não é validado. */
  | { operation: 'saveDeck'; cards: { cardId: string; copies: number }[] }
  /** O deck volta para `vault.slots`; os decks seguintes sobem uma posição. */
  | { operation: 'unpackDeck'; deckIndex: number }
  /** O deck vira a build; a build atual fica guardada no lugar dele. */
  | { operation: 'swapBuild'; deckIndex: number }
  /** Build nova inteira (como AdjustDeckAction), com as cartas da build + as de atributo de `vault.slots`; a sobra vai para `vault.slots`. */
  | { operation: 'editBuild'; build: { cardId: string; copies: number }[] }
// Com `swapBuild` ou `editBuild` no lote, no fim acontece uma vez o mesmo que no Ajustar deck (README 4.4):
// mão e descarte voltam ao deck, embaralha e compra tantas cartas quantas havia na mão; travas e modificadores recalculados.
// Quantidades, `amount` e `copies`: inteiros ≥ 1. `deckIndex`: inteiro ≥ 0.

/** Vasculhar (README 12.6). 1 ponto; repetível. Achando, a carta vai para o `inventory`; com ou sem achado, o deck é embaralhado e `lastScavenge` é atualizado. */
interface ScavengeAction {
  type: 'scavenge'
  cardId: string // um de `scavengeTargets`
}

/** `details` do erro ACTION_INVALID, motivos acrescentados. */
interface ActionInvalidDetails {
  fields: {
    /** FEAT-32: campos das operações com o índice, ex.: "operations", "operations.0", "operations.2.amount", "operations.1.cards.0.copies". */
    field: string | null
    reason:
      | /* … motivos das FEATs 07 a 10 … */ 'invalidBody' | 'required' | 'notString' | 'unknownAction' | 'unknownKey'
      | 'notArray' | 'invalidItem' | 'notPositiveInteger' | 'duplicateCard' | 'unknownOperation'
      | 'invalidLength'          // FEAT-32: `operations` vazia ou com mais de 50
      | 'notNonNegativeInteger'  // FEAT-32: `deckIndex` não é inteiro ≥ 0
  }[]
}

/** `details` do erro ACTION_NOT_ALLOWED, motivos e campo acrescentados. */
interface ActionNotAllowedDetails {
  reason:
    | /* … motivos das FEATs 07 a 10 … */ 'notConnected' | 'noActionPoints' | 'notInInventory' | 'inventoryFull'
    | 'notOwned' | 'copyLimitExceeded' | 'buildBelowMinimum' | 'tcgFolderFull'
    | 'zoneActionUnavailable' // FEAT-32: a zona atual não tem `useVault` / `scavenge`
    | 'notInTcgFolder'        // FEAT-32: store de atributo sem as cópias na pasta
    | 'notStorable'           // FEAT-32: carta que não existe no catálogo
    | 'notInVault'            // FEAT-32: take/discard/saveDeck sem as unidades no cofre
    | 'vaultFull'             // FEAT-32: não há slot livre no cofre
    | 'notEnoughGold'         // FEAT-32: storeGold acima do ouro da bolsa
    | 'vaultGoldFull'         // FEAT-32: storeGold passaria de `vaultGoldCapacity`
    | 'notEnoughVaultGold'    // FEAT-32: takeGold acima do ouro do cofre
    | 'purseFull'             // FEAT-32: takeGold passaria de `purseCapacity`
    | 'notAttribute'          // FEAT-32: saveDeck com carta que não é de atributo
    | 'deckSlotsFull'         // FEAT-32: saveDeck sem slot de deck livre
    | 'deckNotFound'          // FEAT-32: deckIndex inexistente
    | 'notScavengeable'       // FEAT-32: cardId fora de `scavengeTargets`
  cardId?: string
  /** FEAT-32: só no useVault, índice da operação recusada (a partir de 0). */
  operationIndex?: number
}
```

`CONTENT_INVALID` dos campos novos (editor e boot): `toolKind` fora de `tool`; `scavengeZoneTypes` vazia com `toolKind` ou preenchida sem; tipo de zona desconhecido ou repetido; texto fora de kebab-case; em `rewardDecks.i`: `zoneType` repetido, `cards` vazia, `cardId` repetido ou inexistente, carta de tipo que não entra em deck de recompensas, `copies` inválido; ao publicar, carta citada não publicada. Os `fields[].message` (pt-BR) vêm prontos do backend, como na FEAT-31. Mensagem de `CONTENT_REFERENCED` para deck de recompensas: "Esta carta está no deck de recompensas de uma Carta de Dimensão.".

#### Cenários de validação

Contra a `fixture` com as mudanças desta FEAT, use os valores padrão do laboratório e configure `initialGold: 0` para reproduzir os saldos absolutos do cenário do amuleto.
- `fixture.gray-harbor` (Porto Cinzento, `urban`, cidade inicial) ganha `scavenge`: `zoneActions = ["startEvent", "scavenge", "useVault", "saveRespawnPoint"]`.
- `fixture.pickaxe` ganha `toolKind: "pickaxe"`, `scavengeZoneTypes: ["underground", "mountainous"]`.
- Cartas novas (item): `fixture.fishing-rod` (Vara de Pesca, `tool`, `toolKind: "fishing-rod"`, `scavengeZoneTypes: ["coastal", "fluvial", "lacustrine", "urban"]`), `fixture.silver-fish` (Peixe Prateado, `material`, `scavengeTool: "fishing-rod"`) e `fixture.iron-ore` (Minério de Ferro, `material`, `scavengeTool: "pickaxe"`). As demais cartas ganham os campos novos com `null`/`[]`.
- `fixture.test-dimension` ganha `rewardDecks = [{ "zoneType": "urban", "cards": [{ "cardId": "fixture.silver-fish", "copies": 1 }, { "cardId": "fixture.iron-ore", "copies": 1 }, { "cardId": "fixture.healing-potion", "copies": 2 }] }]`.
- `cardCounts` da `fixture`: `item` passa de 2 para 5 (20 cartas no total).

Seja `G` criado com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }` (build `fixture.endurance-basic` 30 + `fixture.strength-basic` 30) e posto em sessão, `M` o membro e `/grants` a rota de doação (FEAT-10). `F` = `fixture.fishing-rod`, `K` = `fixture.pickaxe`, `S` = `fixture.silver-fish`, `I` = `fixture.iron-ore`, `P` = `fixture.healing-potion`, `STR` = `fixture.strength-basic`.

- Quando `POST /parties`, então `player` traz `vault = { "slots": [], "decks": [], "gold": 0 }`, `vaultCapacity: 30`, `vaultDeckSlots: 10`, `vaultGoldCapacity: 2000`, `scavengeTargets: []`, `lastScavenge: null` e `availableActions = ["move", "recover", "adjustDeck", "useVault", "endTurn"]`.
- Com `K` doado: `scavengeTargets` continua `[]` (a picareta não vasculha `urban`). Com `F` doado: `scavengeTargets = ["fixture.silver-fish"]` e `availableActions` com `scavenge` antes de `useVault`.
- Quando `{ "type": "scavenge", "cardId": S }`, então `200` com `S` no fim do `inventory`, `lastScavenge = { "cardId": S, "found": true }` e `actionPoints: 2`; um segundo `scavenge` de `S` → `200`, `actionPoints: 1`, o `inventory` sem outro `S` e `lastScavenge = { "cardId": S, "found": false }` (nada achado). `{ "type": "scavenge", "cardId": I }` → `409` `ACTION_NOT_ALLOWED` `{ "reason": "notScavengeable" }` e `lastScavenge` sem mudança.
- Com o inventário cheio (10 slots, nenhum de `S`) num grupo novo com `F`, `scavenge` de `S` → `409` `{ "reason": "inventoryFull" }` e `actionPoints` sem mudança.
- Com `P` ×3 e `gold: 100` (doações), quando `{ "type": "useVault", "operations": [{ "operation": "store", "cardId": P, "quantity": 2 }, { "operation": "storeGold", "amount": 60 }, { "operation": "discard", "cardId": P, "quantity": 1 }] }`, então `200` com `inventory` com `P` ×1, `vault = { "slots": [{ "cardId": P, "quantity": 1 }], "decks": [], "gold": 60 }`, `gold: 40` e `actionPoints: 2`.
- Em seguida, `{ "type": "useVault", "operations": [{ "operation": "takeGold", "amount": 10 }, { "operation": "take", "cardId": P, "quantity": 5 }] }` → `409` `{ "reason": "notInVault", "operationIndex": 1 }` e nada muda (`gold` continua 40).
- Com `gold: 300` e `vault.gold: 60`, `takeGold` 1 → `409` `{ "reason": "purseFull", "operationIndex": 0 }`.
- Com `STR` ×4 na pasta (doação), quando `useVault` com `[{ "operation": "store", "cardId": STR, "quantity": 4 }, { "operation": "editBuild", "build": [{ "cardId": "fixture.endurance-basic", "copies": 30 }, { "cardId": STR, "copies": 32 }] }]`, então `200` com `buildSize: 62`, `tcgFolder: []`, `vault.slots` com `STR` ×2, 7 cartas na mão e `actionPoints − 1`.
- Em seguida, `useVault` com `[{ "operation": "saveDeck", "cards": [{ "cardId": STR, "copies": 2 }] }]` → `200` com `vault.decks = [[{ "cardId": STR, "copies": 2 }]]`; `[{ "operation": "swapBuild", "deckIndex": 0 }]` → `409` `{ "reason": "buildBelowMinimum", "operationIndex": 0 }`; `[{ "operation": "unpackDeck", "deckIndex": 3 }]` → `409` `{ "reason": "deckNotFound", "operationIndex": 0 }`.
- Quando `{ "type": "useVault", "operations": [] }`, então `400` `ACTION_INVALID` com `fields = [{ "field": "operations", "reason": "invalidLength" }]`; `[{ "operation": "store", "cardId": P, "quantity": 0 }]` → `fields = [{ "field": "operations.0.quantity", "reason": "notPositiveInteger" }]`; `[{ "operation": "pack" }]` → `fields = [{ "field": "operations.0.operation", "reason": "unknownOperation" }]`.
- Depois de um `move` para fora de Porto Cinzento, `useVault` e `scavenge` → `409` `{ "reason": "zoneActionUnavailable" }` e nenhum dos dois em `availableActions`.
- Quando `DELETE /lab/content/cards/fixture.silver-fish` (FEAT-31) **sem nenhum grupo**, então `409` `CONTENT_REFERENCED` (está no `rewardDecks`; com um grupo vivo, ela está no deck de recompensas dele e a resposta é `CONTENT_IN_USE`, que vem antes, v0.47); com `P` no cofre de `G`, `DELETE` de `P` → `409` `CONTENT_IN_USE`.

Só nos e2e do backend: ordem exata dos decks de recompensas (sorteio), saves antigos, `deckSlotsFull`, `vaultFull` e `vaultGoldFull` com capacidades baixas no laboratório, e a validação completa dos campos novos no editor.

### FEAT-11 — Efeitos e status — `validado`

Regras: README 13 (as quatro partes; tabela gatilho × custo; "Usar um recurso"; momentos de uso; o que um efeito pode citar), 13.1 a 13.4 (variações), 13.6 (buff, debuff, marcação, remover), 5.2 (consumível usado vai para o limbo), 6.5, 7.3 (teto do Vigor; requisito de Pico desliga efeitos), 7.4 (pipeline, etapas 1, 3 e 5) e 12.2 (Preparar, parte b). O catálogo de variações foi validado pelo autor (README III.3).

**Fora desta FEAT:** executar gatilhos (13.1), efeitos de zona, de dimensão e de cartas de atributo aprimoradas; custos e ativações que dependem de combate, evento, dado ou outro jogador (cada FEAT que traz o momento os executa: 12, 13, 14, 15…); habilidades, requisitos e coisa boa/ruim de evento, refino e encantamento continuam `RuleText` (FEATs 12, 13 e 17); ordem de resolução de 13.5; Exaustão no pipeline (FEAT-13).

**Decisões que o frontend precisa saber:**
- **Efeito estruturado + texto.** Cada efeito traz `text` (pt-BR, pronto para exibir) e as quatro partes tipadas. Para mostrar a carta, o frontend usa só `text` (e `mark`/`polarity`). As partes servem ao formulário do editor e a quem precisar ler o efeito; o frontend nunca calcula nada a partir delas.
- **`kind` em vez de `type` dentro do efeito** (exceção registrada a §1.2): o objeto da carta já usa `type`, e as quatro partes são uniões discriminadas por `kind`. Tudo o mais segue §1.2.
- **Modelado não é executado.** Toda variação do catálogo pode aparecer numa carta; o que esta FEAT não executa é exibido normalmente, mas não aparece em `activatableEffects` e o `activate` recusa com `notActivatableYet`.
- **O que dá para ativar vem pronto** em `activatableEffects` (já conferidos posse, Pico, se o efeito é ativável e se o custo cabe). **v0.50 (pedido do FE):** cada item traz `handPayment` pronto: `null` quando não há cartas da mão a escolher (omita `payment`); senão, quantas cartas escolher e a instrução em pt-BR. O frontend não lê `cost[]` para decidir isso.
- **Status com texto (v0.50, pedido do FE):** `PlayerStatus.text` é a cópia do `text` do efeito no momento da ativação; a tela mostra esse texto, não o da carta (que pode ter sido editada).
- **Ativar é gratuito** (Preparar, B K2): não gasta ponto de ação, vale com 0 pontos, só o jogador da vez, repetível.
- **Doar vida até 0 não nocauteia** nesta FEAT (o nocaute é da FEAT-14).
- **Parâmetros sempre presentes:** parâmetro opcional de lista vem `[]` quando não usado; opcional escalar vem `null`; os que têm padrão vêm com o padrão.

**Mudanças em outras seções:**
- **FEAT-04 (`validado`):** `effects` de `ZoneCard`, `AttributeCard`, `EquipmentCard`, `ItemCard` e `DimensionCard` trocam `RuleText` por `Effect` (zona e dimensão: `ZoneEffect`, com `polarity`). `DimensionCard.effects` **ganha `polarity`**. `RuleText` continua para habilidades, eventos, refino e encantamento. A `fixture` muda (abaixo).
- **FEAT-06/07/08/09/10/32 (`validado`):** `PlayerState` ganha `statuses` e `activatableEffects`; `effectiveModifiers` passa a somar passivos e status; `PrepareAction` ganha `activate`; `availableActions` passa a ter `prepare` também quando `activatableEffects` não é vazio; motivos novos em `ActionInvalidDetails` e `ActionNotAllowedDetails`. Saves de antes desta versão continuam: são lidos com `statuses: []`.
- **FEAT-31 (`validado`):** `CardInput` e `EditorCard` usam `Effect`/`ZoneEffect`; as regras de efeito viram problemas de `CONTENT_INVALID` (abaixo) ao salvar, publicar e importar.

#### Endpoints

| Método | Rota | Corpo | Sucesso | Erros |
|---|---|---|---|---|
| POST | `/parties/:partyId/actions` (FEAT-07) | `PrepareAction` (`activate`) | `200` `Party` | os da FEAT-07 |
| GET | `/catalog/*` (FEAT-04), `/lab/content/*` (FEAT-31) | — | formato novo de `effects` | sem mudança |

Ordem das conferências do `activate`: 404 → pedido malformado (400) → sem sessão (409 `PARTY_SESSION_NOT_ACTIVE`) → `notOwned` → `peakRequirementNotMet` → `equipmentNotInUse` → `effectNotFound` → `notActivatable` → `notActivatableYet` → custo, na ordem de `cost` (`notEnoughGold`, `notEnoughVigor`, `notEnoughLife`, `notEnoughPeak`, `paymentInvalid`, `minimumNotMet`). Se a mesma carta está em uso e no inventário, vale a que está em uso. Não existe `noActionPoints` (gratuita).

#### Tipos

```ts
// ---------- Efeito (cartas) ----------

/** README 13. `text`: pt-BR, não vazio. */
interface Effect {
  text: string
  /** `null` = sem gatilho. */
  trigger: Trigger | null
  /** Vazio = sem custo. Pago na ordem. */
  cost: Cost[]
  /** Pelo menos 1. Aplicadas na ordem. */
  activation: Activation[]
  duration: Duration
  /** README 13.6. `null` só com `duration.kind: "immediate"`; com outra duração, obrigatório em atributo, equipamento e item. */
  mark: 'buff' | 'debuff' | null
}

/** Efeitos de zona e de dimensão: `polarity` no lugar de `mark` (README 13.6). */
type ZoneEffect = Omit<Effect, 'mark'> & { polarity: 'positive' | 'negative' }

type Comparison = 'eq' | 'lt' | 'lte' | 'gt' | 'gte'
type EventPhase = 'anticipation' | 'encounter' | 'success' | 'setback'

/** Quantidade de um custo (README 13.2): número fixo (≥ 0) ou fórmula. Metades arredondam para cima. */
type Quantity = number | {
  base:
    | 'equipmentInUseCount' | 'equipmentInInventoryCount' | 'resourcesInInventoryCount'
    | 'relicsAndDocumentsInInventoryCount' | 'attributeDiscardCount' | 'halfHealth' | 'halfGold'
    | 'halfVigor' | 'allVigor' | 'highestModifier' | 'lowestModifier' | 'perEnemy'
  multiplier: number // ≥ 1 (padrão 1)
  minimum: number    // ≥ 0 (padrão 0); "mín. N": se o valor não alcança, não dá para ativar
}

/** Exigência de cartas da mão (custo `discardFromHand` e ativação `discardHandCards`). */
interface HandRequirement {
  /** 1 a 9 itens. `attribute: "any"` = carta qualquer. `count` ≥ 1. */
  requirements: { attribute: Attribute | 'any'; count: number }[]
  excludeAttributes: Attribute[]
  constraint: 'none' | 'distinct' | 'same'
  /** `true`: o backend sorteia as cartas; o jogador não escolhe. */
  random: boolean
}

interface EquipmentSelection {
  slots: EquipmentSlot[]
  excludeSlots: EquipmentSlot[]
  count: number // 1 a 8
  random: boolean
}

interface ResourceOffer {
  /** `resource`: 'item' | 'equipment' | 'any' | ItemCategory | 'tag:<texto>'. Pelo menos 1 item. */
  requirements: { resource: string; count: number }[]
  constraint: 'none' | 'distinct' | 'same'
  /** 'item' | 'equipment' | ItemCategory | EquipmentSlot | 'tag:<texto>'. */
  exclude: string[]
}

interface ModifierComparison {
  left: Modifier[] // 1 a 7, somados
  op: Comparison
  /** Exatamente um de `right` (soma) e `value` (≥ 0) não é nulo. */
  right: Modifier[] | null
  value: number | null
}

// Faixas: "≥ N" e "a..b" são inteiros. Listas com faixa [a..b] não têm repetição.

/** README 13.1. Nenhum gatilho é executado na FEAT-11. */
type Trigger =
  // zona
  | { kind: 'onEnterThisZone' }
  | { kind: 'onEnterZoneTitle'; zoneTitle: string }
  | { kind: 'onEnterZoneFilter'; zoneTypes: ZoneType[]; excludeZoneTypes: ZoneType[]; locations: string[]; excludeLocations: string[] } // pelo menos 1 lista não vazia
  // ação de zona e missões
  | { kind: 'onZoneActionUsed'; action: ZoneAction; times: number; consecutive: boolean }
  | { kind: 'onZoneActionSkipped'; action: ZoneAction; zones: number }
  | { kind: 'whileZoneActionCountBelow'; action: ZoneAction; max: number }
  | { kind: 'onQuestCompleted' }
  | { kind: 'onZoneQuestsCompleted' }
  | { kind: 'onQuestCountReached'; count: number; perZone: boolean }
  | { kind: 'onQuestAbandoned' }
  // evento aleatório
  | { kind: 'onEventPhase'; phases: EventPhase[]; exclude: boolean }
  // evento de combate
  | { kind: 'onEnemyDefeated'; count: number; distinct: boolean }
  | { kind: 'onCombatFleeAttempt' }
  // habilidade
  | { kind: 'onAbilityUsed'; slots: EquipmentSlot[]; excludeSlots: EquipmentSlot[]; tags: string[]; cardId: string | null } // pelo menos 1 filtro
  // recurso, inventário, efeito
  | { kind: 'onResourceEffectActivated'; source: 'any' | 'inventory' | 'equipment'; count: number; distinct: boolean }
  | { kind: 'whileResourceActivationCountBelow'; max: number; distinct: boolean }
  | { kind: 'whileInventoryResourceCount'; count: number; op: Comparison; distinct: boolean }
  | { kind: 'whileEffectUseCount'; source: 'any' | 'inventory' | 'equipment'; slots: EquipmentSlot[]; excludeSlots: EquipmentSlot[]; itemCategories: ItemCategory[]; count: number; op: Comparison; distinct: boolean }
  // classe/especialização
  | { kind: 'whileClassIs'; classes: PlayerClass[]; mode: 'anyOf' | 'allOf' }
  | { kind: 'whileSpecializationOf'; classes: PlayerClass[] }
  | { kind: 'whilePrimaryClassCount'; min: number; max: number | null }
  | { kind: 'whileSpecializationCount'; min: number; max: number | null }
  // modificador
  | { kind: 'whileHighestModifier'; modifiers: Modifier[] }
  | { kind: 'whileLowestModifier'; modifiers: Modifier[] }
  | ({ kind: 'whileModifierComparison' } & ModifierComparison)
  // atributo e jogador
  | { kind: 'whileHandAttributeCount'; attributes: Attribute[]; mode: 'each' | 'any'; count: number; op: Comparison }
  | { kind: 'whileHandDistinctAttributes'; count: number; op: Comparison }
  | { kind: 'whileHandCount'; count: number; op: Comparison }
  | { kind: 'whileAttributeDiscardCount'; count: number; op: Comparison }
  | { kind: 'whileAttributeDeckCount'; count: number; op: Comparison }
  | { kind: 'whileHealth'; value: number; op: Comparison }
  | { kind: 'whileGold'; value: number; op: Comparison }
  // energia
  | { kind: 'whileVigorRatio'; percent: number; op: Comparison } // 0..100 do Pico
  | { kind: 'onVigorReached'; value: number }
  | { kind: 'whilePeak'; value: number; op: Comparison }
  | { kind: 'onVigorSpent'; amount: number }
  | { kind: 'onPeakLost' }
  // elemento
  | { kind: 'onElementAbilityUsed'; element: Element }
  | { kind: 'onElementalAdvantageHit' }
  | { kind: 'onElementDamageTaken'; element: Element | null } // null = qualquer elemento
  | { kind: 'whileUsedAbilitiesSameElement' }
  | { kind: 'onEngageEnemyElement'; element: Element }
  // inimigo
  | { kind: 'onEngageEnemyType'; enemyTypes: EnemyType[] }
  | { kind: 'onEnemyCategoryDefeated'; category: EnemyCategory }
  | { kind: 'whileEnemyCount'; count: number; op: Comparison }
  | { kind: 'onAttackedByEnemyBehavior'; behavior: EnemyBehavior }

/** README 13.2 e 13 ("Usar um recurso"). Executados na FEAT-11: consumeSelf, discardFromHand, donateLife, payGold, spendVigor, reducePeak. */
type Cost =
  | { kind: 'consumeSelf' } // só em item; obrigatório em todo efeito de item `consumable`
  | ({ kind: 'discardFromHand' } & HandRequirement)
  | { kind: 'discardHandDownTo'; leave: number; minimum: number }
  | { kind: 'discardWholeHand'; minimum: number }
  | { kind: 'donateLife'; amount: Quantity }
  | { kind: 'payGold'; amount: Quantity }
  | ({ kind: 'abandonEquipment' } & EquipmentSelection)
  | ({ kind: 'offerResources' } & ResourceOffer)
  | { kind: 'manipulateAttributeCards'; mode: 'millTop' | 'millBottom' | 'reshuffleDiscard' | 'reshuffleHand' | 'handToTop' | 'handToBottom'; count: number; minimum: number | null }
  | { kind: 'spendVigor'; amount: Quantity }
  /** Exatamente um de `amount` (≥ 1) e `percent` (1..100) não é nulo. */
  | { kind: 'reducePeak'; amount: number | null; percent: number | null }

/** README 13.3 e 13.6. Executadas na FEAT-11: gainGold, loseGold, heal, loseLife, gainPeak, restoreVigor,
 *  modifierFlat e modifierPercent (só com duração ≠ immediate), drawCards, removeDebuffs e removeBuffs (só `self`).
 *  searchAttribute: só no formato do aditivo da FEAT-57. */
type Activation =
  // matemática
  | { kind: 'gainGold'; amount: number }
  | { kind: 'loseGold'; amount: number }
  | { kind: 'heal'; amount: number }
  | { kind: 'loseLife'; amount: number | 'halfHealth' }
  | { kind: 'gainPeak'; amount: number }
  | { kind: 'restoreVigor'; amount: number }
  | { kind: 'modifierFlat'; changes: { modifier: Modifier; amount: number }[] }    // 1 a 7; negativo reduz
  | { kind: 'modifierPercent'; changes: { modifier: Modifier; percent: number }[] } // 1 a 7; negativo reduz
  | { kind: 'zeroModifiers'; modifiers: Modifier[] }
  | { kind: 'attributeValueMultiplier'; attribute: Attribute; factor: number } // ≥ 2
  | { kind: 'effectDamage'; amount: number }
  | { kind: 'enemyModifierFlat'; changes: { modifier: Modifier; amount: number }[] }
  | { kind: 'gainBaseHealth'; amount: number }
  // cartas
  | { kind: 'drawCards'; count: number }
  | ({ kind: 'discardHandCards' } & HandRequirement)
  | { kind: 'returnDiscardToDeckTop'; count: number }
  | { kind: 'millDeck'; count: number; from: 'top' | 'bottom' }
  | { kind: 'searchAttribute'; attribute: Attribute; count: number; source: 'deck' | 'discardPile'; shuffle: boolean }
  | { kind: 'handToDeckTop'; count: number }
  // efeito e habilidade
  | { kind: 'nullifyEffects'; target: 'equipment' | 'item' | 'attributeCard'; slots: EquipmentSlot[]; itemCategories: ItemCategory[] }
  | { kind: 'nullifyAbilities'; slots: EquipmentSlot[]; tags: string[] } // pelo menos 1 filtro
  // regra
  | { kind: 'keepPeakOnKnockout' }
  | { kind: 'actionPointsOverride'; value: number }
  | { kind: 'actionPointsBonus'; amount: number }
  | { kind: 'moveDistanceBonus'; zones: number } // ≥ 2
  | { kind: 'recoverHealPercentOverride'; percent: number } // 1..100
  | { kind: 'skipEventBackfire' }
  | { kind: 'handLimit'; max: number }
  | { kind: 'fleeTargetOverride'; value: number }
  | { kind: 'fleeTargetModifier'; amount: number | 'minusHandCount' }
  | { kind: 'marketShowcaseModifier'; mode: 'add' | 'set'; value: number }
  // dados
  | { kind: 'diceChooseResult' }
  | { kind: 'diceResultModifier'; amount: number | 'minusHandCount' }
  // recursos
  | { kind: 'breakEquipment'; slots: EquipmentSlot[] } // só inimigos (README 17.5)
  | ({ kind: 'abandonOwnEquipment' } & EquipmentSelection)
  | { kind: 'repairEquipment'; target: 'self' | 'allyInZone' }
  | ({ kind: 'offerResourcesAsEffect' } & ResourceOffer)
  // elemento
  | { kind: 'changeNextAbilityElement'; element: Element }
  | { kind: 'grantElementToAbility'; element: Element }
  | { kind: 'removeEnemyElement' }
  | { kind: 'ignoreElementalDisadvantage' }
  | { kind: 'elementalAdvantageOverride'; percent: number }
  | { kind: 'invertElementalRelations' }
  | { kind: 'elementResistance'; element: Element }
  | { kind: 'elementImmunity'; element: Element }
  | { kind: 'elementVulnerability'; element: Element }
  | { kind: 'elementVigorCostModifier'; element: Element; percent: number }
  // combate e movimento
  | { kind: 'defeatEnemy' }
  | { kind: 'extraAttack'; count: number }
  | { kind: 'skipEnemyTurn'; count: number }
  | { kind: 'swapCombatOrder' }
  | { kind: 'reviveAlly'; healthPercent: number } // 1..100
  | { kind: 'teleportToRespawn' }
  | { kind: 'moveToZoneOfType'; zoneType: ZoneType | 'sameAsCurrent' }
  // remover status (13.6)
  | { kind: 'removeDebuffs'; target: 'self' | 'allyInZone' | 'enemy' }
  | { kind: 'removeBuffs'; target: 'self' | 'allyInZone' | 'enemy' }

/** README 13.4 e 13 (tabela). Executadas na FEAT-11: immediate, whileSourceActive (passivo de equipamento), infinite,
 *  untilEndOfTurn, untilStartOfNextTurn, forOwnTurns, untilEndOfRound, forRounds, untilLeaveZone, untilPartyEnd. */
type Duration =
  | { kind: 'immediate' }
  | { kind: 'whileSourceActive' }
  | { kind: 'infinite' }
  | { kind: 'untilThisCardDiscarded' }
  | { kind: 'untilCardDiscarded'; cardId: string }
  | { kind: 'untilHandCount'; count: number; op: Comparison }
  | { kind: 'untilResourcesInLimbo'; count: number }
  | { kind: 'untilEndOfTurn' }
  | { kind: 'untilStartOfNextTurn' }
  | { kind: 'forOwnTurns'; turns: number }
  | { kind: 'untilEndOfNextPlayerTurn' }
  | { kind: 'untilEndOfRound' }
  | { kind: 'forRounds'; rounds: number }
  | { kind: 'untilStartOfNextRound' }
  | { kind: 'whileInThisZone' }
  | { kind: 'untilLeaveZone' }
  | { kind: 'untilEnterZoneType'; zoneTypes: ZoneType[] }
  | { kind: 'forZonesPassed'; count: number }
  | { kind: 'untilEventEnd' }
  | { kind: 'forEvents'; count: number }
  | { kind: 'untilEventSuccess' }
  | { kind: 'untilEventFailure' }
  | { kind: 'untilNextCombatEnd' }
  | { kind: 'forCombats'; count: number }
  | { kind: 'untilCombatWon' }
  | { kind: 'untilEventPhaseEnd'; phase: EventPhase }
  | { kind: 'duringEventPhases'; phases: EventPhase[] }
  | { kind: 'untilZoneActionUsed'; action: ZoneAction; count: number }
  | { kind: 'forZoneActions'; count: number }
  | { kind: 'untilOwnCombatTurnEnd' }
  | { kind: 'forOwnCombatTurns'; turns: number }
  | { kind: 'forCombatCycles'; cycles: number }
  | { kind: 'untilDamageTaken' }
  | { kind: 'untilAttackMade' }
  | { kind: 'untilAttackMissed' }
  | { kind: 'untilAbilityUsed'; element: Element | null }
  | { kind: 'forAbilitiesUsed'; count: number }
  | { kind: 'whileAbilityActive'; cardId: string | null } // null = a carta que usou a habilidade (aditivo FEAT-43, v1.112)
  | { kind: 'untilOtherResourceEffectActivated' }
  | { kind: 'untilAnyEffectNullified' }
  | { kind: 'whileEffectActive'; cardId: string; effectIndex: number }
  | { kind: 'whileAttributeInHand'; attribute: Attribute; count: number }
  | { kind: 'untilAttributeDiscarded'; attribute: Attribute }
  | { kind: 'untilAttributeInDiscard'; attribute: Attribute; count: number }
  | { kind: 'untilKnockout' }
  | { kind: 'whileHealthThreshold'; value: number; op: Comparison }
  | { kind: 'untilHandEmpty' }
  | { kind: 'untilGoldSpent'; amount: number }
  | { kind: 'whileResourceInInventory'; cardId: string }
  | { kind: 'untilInventoryFull' }
  | { kind: 'untilResourceOffered' }
  | { kind: 'whileHighestModifierIs'; modifiers: Modifier[] }
  | { kind: 'untilVigorBelow'; value: number }
  | ({ kind: 'whileModifierComparison' } & ModifierComparison)
  | { kind: 'whileHasClass'; classes: PlayerClass[] }
  | { kind: 'untilSpecializationGained' }
  | { kind: 'whileSinglePrimaryClass' }
  | { kind: 'untilPartyEnd' }
  | { kind: 'untilLeaveDimension' }

// ---------- Cartas (altera FEAT-04/06) ----------
interface ZoneCard      { /* … */ effects: ZoneEffect[] }
interface DimensionCard { /* … */ effects: ZoneEffect[] } // ganha `polarity`
interface AttributeCard { /* … */ effects: Effect[] }     // vazio em basic/synergy; ≥ 1 em enhanced
interface EquipmentCard { /* … */ effects: Effect[] }
interface ItemCard      { /* … */ effects: Effect[] }

// ---------- Estado do jogador (altera FEAT-06 a 32) ----------
interface PlayerState {
  // … campos das FEATs 06 a 32 …
  /**
   * FEAT-11. Pipeline de README 7.4, para cada modificador m:
   * ⌊max(0, (modifiers[m] + equipamentos que funcionam + `modifierFlat`) × (100 + peak) ÷ 100 × max(0, 100 + soma dos `modifierPercent`) ÷ 100)⌋.
   * Entram os passivos de equipamento em uso que funciona (sem gatilho, sem custo, `whileSourceActive`) e os `statuses`.
   */
  effectiveModifiers: Record<Modifier, number>
  /** FEAT-11. Status ativos, na ordem em que foram aplicados. Começa `[]`. */
  statuses: PlayerStatus[]
  /**
   * FEAT-11. Efeitos que o jogador pode ativar agora (Preparar, parte b): primeiro os do `inventory` (na ordem dos slots),
   * depois os dos equipamentos em uso (na ordem das 8 categorias de EquipmentSlot). Já conferidos: posse, Pico, efeito
   * ativável e executado nesta FEAT, e custo que cabe (há cartas na mão que atendem `discardFromHand`, sem olhar a escolha).
   * `[]` para quem não é o membro da vez.
   */
  activatableEffects: ActivatableEffect[]
  /**
   * Ordem fixa sem mudança (FEAT-32). `prepare` entra também quando `activatableEffects` não é vazio.
   */
  availableActions: PartyActionType[]
}

interface ActivatableEffect {
  cardId: string
  effectIndex: number
  source: 'inventory' | 'equipment'
  /**
   * v0.50. Escolha de cartas da mão que o `activate` pede (custos `discardFromHand` sem `random`, somados).
   * `null` = não há escolha: omita `payment`. Senão, `count` (≥ 1) é o total de ids a enviar em `payment.handCards`
   * e `text` a instrução pt-BR pronta (ex.: "Escolha 1 carta de Força."). A validação da escolha é do backend (`paymentInvalid`).
   */
  handPayment: { count: number; text: string } | null
}

/** README 13.4/13.6. Cópia do efeito no momento da ativação: editar a carta depois não muda o status. */
interface PlayerStatus {
  statusId: string
  /** Só para exibir a origem. */
  sourceCardId: string
  effectIndex: number
  /** v0.50. Cópia do `text` do efeito no momento da ativação (pt-BR, para exibir). */
  text: string
  mark: 'buff' | 'debuff'
  activation: Activation[]
  duration: Duration
  /** Vezes/rodadas que faltam (`forOwnTurns`, `forRounds`); `null` nas durações sem contagem. */
  remaining: number | null
}

// ---------- Ação (altera FEAT-10) ----------
type PrepareAction =
  | { type: 'prepare'; operation: 'equip'; cardId: string }
  | { type: 'prepare'; operation: 'unequip'; slot: EquipmentSlot }
  /**
   * FEAT-11. Ativa o efeito `effectIndex` (a partir de 0) da carta `cardId` do inventário ou em uso.
   * Paga o custo na ordem, aplica cada ativação em ordem e, se a duração não é `immediate`, cria um status.
   * Item `consumable`: 1 unidade do slot vai para o limbo. Gratuita; repetível.
   * `payment.handCards`: ids das cartas da mão escolhidas para os `discardFromHand` sem `random`, na ordem dos custos
   * (repita o id para cada cópia). Vão para a pilha de descarte. Omita `payment` quando `handPayment` é `null`.
   */
  | { type: 'prepare'; operation: 'activate'; cardId: string; effectIndex: number; payment?: { handCards: string[] } }

/** `details` do erro ACTION_INVALID, motivos acrescentados. */
interface ActionInvalidDetails {
  fields: {
    field: string | null // FEAT-11: "cardId", "effectIndex", "payment", "payment.handCards", "payment.handCards.0"
    reason:
      | /* … motivos das FEATs 07 a 32 … */ 'required' | 'notString' | 'unknownKey' | 'notArray' | 'invalidItem'
      | 'unknownOperation' | 'notNonNegativeInteger'
      | 'notObject' // FEAT-11: `payment` não é objeto
  }[]
}

/** `details` do erro ACTION_NOT_ALLOWED, motivos acrescentados. */
interface ActionNotAllowedDetails {
  reason:
    | /* … motivos das FEATs 07 a 32 … */ 'notOwned' | 'peakRequirementNotMet' | 'notEnoughGold'
    | 'equipmentNotInUse' // FEAT-11: equipamento no inventário (só funciona em uso, README 5.1)
    | 'effectNotFound'    // FEAT-11: `effectIndex` inexistente na carta
    | 'notActivatable'    // FEAT-11: efeito com gatilho, ou passivo (sem custo) — README 13, tabela
    | 'notActivatableYet' // FEAT-11: custo, ativação ou duração que esta FEAT ainda não executa
    | 'notEnoughVigor'    // FEAT-11
    | 'notEnoughLife'     // FEAT-11: doar mais vida do que tem
    | 'notEnoughPeak'     // FEAT-11
    | 'paymentInvalid'    // FEAT-11: `handCards` ausente quando há escolha, presente sem escolha, carta que não está na mão, quantidade ou atributo diferentes do pedido
    | 'attributeNotInDiscard' // Busca sem carta compatível no descarte
    | 'minimumNotMet'     // FEAT-11: "mín. N" não alcançado (README 13.2)
  cardId?: string // `notOwned` e, quando houver, `paymentInvalid`
}
```

Ativar recusado não grava nada. `notOwned` também vale para o `activate` (carta fora do inventário e do equipamento em uso).

`CONTENT_INVALID` (editor ao salvar, publicar e importar; boot), `path` no campo (ex.: `effects.0.activation.1.amount`), texto pt-BR pronto como na FEAT-31: `kind` desconhecido ou parâmetro fora da faixa; `activation` vazia; `text` vazio; `duration` `immediate` com `mark`, ou outra duração sem `mark` em atributo, equipamento ou item; efeito passivo em item `consumable`; efeito de item `consumable` sem o custo `consumeSelf`, ou `consumeSelf` fora de item; citação fora do que README 13 permite; ao publicar, carta ou título de zona citado que não existe. Ex.: poção com `cost: []` → `path` `effects.0.cost`, "Consumível precisa ter o custo de usar a própria carta.".

#### Cenários de validação

Contra a `fixture` com as mudanças desta FEAT, laboratório no padrão:
- Todos os efeitos passam ao formato novo com o mesmo `text`. `fixture.healing-potion` (`P`): `effects = [{ "text": "Recupera 5 de vida.", "trigger": null, "cost": [{ "kind": "consumeSelf" }], "activation": [{ "kind": "heal", "amount": 5 }], "duration": { "kind": "immediate" }, "mark": null }]`.
- `fixture.pickaxe` e `fixture.fishing-rod` ficam com `effects: []` ("Permite minerar/pescar" já é dito por `toolKind`, FEAT-32).
- Cartas novas: `fixture.strength-tonic` (`T`, Tônico de Força, item `consumable`): "+3 de Ataque durante 2 vezes suas." = custo `consumeSelf`, `modifierFlat` `[{ attack, 3 }]`, `forOwnTurns` 2, `buff`. `fixture.guardian-armor` (`A`, Armadura do Guardião, `torso`, +10 de Defesa, sem requisito de Pico): passivo "+20% de Defesa enquanto estiver em uso." = sem gatilho e custo, `modifierPercent` `[{ defense, 20 }]`, `whileSourceActive`, `buff`. `fixture.focus-amulet` (`U`, Amuleto do Foco, `accessory`, +1 de Esquiva) com 3 efeitos imediatos: 0 "Gaste 5 de Vigor: ganhe 10 moedas de ouro." (`spendVigor` 5 → `gainGold` 10); 1 "Doe 5 de vida: restaure 5 de Vigor." (`donateLife` 5 → `restoreVigor` 5); 2 "Pague um de Força: compre 2 cartas." (`discardFromHand` `[{ strength, 1 }]` → `drawCards` 2). `fixture.lucky-coin` (`C`, Moeda da Sorte, item `treasure`): "Pague 5 moedas: some 3 ao resultado do dado até o fim do evento." (`payGold` 5 → `diceResultModifier` 3, `untilEventEnd`, `buff`; não executado nesta FEAT).
- `cardCounts` da `fixture`: `equipment` +2, `item` +2 (24 cartas no total).

Seja `G` criado com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }` e posto em sessão (vida 22/22, Pico 10, Vigor 10, ouro 0), `M` o membro e `/grants` a doação (FEAT-10).

- Quando `POST /parties`, então `player` traz `statuses: []` e `activatableEffects: []`.
- Quando `GET /catalog/cards/fixture.healing-potion`, então `effects` como acima.
- Com `P` ×2 doado, então `activatableEffects = [{ "cardId": P, "effectIndex": 0, "source": "inventory", "handPayment": null }]` e `prepare` em `availableActions`.
- Com `U` doado e equipado, `activatableEffects` traz `U` 0, 1 e 2 com `source: "equipment"` (2 só se houver Força na mão); `U` 0 e 1 com `handPayment: null`, `U` 2 com `handPayment = { "count": 1, "text": <instrução pt-BR> }`. Quando `{ "type": "prepare", "operation": "activate", "cardId": U, "effectIndex": 0 }`, então `200` com `vigor: 5`, `gold: 10` e `turn.actionPoints: 3`; de novo → `vigor: 0`, `gold: 20`, e `U` 0 sai de `activatableEffects`; uma terceira → `409` `ACTION_NOT_ALLOWED` `{ "reason": "notEnoughVigor" }` e nada muda.
- Em seguida, `activate` `U` 1 → `200` com `health: 17`, `vigor: 5`. Depois `activate` `P` 0 → `200` com `health: 22` e `P` com `quantity: 1`; de novo (vida cheia) → `200`, `health: 22` e `P` fora do `inventory`.
- Com uma Força na mão (id `fixture.strength-basic`), `activate` `U` 2 com `"payment": { "handCards": ["fixture.strength-basic"] }` → `200`: a mão perde essa carta e ganha 2, `attributeDiscardPileCount` +1, `attributeDeckCount` −2. Sem `payment` → `409` `{ "reason": "paymentInvalid" }`; com `["fixture.endurance-basic"]` → `409` `{ "reason": "paymentInvalid", "cardId": "fixture.endurance-basic" }`.
- Com `T` doado, `activate` `T` 0 → `200` com `effectiveModifiers.attack: 9`, `T` fora do `inventory` e `statuses = [{ "statusId": <id>, "sourceCardId": T, "effectIndex": 0, "text": "+3 de Ataque durante 2 vezes suas.", "mark": "buff", "activation": [{ "kind": "modifierFlat", "changes": [{ "modifier": "attack", "amount": 3 }] }], "duration": { "kind": "forOwnTurns", "turns": 2 }, "remaining": 2 }]`. `endTurn` → `remaining: 1`, `attack: 9`; `endTurn` de novo → `statuses: []`, `attack: 6`.
- Com `A` equipado, `effectiveModifiers.defense: 19` (⌊15 × 1,10 × 1,20⌋) e nenhum efeito de `A` em `activatableEffects`; `activate` `A` 0 → `409` `{ "reason": "notActivatable" }`.
- Com `C` doado, `C` não aparece em `activatableEffects`; `activate` `C` 0 → `409` `{ "reason": "notActivatableYet" }`.
- Com `U` no inventário (não equipado), `activate` `U` 0 → `409` `{ "reason": "equipmentNotInUse" }`; `activate` de carta que o jogador não tem → `409` `{ "reason": "notOwned", "cardId": <id> }`; `activate` `P` 5 → `409` `{ "reason": "effectNotFound" }`.
- Com 0 pontos de ação, `activate` continua `200` e `prepare` continua em `availableActions` enquanto houver efeito ativável.
- `{ "type": "prepare", "operation": "activate", "cardId": P, "effectIndex": -1 }` → `400` `ACTION_INVALID` `fields = [{ "field": "effectIndex", "reason": "notNonNegativeInteger" }]`; com `"payment": 3` → `[{ "field": "payment", "reason": "notObject" }]`; com `"payment": { "handCards": [1] }` → `[{ "field": "payment.handCards.0", "reason": "invalidItem" }]`; com `"times": 2` → `[{ "field": "times", "reason": "unknownKey" }]`.
- Com o grupo sem sessão, `activate` → `409` `PARTY_SESSION_NOT_ACTIVE`.
- Editor: `POST /lab/content/collections/bosque/cards` com um item `consumable` cujo efeito tem `cost: []` → `400` `CONTENT_INVALID` com `fields = [{ "path": "effects.0.cost", "message": "Consumível precisa ter o custo de usar a própria carta." }]`.

Só nos e2e do backend: Pico abaixo do requisito com passivo, `removeDebuffs`/`removeBuffs`, as demais durações executadas (vencimento no `move` e na virada da rodada), `donateLife`/`reducePeak`/`payGold` com `Quantity` em fórmula e `minimumNotMet`, `random` no descarte, saves antigos e cada regra de `CONTENT_INVALID`.

### FEAT-12 — Eventos aleatórios — `validado`

Regras de README 3.4, 6.5–6.6, 11.3, 12.2, 12.6, 13 e 14–15. Usa `POST /parties/:partyId/actions` e a resposta `200 Party`. O GET devolve o mesmo estado persistido, inclusive após recarga ou retomada da sessão.

#### Configuração do laboratório

`LabConfig.limits` inclui `escapeVigorPercent: { min: 0, max: 100 }` e `reserveDeck: { minEntries: 1, minWeight: 1 }`. Em `LAB_CONFIG_INVALID`, `details.fields[].field` usa pontos para separar o nome da lista, o índice a partir de zero e o campo da entrada.

Exemplo de `PATCH /lab/config` com peso inválido na primeira entrada.

```json
{
  "reserveDeck": [{ "type": "gold", "amount": 1, "weight": 0 }]
}
```

Resposta esperada com HTTP `400`.

```json
{
  "error": {
    "code": "LAB_CONFIG_INVALID",
    "message": "Configuração do laboratório inválida.",
    "details": {
      "fields": [{ "field": "reserveDeck.0.weight", "reason": "outOfRange" }]
    }
  }
}
```

#### Conteúdo executável

```ts
type RandomEventRequirement = { id: string; text: string } & (
  | { kind: 'attributes'; specific: Partial<Record<Attribute, number>>; any: number }
  | { kind: 'minimum'; stat: 'peak' | 'vigor' | Modifier; value: number }
  | Extract<Cost, { kind: 'discardFromHand' | 'discardHandDownTo' | 'discardWholeHand'
      | 'donateLife' | 'payGold' | 'spendVigor' | 'abandonEquipment' | 'offerResources'
      | 'manipulateAttributeCards' }>
)
type RandomEventOutcomeStep =
  | { type: 'effect'; effect: Omit<Effect, 'trigger' | 'cost'> }
  | { type: 'drawRewards'; count: number }
  | { type: 'searchReward'; cardId: string }
  | { type: 'grantReward'; cardId: string; copies: number }

interface RandomEventRules {
  requirements: RandomEventRequirement[]
  goodOutcome: { text: string; steps: RandomEventOutcomeStep[] }
  badOutcome: { text: string; steps: RandomEventOutcomeStep[] }
  escapeThreshold: number | null
}
```

Na carta executável, os campos acima substituem os homônimos da `RandomEventCard`, que conserva `noEscape`. IDs de requisito são únicos por carta, na ordem declarada. Há pelo menos um requisito, quantidades de cópias e compras são inteiros positivos e um requisito de atributos exige ao menos um símbolo. `any` aceita símbolos restantes depois de alocar os específicos da mesma parte. A carta sinérgica entrega todos os símbolos ao requisito indicado, com excedente perdido. Verificações mínimas usam Pico, Vigor e modificadores efetivos calculados pelo backend. Desfechos executam os passos na ordem, uma vez, automaticamente. `steps: []` é um desfecho explícito sem efeito da carta. Para a primeira entrega, propõem-se as ativações e durações já executadas na FEAT-11, mais as durações `untilEventPhaseEnd` e `untilEventEnd`, e as fórmulas de `Quantity` com base disponível fora de combate (todas exceto `perEnemy`). Doar vida até zero segue a convenção provisória da FEAT-11 até a FEAT-14. O editor e o catálogo validam referências publicadas, quantidades e variantes executáveis com `CONTENT_INVALID`. As referências de `eventDecks`, recompensas fixas, buscas e reserva entram nas proteções de referência e uso da FEAT-31.

Proposta de transição de conteúdo. O catálogo e o editor continuam a ler a forma legada `RuleText`. Cada carta legada que entrar no jogo precisa de conversão explícita revisada pelo autor, inclusive `base.abandoned-cart` e `fixture.wounded-traveler`. O texto segue disponível para exibição. Decks configurados em `DimensionCard.eventDecks` seguem o formato de `rewardDecks`, por tipo de zona, e podem referenciar cartas dos dois tipos. Nesta entrega, a projeção jogável inclui apenas eventos aleatórios com regras executáveis. Cartas de combate ficam reservadas para a FEAT-13, sem sorteio, consumo ou descarte. Uma lista explicitamente configurada com evento aleatório legado é inválida para publicação. A migração de dimensões e saves antigos usa a configuração migrada com baralho inicial semeado, sem alterar a sequência RNG das ações existentes. Sem carta elegível para comprar ou reciclar, `startEvent` fica indisponível. Ao esgotar o deck jogável, embaralha-se o descarte do mesmo tipo de zona (README 6.5).

#### Estado, ações e recusas

```ts
type RandomEventAction =
  | { type: 'startEvent' }
  | { type: 'revealEvent'; encounterId: string }
  | { type: 'payEventRequirement'; encounterId: string; requirementId: string; payment?: EventPayment }
  | { type: 'resolveEvent'; encounterId: string }
  | { type: 'giveUpEvent'; encounterId: string }
  | { type: 'escapeEvent'; encounterId: string }

interface EventPayment {
  handCards?: string[] // IDs de cópia quando o jogador precisa escolher
  equipmentSlots?: EquipmentSlot[]
  resources?: { cardId: string; copies: number }[] // agregados por cardId no inventário
}
interface EventPaymentReceipt {
  requirementId: string
  gold?: number
  health?: number
  vigor?: number
  handCards?: { copyId: string; cardId: string }[]
  equipment?: { slot: EquipmentSlot; cardId: string }[]
  resources?: { cardId: string; copies: number }[]
  movedAttributeCards?: { copyId: string; cardId: string }[]
}
interface RandomEventEncounter {
  id: string
  memberId: string
  zoneType: ZoneType
  phase: EventPhase
  card: (Omit<RandomEventCard, keyof RandomEventRules> & RandomEventRules) | null
  payments: EventPaymentReceipt[]
  requirements: {
    requirementId: string
    status: 'unpaid' | 'partial' | 'paid' | 'check'
    remaining?: { specific: Partial<Record<Attribute, number>>; any: number } | { copies: number }
    payable: boolean
    handCardSelection: 'choose' | 'random' | null
    eligibleHandCopyIds: string[]
    eligibleEquipmentSlots: EquipmentSlot[]
    eligibleResourceCardIds: string[]
    amountDue: number | null
  }[]
  escape: { vigorCost: number; threshold: number; automatic: boolean; unavailableReason: string | null } | null
  decisionDeadlineAt: string | null
}
interface RandomEventResult {
  encounterId: string
  cardId: string
  resolution: 'success' | 'setback' | 'escaped'
  cause: 'requirementsMet' | 'gaveUp' | 'escapeSucceeded' | 'escapeFailed' | 'timedOut'
  payments: EventPaymentReceipt[]
  peakDelta: number
  replacement: { requested: number; drawn: number }
  escape: {
    vigorSpent: number; naturalRoll: number | null; total: number | null
    threshold: number; succeeded: boolean; actionPointsLost: number; nextTurnActionPointDebtAdded: number
  } | null
}
```

`PartyAction` incorpora `RandomEventAction` e `ResolveRewardAction`. `Party` ganha `randomEventEncounter: RandomEventEncounter | null` e `pendingRewards: PendingReward[]`. `PlayerState` ganha `lastRandomEvent: RandomEventResult | null`, `nextTurnActionPointDebt: number` e `handCopies: { copyId: string; cardId: string }[]` na ordem de `hand`. Conserva-se `hand` e a intenção de Preparar da FEAT-11 para os consumidores atuais. Saves antigos partem de `null`, `[]` e zero para os campos de resolução e recebem IDs de cópia determinísticos na primeira leitura. O save guarda também ordem dos decks e descartes por tipo de zona, RNG, cópias já pagas, a origem das recompensas e o progresso da aplicação do desfecho. O topo do deck e a carta em antecipação ficam ocultos. `lastRandomEvent` guarda o resultado concluído mais recente do membro, inclusive após a troca de vez. Ações aceitas e transições automáticas persistem atomicamente. O backend serializa ações e transições por grupo, conferindo os IDs no estado corrente.

| Estado | Ações do membro da vez |
|---|---|
| Sem escolha aberta | Ações atuais. `startEvent` custa 1 PA, exige carta disponível e pode ser repetido na mesma vez. |
| `anticipation` | `revealEvent` e `prepare/activate` para efeitos válidos nesta fase. Carta `null`, requisitos vazios e fuga `null`. |
| `encounter`, antes de pagar | `giveUpEvent`, pagamento disponível, `resolveEvent` se só há verificações, `escapeEvent` quando disponível, e `prepare/activate` para efeitos válidos. |
| `encounter`, com pagamento | `giveUpEvent` e pagamentos pendentes disponíveis. |
| `success` / `setback` | Aplica o desfecho automaticamente. Se houver recompensa pendente, a fase permanece visível e só `resolveReward` é aceita. |
| Recompensa pendente de Vasculhar | Só `resolveReward`, com `randomEventEncounter: null`. |

`availableActions` lista apenas os tipos válidos no estado corrente, na ordem da tabela para escolhas abertas, e é vazio para os demais membros. Fora de escolhas, `startEvent` entra imediatamente antes de `endTurn`. Em antecipação e no início do encontro, `activatableEffects` usa os mesmos IDs e intenção da FEAT-11, filtrados por fase e disponibilidade. Habilidades de combate dependem da FEAT-13. Fora desses momentos, Preparar, ações de zona e `endTurn` são bloqueados enquanto houver escolha. Cada ação de encontro e recompensa é gratuita e continua disponível com 0 PA.

**Usar um consumível no encontro** é ativar seu efeito com `{ type: 'prepare', operation: 'activate', cardId, effectIndex, payment? }`, conforme a FEAT-11. Antes da primeira parte aceita, o membro da vez recebe `prepare` em `availableActions` quando há ativação elegível. A entrada correspondente em `activatableEffects` traz `source: 'inventory'`, `cardId`, `effectIndex` e `handPayment`. Quando `handPayment` é `null`, omita `payment`. A ativação aplica o efeito, consome uma cópia pelo custo `consumeSelf` e a envia ao limbo. É gratuita e seus custos ficam fora de `randomEventEncounter.payments`. Após a primeira parte aceita, `prepare` sai de `availableActions`, `activatableEffects` fica vazio e a mesma intenção recebe `409 eventPaymentStarted`, conferido antes da posse e dos custos do efeito.

Erros preservam a ordem 404 grupo → 400 `ACTION_INVALID` forma → 409 sessão → 409 `ACTION_NOT_ALLOWED` regra. Motivos novos em `details.reason`: `choicePending` para ação de zona/encerrar vez com escolha aberta, `eventDeckEmpty`, `staleEncounter`, `wrongEventPhase`, `eventPaymentStarted` para fuga ou Preparar após primeira parte, `escapeForbidden` por símbolo ou Pico zero sem fuga automática, `requirementPaid`, `requirementNotPayable` para verificação ou ID desconhecido, `requirementsNotPaid` se `resolveEvent` ainda exige pagamentos, `eventMinimumNotMet`, `staleReward` e `rewardDoesNotFit`. Reutiliza `noActionPoints`, `notEnoughVigor` e `paymentInvalid`. ID obsoleto é conferido antes da fase e a fase antes das condições específicas. Todo erro deixa save, relógios, ledger e RNG intactos.

Cada envio para atributo ou descarte de atributo usa exatamente uma cópia. `handCardSelection: 'choose'` pede `payment.handCards` com um único `copyId` de `eligibleHandCopyIds` nessas partes. Cartas com o mesmo `cardId` mantêm IDs distintos. `handCardSelection: 'random'` em `discardFromHand` com `random: true` devolve `eligibleHandCopyIds: []`. Nesse caso cada envio contém apenas `type`, `encounterId` e `requirementId`. Enviar `payment` é recusado com `409 paymentInvalid`. O backend sorteia uma cópia elegível da mão pelo RNG do save e registra `{ copyId, cardId }` em `payments[].handCards` quando aceita a parte. `handCardSelection: null` indica que o requisito dispensa escolha de cartas da mão. O backend aplica o saldo e as restrições cumulativas do requisito, inclusive igualdade ou distinção, a cada cópia escolhida ou sorteada. Após a primeira de duas partes aceitas, a resposta traz `status: 'partial'` e `remaining: { copies: 1 }`.

As demais partes são integrais, com custos calculados pelo backend e seleção apenas quando exigida (slots, recursos ou cartas). Em manipulação que exige selecionar cartas da mão, `handCardSelection: 'choose'` orienta o envio de todos os IDs exigidos em uma única parte. Atributos entregues ou descartados vão para o descarte próprio. Manipulação usa o destino da operação e recursos ou equipamentos pagos vão ao limbo.

**Última parte.** Proposta para fechar a transação de pagamento: simula a última parte, inclusive efeitos dos custos sobre Vigor e modificadores, e nesse estado verifica todos os mínimos. Se algum falhar, responde `409 eventMinimumNotMet` com `details.checks: { requirementId, stat, minimum, actual }[]` na ordem da carta, contendo as falhas. A última parte e qualquer sorteio desse envio são revertidos. As partes aceitas anteriormente ficam no ledger e a fase continua `encounter`. Pode tentar outra cópia válida ou desistir. `resolveEvent` faz a mesma checagem quando só há verificações. Um envio final aceito transita automaticamente para êxito. Desistir ou falhar na fuga aciona revés. As fontes de Pico do Apêndice A são aplicadas uma vez e `peakDelta` mostra a variação efetiva do encontro.

**Fuga.** O custo padrão é `max(1, floor(peak × escapeVigorPercent / 100))` em Vigor, inclusive na falha. Propõe-se `escapeVigorPercent: 20` na configuração do laboratório. O teste é D20 semeado, com sucesso se o total exceder o limiar (10 por padrão, sujeito ao valor da carta e efeitos aplicáveis). Fuga automática tem custo 0 e rolagens `null`, respeitando Sem fuga. Êxito na fuga encerra sem desfecho da carta nem alteração de Pico. Falha aciona o revés e retira 1 PA agora ou registra 1 de dívida se já estiver em zero. Na próxima vez **do mesmo membro**, subtrai-se a dívida dos PA iniciais, com piso zero, e zera-se a dívida. O recibo conserva a rolagem e a penalidade aplicada.

**Reposição e encerramento.** Após concluir os passos de êxito/revés e resolver as recompensas pendentes, compra-se do deck de atributos uma carta por cópia que saiu da mão para pagar requisitos, incluindo manipulação que tira cópias da mão. O recibo informa a quantidade pedida e a efetivamente comprada com as regras de esgotamento do deck de atributos. Custos de efeitos e cartas movidas apenas entre deck e descarte não entram. A carta do encontro vai ao descarte do seu tipo de zona. Na fuga bem-sucedida, a reposição é zero e a carta também vai ao descarte.

**Prazos.** `decisionDeadlineAt` é `null` no solo; os relógios de multiplayer seguem a FEAT-26. Para essa integração, o backend pausa a vez durante a escolha, envia prazo UTC por escolha (30 s por padrão), limitado pelo teto efetivo da vez (5 min por padrão). Um pagamento intermediário aceito abre a escolha seguinte. Expiração de antecipação revela e aplica desistência, expiração de encontro aplica desistência preservando pagamentos anteriores e expiração de recompensa equivale a deixá-la. Ao atingir o teto da vez, aplica-se o padrão da escolha e das escolhas pendentes decorrentes antes de passar a vez. Os padrões usam as mesmas transições da ação manual e são aplicados uma única vez pelo backend.

#### Recompensas pendentes

```ts
type RewardOrigin =
  | { type: 'rewardDeck'; zoneType: ZoneType }
  | { type: 'reserveDeck' }
  | { type: 'fixed' }

interface PendingReward {
  id: string
  memberId: string
  cardId: string // uma cópia por entrada, em ordem de aquisição
  origin: RewardOrigin
  source: { type: 'randomEvent'; encounterId: string } | { type: 'scavenge' }
  destination: 'inventory' | 'tcgFolder'
  discardOptions: { cardId: string; maxCopies: number }[]
  decisionDeadlineAt: string | null
}
type ResolveRewardAction = { type: 'resolveReward'; rewardId: string } & (
  | { choice: 'leave' }
  | { choice: 'keep'; discard: { cardId: string; copies: number }[] }
)
```

O backend entrega automaticamente o que cabe e pausa a aquisição na primeira cópia sem espaço. `pendingRewards` mostra a escolha atual (ou `[]`). `discardOptions` informa as cópias elegíveis no destino; `keep` recebe o lote inteiro, valida espaço final e envia os descartes ao limbo na mesma transação que entrega a recompensa. Após cada escolha, a execução continua no próximo passo/cópia. Ouro vai direto à bolsa com excesso perdido. `leave` devolve cópia de `rewardDeck` ao fundo do deck de origem, elimina cópia de `reserveDeck` e envia cópia `fixed` ao limbo. A origem prevalece sobre a ação que gerou a recompensa.

Compra do topo usa o deck do tipo de zona capturado no encontro, recorrendo à reserva global ao esgotar esse deck. Propõe-se `GameConfigValues.reserveDeck` com entradas ponderadas `{ type: 'gold', amount, weight }` ou `{ type: 'card', cardId, weight }`, pesos inteiros positivos, ao menos uma entrada, apenas ouro, consumíveis e materiais básicos. Cada compra na reserva sorteia com reposição. Busca específica remove uma cópia existente, embaralha o deck da zona e pode retornar vazia. A resposta fornece `PlayerState.lastRewardSearch: { encounterId, cardId, found } | null` para a busca mais recente e `lastRewardDelivery: { rewardId, cardId, origin, disposition } | null` para a escolha manual ou automática mais recente, com `disposition: 'kept' | 'returnedToDeck' | 'removed' | 'sentToLimbo'`.

A FEAT-12 substitui a recusa provisória da FEAT-32. Vasculhar com inventário cheio gasta 1 PA e embaralha como nos demais casos aceitos. Se encontrar e a cópia couber por empilhamento, entrega imediatamente. Se encontrar e não couber, abre recompensa pendente com origem `rewardDeck` e fonte `scavenge`. `lastScavenge` passa a `{ cardId, found, delivery: 'inventory' | 'pending' | 'left' | 'none' }`, com `found` indicando presença da cópia na busca. Saves antigos convertem `true` em `inventory` e `false` em `none`. Ausência deixa `found: false`, `delivery: 'none'` e nenhuma pendência, inclusive com reserva disponível.

#### Cenários de validação determinísticos

Todos os pedidos são JSON para `POST /parties/p1/actions` salvo indicação. Respostas abaixo mostram os campos relevantes de `Party` e de `PlayerState` do membro `m1`. IDs, mãos, decks, configuração e rolagens são dados iniciais controlados nos testes; a API de jogo não recebe esses controles.

Exemplo dos campos executáveis de `cart` no cenário da última parte:

```json
{
  "requirements": [
    {"id":"attrs","text":"Entregue Força e Destreza.","kind":"attributes","specific":{"strength":1,"dexterity":1},"any":0},
    {"id":"gold","text":"Pague 10 moedas.","kind":"payGold","amount":10},
    {"id":"vigor","text":"Gaste 3 de Vigor.","kind":"spendVigor","amount":3},
    {"id":"min-vigor","text":"Mantenha pelo menos 5 de Vigor.","kind":"minimum","stat":"vigor","value":5}
  ],
  "goodOutcome":{"text":"A passagem está livre.","steps":[]},
  "badOutcome":{"text":"Você precisa voltar.","steps":[]},
  "escapeThreshold":null,
  "noEscape":false
}
```

| Dado e pedido | Resposta esperada |
|---|---|
| 1 PA, topo executável `cart`. `{"type":"startEvent"}` | 200, `turn.actionPoints: 0`, encontro `e1`, `phase: "anticipation"`, `card: null`, `decisionDeadlineAt: null` no solo. Novo `startEvent` ou `endTurn`: 409 `choicePending`. |
| `{"type":"revealEvent","encounterId":"e1"}` | 200, `phase: "encounter"`, carta `cart` e requisitos calculados. GET após recarga reproduz o encontro. |
| Ouro 20, cópia `h1` de Força+Destreza, requisito `attrs` pede ambos, `gold` pede 10, `vigor` gasta 3 e `min-vigor` exige 5, Vigor inicial 7. Envie `{"type":"payEventRequirement","encounterId":"e1","requirementId":"attrs","payment":{"handCards":["h1"]}}` e depois `{"type":"payEventRequirement","encounterId":"e1","requirementId":"gold"}`. | Dois 200, `attrs` pago com uma cópia e recibo `{"requirementId":"attrs","handCards":[{"copyId":"h1","cardId":"strength-dexterity"}]}`, ouro 10 e recibo `{"requirementId":"gold","gold":10}`. Fuga agora devolve 409 `eventPaymentStarted`. |
| Mesmo estado, `{"type":"payEventRequirement","encounterId":"e1","requirementId":"vigor"}`. | 409 `{"error":{"code":"ACTION_NOT_ALLOWED","message":"Esta ação não é permitida agora.","details":{"reason":"eventMinimumNotMet","checks":[{"requirementId":"min-vigor","stat":"vigor","minimum":5,"actual":4}]}}}`. GET mostra Vigor 7, ouro 10, `h1` fora da mão, exatamente os dois recibos anteriores, `vigor` ainda pendente, fase `encounter` e `savedAt` igual ao anterior. |
| Após o 409, `{"type":"giveUpEvent","encounterId":"e1"}`, com desfecho vazio e uma carta no topo de atributos. | 200, encontro `null`, ouro 10, `lastRandomEvent.resolution: "setback"`, `cause: "gaveUp"`, `peakDelta: -1`, `replacement: {"requested":1,"drawn":1}`. |
| Variante do pagamento final com Vigor inicial 8, mesmos custos, desfecho vazio e uma carta no topo de atributos. | 200, `lastRandomEvent.resolution: "success"`, recibo `{"requirementId":"vigor","vigor":3}`, Vigor 5, `peakDelta: 1`, reposição 1 de 1 e encontro `null`. |
| Só falta uma carta de Força, mínimo de Vigor 5 e Vigor atual 4. A mão tem `h1` e `h2` com o mesmo `cardId`. `{"type":"payEventRequirement","encounterId":"e1","requirementId":"attrs","payment":{"handCards":["h2"]}}`. | 409 `eventMinimumNotMet`, check `actual: 4`. GET mantém `h1` e `h2` na mão, sem recibo para `h2`. Desistir repõe apenas as cópias aceitas em pedidos anteriores. |
| Com `h1` e `h2` do catálogo `fixture.strength-basic`, `attrs` pede duas Forças. Envie `{"type":"payEventRequirement","encounterId":"e1","requirementId":"attrs","payment":{"handCards":["h2"]}}`. | 200. `handCopies` contém `[{"copyId":"h1","cardId":"fixture.strength-basic"}]`, `attrs` fica `partial` com uma Força faltando e `payments` recebe `{"requirementId":"attrs","handCards":[{"copyId":"h2","cardId":"fixture.strength-basic"}]}`. |
| Antes da primeira parte, com 0 PA, vida 10 de 20 e duas unidades de `fixture.healing-potion` no inventário. `availableActions` inclui `prepare` e `activatableEffects` inclui `{"source":"inventory","cardId":"fixture.healing-potion","effectIndex":0,"handPayment":null}`. Envie `{"type":"prepare","operation":"activate","cardId":"fixture.healing-potion","effectIndex":0}`. | 200 com vida 15, uma poção no inventário, uma no limbo, 0 PA, fase `encounter` e `payments: []`. Em seguida, pague uma parte intermediária e repita a ativação. A ação deixa de aparecer e recebe 409 `eventPaymentStarted`, com a segunda poção e a vida preservadas. |
| Requisito `discard` com `kind: "discardFromHand"`, `random: true`, duas cartas quaisquer, sem exclusões nem restrição de igualdade. A mão tem `h1`, `h2`, `h3`. RNG controlado escolhe `h2` primeiro e `h3` em seguida. Mínimo de Vigor 5, Vigor atual 4. Envie `{"type":"payEventRequirement","encounterId":"e1","requirementId":"discard"}`. | 200. `handCopies` retém `h1` e `h3`. O requisito retorna `{"requirementId":"discard","status":"partial","remaining":{"copies":1},"payable":true,"handCardSelection":"random","eligibleHandCopyIds":[],"eligibleEquipmentSlots":[],"eligibleResourceCardIds":[],"amountDue":null}`. O recibo registra `h2` e seu `cardId`. |
| Repita `{"type":"payEventRequirement","encounterId":"e1","requirementId":"discard"}` no mesmo estado. | 409 `{"error":{"code":"ACTION_NOT_ALLOWED","message":"Esta ação não é permitida agora.","details":{"reason":"eventMinimumNotMet","checks":[{"requirementId":"min-vigor","stat":"vigor","minimum":5,"actual":4}]}}}`. A tentativa que sorteou `h3` é revertida. GET mantém `h1` e `h3`, o recibo de `h2`, o saldo de uma cópia e o mesmo `savedAt`. O teste do save confirma RNG idêntico ao estado posterior à primeira parte. Repetir a tentativa usa o mesmo sorteio. Com Vigor 5 desde o início, o segundo envio retorna 200 com êxito, recibos de `h2` e `h3` e duas cópias pedidas na reposição. |
| Evento só com Esquiva mínima 80, Esquiva efetiva 79. `{"type":"resolveEvent","encounterId":"e1"}`. | 409 `eventMinimumNotMet`, check `actual: 79`. Com Esquiva 80, 200 com êxito e reposição 0 de 0. |
| Pico 10, Vigor 6, 0 PA, limiar 10, rolagem 10. `{"type":"escapeEvent","encounterId":"e1"}`. | 200 com revés e `escape: {"vigorSpent":2,"naturalRoll":10,"total":10,"threshold":10,"succeeded":false,"actionPointsLost":0,"nextTurnActionPointDebtAdded":1}`. Com 1 PA perde 1 agora e não cria dívida. Na próxima vez de `m1`, com 3 PA configurados, inicia com 2 e dívida 0. Com rolagem 11, resolução `escaped`, Vigor 4, Pico 10 e dívida 0. |
| Carta Sem fuga e outra com custo 2, Vigor disponível 1. Mesmo pedido de fuga. | Respectivamente 409 `escapeForbidden` e 409 `notEnoughVigor`, sem rolar ou cobrar. |
| Deck configurado tem um combate e um aleatório executável. Depois, variante com apenas combate. | No primeiro caso, revelação do aleatório; ao reciclar, só o aleatório volta. No segundo, `startEvent` ausente e envio com PA disponível recebe 409 `eventDeckEmpty`. |
| Inventário cheio, êxito compra 2, deck urbano só tem `ore`, reserva com peso único para `potion`. | 200 em `success` com `pendingRewards[0]` `r1`, carta `ore`, origem `{"type":"rewardDeck","zoneType":"urban"}`. `{"type":"resolveReward","rewardId":"r1","choice":"keep","discard":[]}` → 409 `rewardDoesNotFit`. Com descarte de um slot inteiro → 200, `ore` no inventário, descarte no limbo. Se `ore` preencher o slot e `potion` não empilhar, surge `r2` com origem `{"type":"reserveDeck"}`. Deixar `r2` → 200, `lastRewardDelivery.disposition: "removed"`, encontro finalizado. |
| Rodadas independentes com a mesma recompensa sem espaço, primeiro de origem urbana e depois fixa. `{"type":"resolveReward","rewardId":"r1","choice":"leave"}`. | 200 com `returnedToDeck` na primeira (cópia no fundo urbano) e `sentToLimbo` na segunda. Busca de `ore` no deck vazio → 200, `lastRewardSearch.found: false`, nenhuma compra da reserva. |
| Inventário cheio, uma cópia de `ore` coletável no deck. `{"type":"scavenge","cardId":"ore"}`. | 200, −1 PA, `lastScavenge: {"cardId":"ore","found":true,"delivery":"pending"}`, recompensa de `rewardDeck` com fonte `scavenge`. Deixar devolve ao fundo e muda `delivery` para `left`. Com espaço em pilha, entrega direta e `delivery: "inventory"`. Com deck vazio, gasta o ponto, `found: false`, `delivery: "none"` e reserva intacta. |
| Relógio controlado para integração FEAT-26, fase `encounter`, ouro já pago e prazo `2026-11-20T18:00:30Z`. GET após vencer o prazo. | Revés por `timedOut`; o ouro permanece pago, cartas elegíveis são repostas. Em escolha de recompensa vencida, mesmo destino de `leave`. No solo, avançar o relógio mantém a escolha aberta. |

### FEAT-13 — Combate solo — `validado`

Base: ROADMAP v0.60, SPEC-BACKEND v0.61 (REQ-117 a REQ-123) e devlog 052. A integração começa com `startEvent` e `revealEvent` da FEAT-12. A revelação de um `combatEvent` fecha a antecipação, preenche `Party.combat` e avança eventuais turnos inimigos anteriores ao primeiro turno do jogador. Os fluxos de evento aleatório e recompensa da FEAT-12 mantêm seus formatos.

#### Catálogo, editor e laboratório

```ts
type AbilityForm = 'targeted' | 'projectile' | 'area' | 'continuous' | 'channeled' | 'passive'
type LegacyAbility = { name: string; text: string; id?: never }
type Ability = LegacyAbility | ExecutableAbility
interface ExecutableAbility {
  id: string
  name: string
  text: string
  form: AbilityForm
  element: Element | null
  cost: Cost[]
  power: number | null
  effects: Effect[]
  cooldown: number
  timing: 'combat' | 'outsideCombat' | 'both'
  classRestriction: PlayerClass[]
  usesPerTurn: number
  target: 'self' | 'opponent' | 'ally' | 'allOpponents'
  duration: Duration | null
  channel: { chargesRequired: number; releaseForm: 'targeted' | 'projectile' | 'area' } | null
}
type CombatOutcome = { text: string; steps: RandomEventOutcomeStep[] }
type CombatOutcomeContent = (RuleText & { steps?: never }) | CombatOutcome
type EnemyAbilityPriority = 'selfBuff' | 'continuous' | 'selfBuffOrContinuous' | 'supportWoundedAlly' | 'highestPower'
interface EnemyCombatRules {
  abilityUsesPerTurn?: number
  abilityPriority?: EnemyAbilityPriority[]
  preferredAbilityIds?: string[]
}
```

`Ability` aceita a forma legada de nome e texto e a forma executável acima. IDs de habilidade são únicos dentro do equipamento ou bloco inimigo. `power: null` indica ausência de ataque principal. `cooldown` e `power`, quando presentes, são inteiros não negativos. `usesPerTurn` e `chargesRequired` são inteiros positivos. `channel` é obrigatório para Canalizada e nulo para as demais. Cada uso de Canalizada paga os custos declarados e avança uma carga. Na carga final aplica-se `releaseForm`. Um golpe acima do percentual configurado da vida no início da canalização zera as cargas. Contínua declara duração e só pode haver uma ativa por equipamento. Passiva tem custo vazio, usa a disponibilidade da origem e não dispara gatilho de uso. Área ofensiva usa `allOpponents`; o backend resolve todos os oponentes vivos. Usos fora de combate só são oferecidos com alvos e condições resolvíveis naquela fase.

A presença da chave `id` seleciona a variante executável e exige todos os seus campos obrigatórios, inclusive ID não vazio. Sem `id`, o objeto aceita somente `name` e `text`. `classRestriction: []` permite qualquer classe. Uma lista não vazia exige ao menos uma das classes listadas ativa para disponibilizar a habilidade, inclusive passiva. Habilidades de inimigos exigem lista vazia. A restrição da habilidade é independente da restrição do equipamento.

`CombatEventCard` conserva seus blocos atuais, inclusive `count`, e ganha `escapeThreshold?: number | null`. Ausência ou `null` usa `combatEscapeThreshold` do laboratório. Um inteiro de 0 a 20 sobrescreve esse padrão. `noEscape` continua impedindo a tentativa voluntária. `goodOutcome` e `badOutcome` são `CombatOutcomeContent`. Com a chave `steps`, o valor deve conter uma lista de passos válidos; `steps: []` é executável e resolve sem passos. Sem a chave, aceita-se somente `text`. Cada bloco inimigo pode declarar `combatRules?: EnemyCombatRules`. Regras próprias prevalecem sobre o perfil. A ordem da lista de prioridade define os critérios. Entre habilidades da mesma prioridade, usar a ordem de `preferredAbilityIds`, quando houver, e depois a ordem impressa. Em `highestPower`, comparar Poder primeiro. IDs de preferência precisam existir no bloco. A publicação de um deck explícito exige cartas com desfechos e habilidades inimigas executáveis. `CONTENT_INVALID` aponta o campo inválido, inclusive o índice do bloco e da habilidade quando pertinente. As operações de edição, importação e publicação mantêm as proteções de referência e de conteúdo em uso.

`LabConfig` e o PATCH correspondente ganham os campos abaixo. GET e reset retornam valores e limites. Configurações existentes recebem os padrões ao migrar. O custo de fuga reutiliza `escapeVigorPercent`. Uma tentativa manual bem-sucedida exige total estritamente maior que o limiar.

| Campo | Faixa inteira | Padrão |
| --- | --- | --- |
| `maxCombatCycles` | 1–100 | 20 |
| `combatEscapeThreshold` | 0–20 | 10 |
| `combatEscapePeakLoss` | 0–1000 | 2 |
| `exhaustionPenaltyPercent` | 0–100 | 10 |
| `projectileAccuracyBonusPercent` | 0–100 | 10 |
| `areaDamagePercent` | 0–100 | 50 |
| `shieldProjectileDamagePercent` | 0–100 | 50 |
| `channelInterruptDamagePercent` | 0–100 | 20 |
| `elementAdvantageBonusPercent` | 0–100 | 25 |
| `elementDisadvantagePenaltyPercent` | 0–100 | 25 |

`enemyAbilityPriorities: Record<EnemyBehavior, EnemyAbilityPriority[]>` completa a configuração. As listas têm pelo menos um item, sem duplicatas. Padrões: Agressivo e Caçador usam `['highestPower']`; Defensivo usa `['selfBuffOrContinuous', 'highestPower']`; Suporte usa `['supportWoundedAlly', 'highestPower']`.

#### Estado e ações

```ts
type CombatAction =
  | { type: 'combatAttack'; combatId: string; turnId: string; targetId: string }
  | { type: 'endCombatTurn'; combatId: string; turnId: string }
  | { type: 'escapeCombat'; combatId: string; turnId: string }
  | { type: 'useAbility'; combatId: string; turnId: string; abilityId: string;
      equipmentSlot: EquipmentSlot; targetId?: string; payment?: EventPayment }
  | { type: 'activateCombatEffect'; combatId: string; turnId: string;
      effectId: string; targetId?: string; payment?: EventPayment }

type CombatPaymentCost = { costIndex: number; text: string } & (
  | { type: 'automatic' }
  | { type: 'handCards'; count: number; eligibleCopyIds: string[] }
  | { type: 'equipmentSlots'; count: number; eligibleSlots: EquipmentSlot[] }
  | { type: 'resources'; count: number; eligibleResources: { cardId: string; maxCopies: number }[] }
)
interface CombatOption {
  targetIds: string[]
  vigorCost: number
  paymentCosts: CombatPaymentCost[]
}
type CombatEffectOption = CombatOption & {
  effectId: string
  text: string
  origin: { type: 'inventory'; cardId: string; effectIndex: number }
    | { type: 'equipment'; cardId: string; equipmentSlot: EquipmentSlot; effectIndex: number }
}
interface CombatState {
  id: string
  card: CombatEventCard
  memberId: string
  cycle: number
  maxCycles: number
  turn: { id: string; actorId: string; phase: 'prepare' | 'attack'; attacksRemaining: number }
  order: string[]
  enemies: {
    id: string; blockIndex: number; health: number; maxHealth: number
    vigor: number | null; element: Element | null; effectiveModifiers: Record<Modifier, number>
    statuses: PlayerState['statuses']
  }[]
  attackTargetIds: string[]
  abilities: (CombatOption & { equipmentSlot: EquipmentSlot; abilityId: string })[]
  effects: CombatEffectOption[]
  abilityStates: {
    actorId: string; equipmentSlot: EquipmentSlot | null; abilityId: string
    cooldownRemaining: number; usesRemaining: number; charges: number | null; active: boolean
  }[]
  escape: { vigorCost: number; threshold: number; automatic: boolean; unavailableReason: string | null }
}
interface CombatResult {
  combatId: string
  cardId: string
  memberId: string
  resolution: 'victory' | 'defeat' | 'escaped'
  cause: 'enemiesDefeated' | 'playerDown' | 'escapeSucceeded' | 'cycleLimit'
  playerDown: boolean
  peakDelta: number
}
```

`Party` ganha `combat: CombatState | null` e `lastCombatResult: CombatResult | null`. `PlayerState` ganha `down: boolean`. IDs de combate, participantes e turnos são estáveis durante recarga. O ID do jogador na ordem é `memberId`. Inimigos derrotados continuam projetados com 0 PV e saem da seleção de alvos. A ordem só é recalculada por ciclo ou alterada por efeito explícito. `blockIndex` começa em zero e identifica um único combatente. A lista de opções contém somente ações elegíveis. Envie `targetId` para alvo individual escolhido e omita-o para alvo próprio ou conjunto fixo.

Cada entrada de `paymentCosts` corresponde ao índice a partir de zero do custo da carta. `text` é a instrução ou descrição em pt-BR pronta para exibir. Entradas `automatic` incluem saldos, descarte integral e sorteios feitos pelo backend. Nas demais, `count` é a quantidade exata de escolhas, ou de cópias para recursos. Para recursos, selecione de 1 a `maxCopies` por ID usado, com soma igual a `count` naquela entrada. Monte o `EventPayment` juntando as escolhas manuais, somando cópias do mesmo recurso por `cardId` e usando cada cópia de mão e slot uma vez. Omita `payment` quando todas as entradas forem automáticas ou a lista estiver vazia. O backend encontra uma alocação válida do lote aos custos na ordem da carta, com os critérios de cada custo e o saldo compartilhado. Candidatos e limites projetados por custo podem se sobrepor. Uma combinação incompatível recebe `paymentInvalid` sem cobrança parcial.

`CombatEffectOption.text` vem do efeito na carta e `origin` identifica sua origem e índice. `effectId` é opaco e identifica essa origem e efeito no combate. Envie o ID da opção do turno atual. O backend valida a origem e a disponibilidade novamente.

Habilidades fora de combate usam `{ type: 'prepare', operation: 'useAbility', equipmentSlot, abilityId, payment?: EventPayment }`, com aplicação ao próprio jogador ou sem seleção de alvo. São gratuitas e elegíveis para o membro da vez, inclusive com 0 PA, se a habilidade declara `outsideCombat` ou `both`, a origem funciona e a classe, os usos, a recarga e os custos permitem. `PlayerState.usableAbilities` usa `(CombatOption & { equipmentSlot: EquipmentSlot; abilityId: string })[]` e fica vazio em combate, fora da vez, com recompensa pendente ou após a primeira parte aceita do encontro. Quando a lista tem uma opção, `availableActions` inclui `prepare` mesmo se equipar, desequipar ou ativar efeito estiverem indisponíveis. Na antecipação e no encontro sem pagamento, essa inclusão habilita apenas as operações de Preparar permitidas pela fase. Uma tentativa após o primeiro pagamento recebe 409 `eventPaymentStarted` antes de conferir a habilidade e seus custos.

A ordem de `availableActions` para o membro é `activateCombatEffect`, `useAbility`, `escapeCombat`, `combatAttack`, `endCombatTurn`, filtrada pela janela e elegibilidade. Todas custam 0 PA. A preparação acaba no primeiro ataque. Enquanto houver combate, Preparar de aventura, ações de zona, fim de vez e encerramento de sessão ficam bloqueados. Turnos inimigos são resolvidos na mesma resposta da ação que os disparar, até a próxima decisão do jogador ou o desfecho. O solo dispensa prazo de decisão.

```ts
type CombatParticipant =
  | { type: 'player'; id: string; name: string }
  | { type: 'enemy'; id: string; name: string; blockIndex: number }
type CombatUpdate = { combatId: string } & (
  | { type: 'combatStarted'; cardId: string; cardTitle: string; participants: CombatParticipant[] }
  | { type: 'combatTurnStarted'; actorId: string; turnId: string; cycle: number }
  | { type: 'combatAbilityUsed'; actorId: string; abilityId: string; equipmentSlot: EquipmentSlot | null }
  | { type: 'combatEffectActivated'; actorId: string; effectId: string }
  | { type: 'combatDamageResolved'; actorId: string | null; targetId: string;
      source: 'attack' | 'ability' | 'effect'; hit: boolean | null; damage: number;
      reflectedDamage: number; targetHealth: number; actorHealth: number | null }
  | { type: 'combatEscapeAttempted'; actorId: string; naturalRoll: number | null;
      total: number | null; threshold: number; vigorSpent: number; succeeded: boolean }
  | { type: 'combatEnded'; result: CombatResult }
)
type PartyActionResponse = Party & { combatUpdates: CombatUpdate[] }
```

`POST /parties/:partyId/actions` retorna `200 PartyActionResponse`. O lote fica no nível superior, lista as transições daquela ação em ordem de resolução e vem vazio quando a ação não gera transição de combate. `GET /parties/:partyId` retorna `200 Party` sem a chave `combatUpdates`. O lote não é parte do snapshot nem reaparece ao recarregar. `combatStarted` vem primeiro e inclui o membro e todas as cópias de inimigo na ordem impressa. Seus IDs são os usados nos itens seguintes, inclusive quando a revelação inicia e termina o combate na mesma resposta com `combat: null`. Para dano de efeito, `hit` é nulo; quando o dano não tem combatente de origem, `actorId` e `actorHealth` são nulos.

Ao terminar o combate, `combat` vira nulo e o resultado permanece disponível até o próximo combate. Se houver recompensa pendente, o fluxo de manter/deixar usa o contrato da FEAT-12. `PendingReward.source` ganha `{ type: 'combatEvent'; combatId: string }`. A carta fica reservada até o desfecho terminar. Na vitória com queda do jogador por Reflexão, `down: true` e `availableActions: ['resolveReward']` coexistem para o dono da escolha em sessão ativa, inclusive após GET ou reabertura de sessão. `resolveReward` valida a escolha sem passar pelo bloqueio de jogador caído. A cada escolha resolvida, a projeção mantém `resolveReward` se abrir outra, ou muda para `[]` ao concluir o desfecho. Depois, o jogador caído pode consultar o save e encerrar/reabrir a sessão. A retomada após o nocaute será definida na FEAT-14.

**Recusas.** Reutiliza 400 `ACTION_INVALID` para payload malformado e 409 `ACTION_NOT_ALLOWED` para intenção incompatível com estado. Motivos novos: `combatInProgress`, `staleCombat`, `staleCombatTurn`, `wrongCombatPhase`, `combatTargetUnavailable`, `combatAbilityUnavailable`, `playerDown`. Reutiliza `choicePending`, `notEnoughVigor`, `paymentInvalid`, `escapeForbidden` e motivos de efeitos aplicáveis. Conferir sessão, combate e turno antes de janela, alvo e pagamento. Recusas preservam save, RNG e `savedAt`. O encerramento de sessão durante combate usa 409 `ACTION_NOT_ALLOWED` com `combatInProgress`.

#### Escolha de efeitos disparados — `implementado (BE)`

O contrato de combate solo v0.62 permanece acordado. Esta extensão cobre os efeitos do jogador em Preparar, na antecipação, no encontro aleatório antes do primeiro pagamento e em combate, inclusive durante a sequência de um inimigo.

```ts
type TriggeredEffectOrigin = CombatEffectOption['origin'] |
  { type: 'equipmentAbility'; cardId: string; equipmentSlot: EquipmentSlot;
    abilityId: string; effectIndex: number }

type TriggeredEffectOption = {
  effectId: string
  origin: TriggeredEffectOrigin
  text: string
} & (
  | { mode: 'automatic'; paymentCosts: [] }
  | { mode: 'optional'; paymentCosts: CombatPaymentCost[]; canPay: boolean }
)

interface TriggeredEffectChoice {
  choiceId: string
  memberId: string
  decisionDeadlineAt: string | null
  effects: TriggeredEffectOption[]
}

interface Party {
  // Demais campos seguem as seções anteriores.
  triggeredEffectChoice: TriggeredEffectChoice | null
}

type ResolveTriggeredEffectAction = {
  type: 'resolveTriggeredEffect'
  choiceId: string
  effectId: string
} & (
  | { decision: 'resolve' }
  | { decision: 'decline' }
  | { decision: 'pay'; payment?: EventPayment }
)
```

- A ordem de grupos simultâneos segue README §13.5. O backend resolve dimensão, zona e evento/inimigos antes do grupo do jogador. Dentro do grupo de um jogador, efeitos automáticos e opcionais elegíveis entram juntos. A seleção determina qual resolve primeiro. Efeito automático escolhido usa `resolve` e é obrigatório. Se sobrar apenas um automático elegível, ele resolve em sequência. Um opcional sempre abre decisão, inclusive quando for o único. `canPay: false` oferece apenas recusa. Efeitos ainda pendentes têm a elegibilidade e os custos recalculados após cada resolução.
- `Party.triggeredEffectChoice` é `null` fora dessa pausa. No solo, `decisionDeadlineAt` é `null`. Cada decisão aceita consome o `choiceId`. Se houver nova decisão, o backend emite outro ID e preserva o `effectId` das opções ainda pendentes. GET após recarga conserva a escolha corrente e os IDs. O snapshot contém a resolução confirmada até o ponto de pausa.
- Enquanto houver escolha, `availableActions` contém apenas `resolveTriggeredEffect` para o dono, inclusive no turno inimigo, e está vazio para os demais. O POST existente aceita a ação do dono com o efeito da escolha corrente. `pay` usa as regras de lote de `EventPayment`. `resolve` e `decline` dispensam pagamento. `decline` pula o efeito. O POST retorna `200 PartyActionResponse` e inclui apenas os `combatUpdates` gerados pela decisão e pela continuação até a próxima pausa, turno jogável ou desfecho.
- Validar grupo (404), forma (400 `ACTION_INVALID`) e sessão (409 `ACTION_NOT_ALLOWED`), nessa ordem. Incluir `payment` em `resolve` ou `decline` é erro de forma. Depois, em `resolveTriggeredEffect`, escolha ausente, vencida ou ID antigo retorna 409 `ACTION_NOT_ALLOWED` com `staleTriggeredEffectChoice`. Dono incorreto ou outra ação de jogo durante a pausa retorna `choicePending`. Efeito fora das opções ou decisão incompatível com o modo retorna `triggeredEffectUnavailable`. Lote ausente quando exigido, pagamento inexequível ou escolhas inválidas retornam `paymentInvalid`. Recusas preservam a escolha corrente, o save, `savedAt` e o RNG.

| Cenário da escolha | Resultado esperado |
| --- | --- |
| Antecipação com uma passiva opcional que custa 1 ouro | O gatilho abre a escolha. Recusar preserva o ouro. Pagar em um save equivalente cobra 1 ouro e aplica o efeito uma vez. |
| Turno inimigo abre escolha e o jogador recarrega | GET conserva a escolha e seus IDs. A decisão retoma do ponto de pausa e devolve as novas transições em ordem. |
| Um automático e um opcional do mesmo jogador disparam juntos | Ambos aparecem. Selecionar o automático aplica o efeito. Selecionar o opcional permite pagar ou recusar. A ordem escolhida vale para a resolução e os custos são atualizados antes do próximo efeito. |
| Pagamento inválido ou reenvio de escolha consumida | Retorna `paymentInvalid` ou `staleTriggeredEffectChoice`, respectivamente. Estado e RNG permanecem intactos. |

#### Cenários para revisar e validar

| Cenário | Resultado esperado |
| --- | --- |
| Revelação de deck misto em save v8 | Ordem relativa original preservada, reserva de combate entra no fundo, escolha antiga permanece aberta e RNG só avança por sorteios das ações. |
| Celeridade empatada e dois inimigos idênticos | Inimigos agem primeiro na ordem impressa e têm IDs distintos. Mudança de Celeridade só reordena no ciclo seguinte. |
| 0 PA, habilidade com custo e ataque | Habilidade paga uma vez, ataque básico continua disponível e cartas gastas como custo permanecem descartadas. Recarga bloqueia uso pelo intervalo de §17.1. |
| Habilidade fora de combate como única opção de Preparar, com 0 PA | `usableAbilities` contém a habilidade e `availableActions` inclui `prepare`. Após o primeiro pagamento no encontro, a lista fica vazia e repetir o uso retorna 409 `eventPaymentStarted`. Entrar no combate zera a recarga anterior. |
| Catálogo legado e habilidade restrita | Habilidade com `id` sem campo obrigatório ou desfecho com `steps: null` retorna `CONTENT_INVALID`. Variantes legadas continuam legíveis e `steps: []` é executável. Habilidade restrita fica indisponível com a classe inativa, mesmo com equipamento em uso. Limiar ausente ou nulo usa o padrão e `0` é uma sobrescrita. |
| Pagamento automático e escolha de mão, slot e recursos | O frontend monta o lote pelas quantidades projetadas. Uma escolha compartilhada que excede o saldo ou repete uma cópia recebe `paymentInvalid` sem consumir o sorteio automático, mudar o estado ou salvar. |
| Revelação com vitória ou derrota imediata | O POST traz `combat: null` e o lote começa em `combatStarted` com carta e participantes, segue em ordem de resolução e termina em `combatEnded`. O GET mantém o resultado e omite o lote. |
| Área, Precisão zero, elemento e Reflexão | Área dispensa rolagem, ataque dirigido com Precisão zero erra sem RNG, e a resposta traz dano final e refletido na ordem de resolução. |
| Suporte com aliado ferido e Canalizada após dano | IA usa a habilidade de apoio elegível e mantém o ataque básico. Dano recebido altera as cargas conforme a habilidade. |
| Fuga falha e limite em Sem fuga | Falha custa Vigor e concede ataque livre. Limite encerra sem rolagem, cobra a perda de Pico e pula recompensas e coisa ruim. |
| Último inimigo, Reflexão fatal e inventário cheio | Vitória com `playerDown: true`. Com escolha pendente, GET em sessão ativa traz `down: true` e `availableActions: ['resolveReward']`. Manter ou deixar avança o desfecho. Após a última escolha, `availableActions: []`. Em derrota, coisa ruim executada uma única vez. |
| Turno obsoleto após recarga | 409 `staleCombatTurn` e preservação de estado, RNG e `savedAt`. A intenção com o turno atual prossegue. |

### FEAT-14 — Nocaute, spawn e respawn — `validado`

Base: README §§7.3–7.4, 12.2, 19.2, 19.5, 20 e Apêndice A, ROADMAP v0.64 e SPEC-FRONTEND v0.81 (REQ-63 a REQ-65). Esta seção define as extensões às FEATs 03, 06–08 e 11–13. A preparação da FEAT-06 coloca todos na cidade inicial com `zoneId` e `respawnZoneId` iguais. Quando a entrada em outra dimensão estiver disponível, ambos passam à cidade inicial do novo mapa.

#### Salvar ponto de respawn

`POST /parties/:partyId/actions` aceita `{ "type": "saveRespawnPoint" }` na união `PartyAction` e devolve `200 PartyActionResponse`. Custa 1 PA, grava a zona atual em `player.respawnZoneId` e preserva a posição. Salvar a mesma zona novamente é permitido e custa 1 PA. O GET devolve o ponto persistido. Em sessão ativa, somente o membro da vez, de pé, fora de combate e sem escolha pendente recebe a ação em `availableActions` quando está em Urbana e tem pelo menos 1 PA. A ação entra imediatamente antes de `startEvent` ou, quando este estiver ausente, imediatamente antes de `endTurn`.

Ordem das recusas:

1. Grupo inexistente → 404 `PARTY_NOT_FOUND`.
2. Forma inválida → 400 `ACTION_INVALID`, seguindo §3 FEAT-07. Qualquer campo além de `type`, inclusive `zoneId`, recebe `unknownKey`.
3. Sessão inativa → 409 `PARTY_SESSION_NOT_ACTIVE`.
4. Combate ativo → 409 `ACTION_NOT_ALLOWED` / `combatInProgress`. Escolha de encontro ou recompensa aberta → `choicePending`. Membro da vez caído → `playerDown`. A rota usa o membro da vez e o payload dispensa ID de membro.
5. Sem PA → 409 `ACTION_NOT_ALLOWED` / `noActionPoints`. Fora de Urbana → 409 `ACTION_NOT_ALLOWED` / `zoneActionUnavailable`.

Recusas preservam estado, `savedAt` e RNG.

#### Nocaute e projeção

`down` indica que o jogador ainda está caído, com 0 PV. `lastCombatResult.playerDown` registra a queda naquele combate e continua verdadeiro após o respawn. `combatUpdates` mantém o formato da FEAT-13 e relata somente as transições de combate da ação. O GET devolve o snapshot persistido sem esse lote. Para comunicar o respawn após recarga, `PlayerState` ganha o seguinte resumo persistido até o próximo nocaute:

```ts
interface KnockoutResult {
  id: string
  combatId: string | null
  respawnZoneId: string
  healthRestored: number
  peakLost: number
  vigorLost: number
  purseGoldLost: number
  roundAtKnockout: number
  roundAfterRespawn: number
}

// PlayerState
lastKnockout: KnockoutResult | null
skipNextTurn: boolean
```

`lastKnockout` descreve o nocaute concluído. O ID permanece estável em recarga e reabertura. As perdas registram somente a penalidade de nocaute, calculada sobre os saldos após o desfecho. `healthRestored` registra os PV no momento do respawn. A UI usa os campos atuais do jogador e de `turn` para os saldos e ações da vez.

1. Ao chegar a 0 PV em qualquer fluxo executável, inclusive custo de doação de vida, conclua a ação aceita e marque a queda. Em combate solo, aplique o resultado da FEAT-13 e projete `combat: null`. Em derrota, execute a coisa ruim. Na vitória por Reflexão fatal, execute a coisa boa, inclusive quando ela dispensa escolha. Fora de combate, conclua os passos restantes do efeito ou desfecho que causou a queda, na ordem da origem.
2. Se o desfecho parar para uma recompensa, mantenha `down: true`, a reserva da carta quando aplicável e os dados para continuar do próximo passo. Em sessão ativa, o dono recebe somente `resolveReward`, inclusive com 0 PA, após GET ou reabertura. Enquanto houver escolha, a vez permanece com o mesmo membro na mesma rodada. Ao terminar a última escolha, conclua o desfecho e faça o respawn na própria resposta. Quando o desfecho inteiro for automático, a resposta da ação fatal já traz o respawn.
3. Ao concluir o desfecho, avalie `keepPeakOnKnockout` entre os efeitos aplicáveis ao membro antes de expirar `untilKnockout`. O primeiro protege o Pico da penalidade de nocaute. Encerre os status ativos `untilKnockout` antes de recalcular os atributos. Aplique as perdas configuradas, recalcule vida máxima e modificadores com o novo Pico, aplique o teto de Vigor e restaure a vida no ponto salvo. A projeção volta a `down: false`.
4. Encerre a vez e descarte os PA restantes. No solo, o encerramento de uma vez na rodada R abre R+1. Passe automaticamente as rodadas de espera, inclusive os gatilhos normais de início e fim de vez e rodada para as durações, recargas e vitrines já disponíveis. Com espera padrão 1, R+1 transcorre sem ações do jogador e a resposta projeta a vez jogável em R+2 com PA renovados. Aplique a perda de ouro da bolsa uma vez durante o respawn, antes de avançar a vez.
5. Com mais de um participante, inclusive IA, avance pela ordem normal, marque `skipNextTurn: true` ao resolver o nocaute e consuma a marca quando chegar a próxima vez do membro, passando-a automaticamente. No solo a marca é sempre falsa. Em combate de grupo, o caído permanece no combate até o fim. Uma reanimação permitida nesse combate cancela o nocaute e suas penalidades. A validação desses fluxos depende das FEATs 20 e 22.

**Pagamento fatal com requisitos em aberto.** Se `payEventRequirement` for aceito, reduzir os PV a zero e deixar requisitos a pagar, grave o recibo da parte fatal e encerre a fase `encounter` por desistência automática. Use `resolution: "setback"` e `cause: "gaveUp"`, que nesta proposta também cobre a desistência forçada pelo nocaute. Aplique uma vez a perda de Pico da desistência e os passos de `badOutcome`. Os pagamentos aceitos, inclusive o fatal, ficam no resultado e mantêm seus efeitos e destinos. Ao concluir o revés, faça a reposição de atributos pagos e descarte a carta no descarte de eventos do tipo de zona de origem, conforme a FEAT-12. Depois conclua o respawn e a passagem de vez. A resposta é 200 com `randomEventEncounter: null`, `pendingRewards: []`, o recibo em `lastRandomEvent` e o jogador já recuperado no ponto salvo. Se o revés abrir recompensa pendente, o primeiro 200 mantém o encontro em `setback`, a carta reservada, o jogador caído e apenas `resolveReward` disponível. O último `resolveReward` conclui reposição, descarte, respawn e passagem de vez. Um pagamento recusado segue a reversão da FEAT-12. Se a parte fatal for a última e for aceita após as verificações, aplica-se o êxito normal antes do respawn.

**Cura depois da queda na mesma resolução.** Ao confirmar a queda, mantenha `health: 0` e `down: true` até o respawn ou uma reanimação permitida em combate de grupo. Um passo posterior de cura comum naquele efeito ou desfecho resolve com zero PV restaurados para o caído. Continue executando os passos seguintes na ordem, inclusive após uma escolha. Se houver pausa para recompensa, o POST, o GET e a reabertura continuam projetando `health: 0` e `down: true`. Ao concluir o desfecho, o respawn restaura os PV calculados pela regra de nocaute e muda `down` para falso na mesma transição.

Cada ação aceita persiste atomicamente o estado alcançado, inclusive o progresso do desfecho, as recompensas, o RNG e, se concluído, o respawn e a vez jogável. Saves existentes preservam `respawnZoneId`; quando ausente ou fora do mapa, use a cidade inicial da dimensão gravada. `lastKnockout` começa nulo e `skipNextTurn` começa falso. Para save da FEAT-13 com `down: true`, preserve a recompensa e o progresso já gravados. Se houver escolha, o respawn segue a última resolução. Se o desfecho já terminou, conclua e persista uma única vez a transição ao carregar o save para consulta ou reabertura, inclusive com sessão inativa no GET. A conclusão do save legado não reexecuta a coisa boa ou ruim e preserva `lastCombatResult`. A primeira gravação confirma o respawn, a rodada e o resumo juntos. Leituras e reaberturas posteriores retornam o estado gravado, com as ações filtradas pela sessão.

#### Laboratório

`GET /lab/config`, `PATCH /lab/config` e `POST /lab/config/reset` usam o contrato da FEAT-03. As chaves abaixo entram em `values`, `defaults` e `limits`. Os limites são inclusivos e aceitam inteiros.

| Chave | Unidade | Padrão | Limites |
|---|---|---:|---|
| `knockoutHealthPercent` | % da vida máxima recalculada | 10 | 1–100 |
| `knockoutPeakLossPercent` | % do Pico após o desfecho | 10 | 0–100 |
| `knockoutVigorCapPercent` | % do novo Pico | 50 | 0–100 |
| `soloKnockoutGoldLossPercent` | % do ouro na bolsa após o desfecho | 10 | 0–100 |
| `soloKnockoutWaitRounds` | rodadas completas após o fim da vez atual | 1 | 0–10 |

Arredonde cada percentual para baixo. A perda de Pico é zero com proteção ou percentual zero. Com percentual positivo, o mínimo da perda é 1, limitada ao Pico disponível. Vigor fica no menor valor entre o saldo após o desfecho e o teto calculado. A vida restaurada tem mínimo 1. Ouro perdido some da bolsa, com o cofre preservado pela penalidade solo. Espera zero deixa a vez jogável em R+1.

Configurações antigas do laboratório e snapshots de configuração dos grupos preenchem as chaves ausentes com os padrões da tabela, conservando as chaves gravadas. Ajustes do laboratório valem para novos grupos, que usam seu snapshot da configuração. PATCH inválido mantém a configuração inteira. Exemplo para `{ "knockoutHealthPercent": 0, "soloKnockoutWaitRounds": 1.5 }`:

```json
{"error":{"code":"LAB_CONFIG_INVALID","message":"Configuração do laboratório inválida.","details":{"fields":[{"field":"knockoutHealthPercent","reason":"outOfRange"},{"field":"soloKnockoutWaitRounds","reason":"notInteger"}]}}}
```

#### Respostas de referência para a T-68

Use uma fixture determinística com duas Urbanas conectadas, `fixture.gray-harbor` (cidade inicial) e `fixture.respawn-town`, e uma zona não Urbana alcançável da segunda. Os nomes e valores novos são propostos para a fixture. Os fragmentos abaixo mostram campos de respostas completas, com `M` como ID do membro. Cada cenário de queda parte da rodada 6, 2 PA, jogador fora da cidade salva, Pico 10, Vigor 9, vida base 20, bolsa 37 e cofre 80, sem outra fonte de ajuste nesses saldos. O laboratório usa os padrões.

| Cenário | Resposta de referência |
|---|---|
| Preparação, movimento e salvar | No primeiro GET, `zoneId = respawnZoneId = "fixture.gray-harbor"` e `lastKnockout: null`. Após mover para `fixture.respawn-town`, 2 PA e respawn ainda no porto. POST `saveRespawnPoint` → 200 com `zoneId: "fixture.respawn-town"`, `respawnZoneId: "fixture.respawn-town"`, 1 PA e `combatUpdates: []`. GET repete os valores persistidos. Repetir POST na mesma Urbana → 200, 0 PA e ação ausente. |
| Recusa | Em não Urbana com PA, 409 com o corpo abaixo. Em Urbana sem PA, mesmo corpo com `noActionPoints`. Enviar `zoneId` → 400 com `details.fields: [{ "field": "zoneId", "reason": "unknownKey" }]`. GET conserva estado e `savedAt`. |
| Doação fatal com requisito em aberto | No encontro `e1` de uma zona não Urbana, a cópia `h1` já pagou o requisito `attrs`. Há uma cópia `h2` no topo do deck de atributos. O jogador tem 2 PV. Envie `{ "type": "payEventRequirement", "encounterId": "e1", "requirementId": "life" }` para doar 2 PV, com o requisito `gold` ainda em aberto. O revés tira 5 de ouro. POST → 200 com `randomEventEncounter: null`, `pendingRewards: []`, `combatUpdates: []` e `lastRandomEvent` com `resolution: "setback"`, `cause: "gaveUp"`, recibos de `attrs` e `life` em ordem, `peakDelta: -1` e `replacement: { "requested": 1, "drawn": 1 }`. A mão recebe `h2`, `h1` fica no descarte de atributos e a carta do encontro vai ao descarte do tipo de zona de origem. O jogador volta à segunda Urbana com PV 2/21, `down: false`, Pico 8 (9 após desistência, menos 1 de nocaute), Vigor 4, bolsa 29, cofre 80 e vez jogável na rodada 8 com 3 PA. GET preserva esses valores. |
| Cura após 0 PV com recompensa pendente | No encontro `e2`, com 2 PV e inventário cheio, envie `{ "type": "giveUpEvent", "encounterId": "e2" }`. O revés executa, em ordem, perda de 2 PV, cura de 5 PV, oferta de uma cópia fixa de `fixture.pickaxe` e cura de 5 PV. POST → 200 com `randomEventEncounter.phase: "setback"`, escolha `reward-2` com `source: { "type": "randomEvent", "encounterId": "e2" }`, `health: 0`, `down: true`, `lastKnockout: null` no primeiro nocaute, `availableActions: ["resolveReward"]`, rodada 6 e 2 PA. GET e reabertura recuperam a mesma escolha e os mesmos PV. Envie `{ "type": "resolveReward", "rewardId": "reward-2", "choice": "leave" }`. A cópia vai ao limbo e a segunda cura também restaura zero PV. POST → 200 com encontro nulo, `pendingRewards: []`, revés em `lastRandomEvent`, respawn na segunda Urbana com PV 2/21, `down: false`, Pico 8, Vigor 4, bolsa 34, cofre 80, `lastKnockout.healthRestored: 2` e rodada 8 com 3 PA. |
| 0 PV fora de combate | Pagar 2 PV de doação tendo exatamente 2 PV, com efeito sem mudança nos saldos usados no exemplo → 200, `combatUpdates: []`, respawn na segunda Urbana, `down: false`, PV 2/21, Pico 9, Vigor 4, bolsa 34, cofre 80 e `lastKnockout.combatId: null`. |
| Derrota | Golpe inimigo fatal e coisa ruim que tira 5 de ouro → 200, `combat: null`, `lastCombatResult` com `resolution: "defeat"`, `cause: "playerDown"` e `playerDown: true`. Repete os valores do respawn fora de combate, exceto bolsa **29** (32 após a coisa ruim, desconto solo de 3) e `lastKnockout.combatId` igual ao ID do combate. O lote registra a sequência de combate da FEAT-13. |
| Reflexão fatal com escolha | O último inimigo cai antes da Reflexão fatal. Com inventário cheio, a coisa boa oferece uma cópia fixa. POST → 200 com `combat: null`, `lastCombatResult` com `resolution: "victory"`, `cause: "enemiesDefeated"` e `playerDown: true`, `health: 0`, `down: true`, rodada 6, 2 PA, `availableActions: ["resolveReward"]` e a entrada `pendingRewards` abaixo. GET ativo e reabertura recuperam a escolha com o mesmo ID. O POST `{ "type": "resolveReward", "rewardId": "reward-1", "choice": "leave" }` → 200, `pendingRewards: []`, `down: false`, mesmos saldos do respawn fora de combate, `lastKnockout.combatId: "combat-1"` e vitória preservada. A cópia fixa vai ao limbo. Com espaço para entrega automática, o POST da ação fatal já traz a vitória e o respawn. |

```json
{"error":{"code":"ACTION_NOT_ALLOWED","message":"Esta ação não é permitida agora.","details":{"reason":"zoneActionUnavailable"}}}
```

```json
{"pendingRewards":[{"id":"reward-1","memberId":"M","cardId":"fixture.pickaxe","origin":{"type":"fixed"},"source":{"type":"combatEvent","combatId":"combat-1"},"destination":"inventory","discardOptions":[{"cardId":"fixture.healing-potion","maxCopies":1}],"decisionDeadlineAt":null}]}
```

Exemplo de projeção solo após a conclusão da queda fora de combate, com travessia disponível e sem encontros disponíveis no deck urbano da fixture:

```json
{
  "turn": {"round":8,"memberId":"M","actionPoints":3},
  "player": {
    "zoneId":"fixture.respawn-town","respawnZoneId":"fixture.respawn-town",
    "down":false,"health":2,"maxHealth":21,"peak":9,"vigor":4,"gold":34,
    "vault":{"slots":[],"decks":[],"gold":80},
    "availableActions":["move","recover","adjustDeck","useVault","saveRespawnPoint","endTurn"],
    "skipNextTurn":false,
    "lastKnockout":{"id":"knockout-1","combatId":null,"respawnZoneId":"fixture.respawn-town","healthRestored":2,"peakLost":1,"vigorLost":5,"purseGoldLost":3,"roundAtKnockout":6,"roundAfterRespawn":8}
  }
}
```

No envelope real, `player` fica em `members[]`. Em uma variante para verificar a passagem de tempo, inclua um status com duas rodadas restantes e uma habilidade fora de combate com duas rodadas restantes de recarga, sem alterar os saldos do exemplo. Ao abrir a rodada 8, o status expirou, a recarga chegou a zero e a habilidade elegível volta a aparecer em `usableAbilities`, com `prepare` em `availableActions`. Confira a perda de 3 sobre 37 e `vault.gold: 80` no snapshot. Recarregue e reabra a sessão. O ID do nocaute, a rodada 8 e os saldos ficam iguais. Para os saves legados, reproduza também a vitória com escolha gravada e a derrota com a coisa ruim já aplicada. Confirme que o primeiro mantém a escolha e o segundo volta à vez jogável sem descontar os 5 de ouro novamente.

### FEAT-15 — Missões e progressão de classes — `validado`

Base: README §§3.4, 8.2–8.4, 12.2, 21 e Apêndice A. Primeira entrega para jogo solo. As formas e os limites desta seção foram aceitos pelo frontend para os REQ-66 a REQ-70. Os exemplos mostram recortes do `Party` completo devolvido pelas rotas existentes.

O frontend aceitou os ajustes e a regra de Pico de conclusão da v0.75.

#### Estado e intenções

```ts
type QuestLocation =
  | { type: 'zoneType'; zoneType: ZoneType }
  | { type: 'zoneTitle'; title: string }

type QuestOffer = { questCardId: string; title: string; summary: string }
type QuestCounter = { current: number; target: number }
type QuestObjectives = {
  randomEventSuccesses: QuestCounter
  combatVictories: QuestCounter
}
type OpenQuest = { questId: string; title: string } & (
  | { type: 'zoneQuest'; questCardId: string; originZoneId: string; stage: {
      index: number; text: string; location: QuestLocation;
      status: 'ready' | 'inProgress' | 'completed';
      objectives: QuestObjectives | null
    } }
  | { type: 'trialQuest'; classId: PlayerClass; specializationId: string; objectives: QuestObjectives }
  | { type: 'mentorQuest'; classId: PlayerClass; objectives: QuestObjectives }
)
type QuestAction =
  | { type: 'takeQuest'; questCardId: string }
  | { type: 'continueQuest' | 'finishQuest' | 'abandonQuest'; questId: string }
  | { type: 'takeTrialQuest'; classId: PlayerClass; specializationId: string }
  | { type: 'trainWithMentor'; classId: PlayerClass }

type QuestChoice = QuestAction & { actionPoints: number; gold: number }
type PlayerQuestState = {
  questBoard: QuestOffer[]
  openQuests: OpenQuest[]
  questChoices: QuestChoice[]
  specializations: { classId: PlayerClass; specializationId: string; deckLockMet: boolean }[]
}
```

`PlayerState` incorpora os quatro campos de `PlayerQuestState`. O quadro reflete a zona atual do membro, em ordem de vagas, e as missões abertas seguem a ordem de aceitação. Onde não há entradas, use listas vazias. `questChoices` traz somente intenções executáveis, com custos já calculados, inclusive 0 para ouro ou PA quando gratuito. O cliente envia apenas os campos de `QuestAction` a `POST /parties/:partyId/actions`. Os tipos correspondentes aparecem em `availableActions` quando houver pelo menos uma escolha. A ordem dos tipos segue §12.2, usando a ordem pegar, continuar, finalizar e provação para as ações agrupadas. Durante encontro, combate ou entrega pendente, as escolhas de missão ficam vazias.

Pegar, continuar, finalizar e pegar provação custam 1 PA. Abandonar custa 0 PA e exige a própria vez fora de combate. Mentor consome os PA restantes, com mínimo 1, e cobra `mentorBaseGoldCost × 2 ** (n - 1)`, onde `n` é o número atual de classes. Abandono devolve a carta ao fundo do deck de origem ou preenche a vaga de origem se o deck estiver vazio. Conclusão retira a carta da partida. Reaceitação gera outro `questId` e começa do zero.

O estado mantém `playerClasses` em ordem de aquisição e `deckLockMet` por classe. `specializations` segue a mesma ordem. Concessões começam com trava falsa, inclusive se a build atual já cumprir a trava. O próximo salvamento da build (Ajustar deck ou Usar cofre) checa cada trava. Os modificadores base em `modifiers` vêm da primeira classe ativa ou dos padrões do snapshot quando nenhuma está ativa. A capacidade de inventário continua vindo do snapshot. Provação e mentor são aceitos e finalizados em zona `urban` ou `inhabited`, respeitando os requisitos de §§8.3–8.4. O limite geral inclui a genérica. Apenas uma genérica pode ficar aberta.

#### Progresso e entrega

- Uma etapa de contadores começa em zero ao se tornar a etapa atual e só conta desfechos a partir daí. Uma etapa de interação avança na ação Continuar, ou é concluída na ação Finalizar se for a última. Em uma etapa de contadores, Continuar ou Finalizar exige metas cumpridas. Para etapa de encontro, Continuar inicia a tentativa e marca a etapa `inProgress`. Vitória ou êxito marca a etapa `completed`. Depois, Continuar avança para a próxima etapa ou Finalizar conclui a missão. Derrota, revés ou fuga devolve a etapa a `ready` para nova tentativa. Essa separação entre tentativa e entrega da missão é parte da proposta.
- O POST que encerra o encontro aleatório com êxito ou o combate com vitória já aplica o progresso, mesmo quando abre `pendingRewards`. Para encontros aleatórios, isso é a transição para `success`, antes do recibo final. Para combate, isso é a gravação de `lastCombatResult` com `resolution: 'victory'`. Use o resultado e o estado do jogador no desfecho, antes do respawn. `resolveReward`, GET e reabertura preservam o progresso gravado. A transição persiste o resultado e seus incrementos atomicamente e conta cada desfecho uma vez.
- O êxito aleatório e a vitória de pé contam em todas as missões abertas elegíveis desde a aceitação, até as metas de cada contador. Vitória de combate da missão com o dono caído marca a etapa `completed` e mantém os contadores de vitórias do dono. O nocaute e a entrega seguem a FEAT-14.
- Finalizar missão de zona remove a missão e grava a conclusão no mesmo POST em que aplica ou inicia a entrega. Reutilize `pendingRewards` e `resolveReward`, com a variante de `source` `{ type: 'quest'; questId: string; questCardId: string }` para recompensa final da missão. Recompensas do encontro preservam a origem e a fonte das FEATs 12 e 13. A entrega pendente guarda o trabalho restante para a retomada.

#### Conteúdo e laboratório

```ts
type ZoneQuestStage = { location: QuestLocation; text: string } & (
  | { type: 'interaction' }
  | { type: 'objectives'; randomEventSuccesses: number; combatVictories: number }
  | { type: 'randomEvent'; eventCardId: string }
  | { type: 'combatEvent'; combat: QuestCombat }
)
type QuestCombat = {
  enemies: Enemy[]
  goodOutcome: CombatOutcome
  badOutcome: CombatOutcome
  noEscape: boolean
  escapeThreshold?: number | null
}
type ZoneQuestCard = {
  type: 'zoneQuest'; id: string; collectionId: string; title: string; summary: string
  stages: ZoneQuestStage[]
  rewards: RandomEventOutcomeStep[]
}
type SpecializationDefinition = {
  id: string; name: string; additionalAttributes: Attribute[];
  reinforcedAttributes: Attribute[]; effects: Effect[]
}
```

Adicionar `ZoneQuestCard` à união `Card` e `zoneQuest` a `CardType`, ao filtro e às contagens por tipo. A carta não tem raridade. No editor, `CardInput` segue o envelope da FEAT-31 e omite `id` e `collectionId` do payload da carta. `ZoneCard.questDeck: string[]` lista IDs em ordem inicial, sem repetições na dimensão. Ausência em conteúdo legado equivale a `[]`. O deck pertence à instância da zona. Cada carta e cada referência de etapa deve pertencer à coleção da dimensão. Títulos de destino devem identificar uma única zona no mapa da dimensão e tipos de destino devem existir nele. Uma etapa `randomEvent` referencia uma carta aleatória executável da mesma coleção. O POST de tentativa abre a antecipação da FEAT-12 com a carta reservada pela referência. `revealEvent` revela essa carta. A tentativa inteira, inclusive êxito, revés ou fuga, preserva a ordem e o conteúdo do deck e do descarte de eventos da zona. As recompensas ainda podem consumir o deck de recompensas conforme seus passos.

Uma etapa `combatEvent` abre o combate diretamente com os inimigos impressos em `stage.combat.enemies`, na ordem declarada. O bloco usa a validação executável da FEAT-13, com pelo menos um inimigo e caminhos de erro como `stages.1.combat.enemies.0.count`. `eventCardId` só é aceito para `randomEvent`. O combate preserva o deck e o descarte de eventos. `combat.cardId` e `lastCombatResult.cardId` identificam a carta de missão. A atualização `combatStarted` traz seu ID e título em `cardId` e `cardTitle`. O backend grava o vínculo do encontro ou combate com a instância da missão e o índice da etapa para aplicar o desfecho correto.

A recompensa final aceita passos de ganho de ouro, Pico ou cartas (fixas ou dos decks de recompensas), nas formas já definidas na FEAT-12. O texto da etapa comporta a fala de NPC.

Na missão de zona, os passos explícitos de Pico da recompensa final substituem o ganho padrão `zoneQuestPeakGain` do snapshot do grupo. Na ausência desses passos, aplica-se o padrão configurado. Provação e mentor usam `genericQuestPeakGain`. O Pico do encontro é uma fonte independente. O POST de `finishQuest` grava o ganho junto com a conclusão, uma única vez, inclusive quando a entrega de cartas fica pendente. O Vigor atual permanece igual. GET, reabertura e `resolveReward` preservam o ganho já gravado.

`ClassDefinition` e `ClassInput` ganham `specializations: SpecializationDefinition[]`. Catálogo legado usa lista vazia. Classe que oferece provação tem quatro opções com IDs distintos no escopo da classe e até dois atributos adicionais. A trava usa os mínimos dos essenciais da classe e soma o reforço configurado apenas aos atributos listados em `reinforcedAttributes`, um subconjunto sem repetições dos essenciais. Cada atributo adicional exige o mínimo configurado para adicionais. Clique e seleção no frontend usam as escolhas do backend. Validar estrutura e referências ao salvar e publicar conforme a FEAT-31. Referências de rascunho podem apontar para rascunhos existentes. Ao criar ou salvar um rascunho, conferir o destino contra as zonas existentes na coleção, inclusive rascunhos. Para publicar ou editar uma missão publicada, conferir as referências contra conteúdo publicado. O `validate-dimension` e a criação de grupo conferem também a coerência do conjunto de cartas publicadas usado no mapa. Exemplos de caminhos em `CONTENT_INVALID.details.fields` (com a mensagem pt-BR do editor): `stages.0.location.title`, `stages.1.eventCardId`, `questDeck.0`, `specializations.0.additionalAttributes`. Exclusão de conteúdo referenciado ou em uso segue os envelopes da FEAT-31.

As chaves abaixo são inteiras. GET `/lab/config` devolve `values`, `defaults` e `limits` no formato da FEAT-03. PATCH aplica o lote inteiro ou devolve `LAB_CONFIG_INVALID`; POST `/lab/config/reset` restaura os padrões. O grupo usa o snapshot da criação; save legado preenche chaves ausentes pelos padrões e começa com missões e especializações vazias.

| Chave | Padrão | Limites propostos |
| --- | ---: | --- |
| `questBoardSize` | 3 | 1–50 |
| `maxOpenQuests` | 3 | 1–50 |
| `trialMinPeak` | 30 | 0–1000 |
| `mentorBaseGoldCost` | 150 | 0–1000000 |
| `trialRandomEventTarget` | 3 | 0–1000 |
| `trialCombatTarget` | 3 | 0–1000 |
| `mentorRandomEventTarget` | 5 | 0–1000 |
| `mentorCombatTarget` | 5 | 0–1000 |
| `lockSpecializationAdditional` | 6 | 0–200 |
| `lockSpecializationReinforcement` | 4 | 0–200 |
| `zoneQuestPeakGain` | 3 | 0–1000 |
| `genericQuestPeakGain` | 5 | 0–1000 |

#### Recusas e respostas de referência

Forma inválida usa `ACTION_INVALID` com os motivos da rota de ações (`required`, `notString`, `unknownKey`, entre outros do envelope existente). Ações bem formadas recusadas usam `ACTION_NOT_ALLOWED` e `details.reason`: `questOfferUnavailable`, `questNotOpen`, `questWrongStage`, `questWrongZone`, `questObjectivesIncomplete`, `questLimitReached`, `genericQuestAlreadyOpen`, `questClassIneligible`, `questSpecializationIneligible`, `questPeakTooLow`, `notEnoughGold`, `noActionPoints`. Os bloqueios do encontro, do combate e de recompensa pendente seguem as seções existentes. Inclua em `details` o identificador pertinente da intenção (`questId`, `questCardId`, `classId`, `specializationId`) nas recusas específicas de alvo. Recusas preservam o save, os decks e o RNG.

| Cenário | Requisição e recorte esperado |
| --- | --- |
| Quadro e aceitação | `GET /parties/P` → 200 com quadro `[A,B,C]`, cada entrada com `questCardId`, `title` e `summary`, e 3 PA. Deck de origem tem D no topo. POST ações `{"type":"takeQuest","questCardId":"B"}` → 200 com quadro `[A,D,C]`, 2 PA e `openQuests[0]` = `{"questId":"q1","type":"zoneQuest","title":"Entrega","questCardId":"B","originZoneId":"Z1","stage":{"index":0,"text":"Entregue a mensagem","location":{"type":"zoneTitle","title":"Porto"},"status":"ready","objectives":null}}`. |
| Zona e conclusão | POST ações `{"type":"finishQuest","questId":"q1"}` em Z1 → 409 com `code: "ACTION_NOT_ALLOWED"`, `details: {"reason":"questWrongZone","questId":"q1"}`. GET mantém 2 PA e q1. No Porto com 1 PA, repetir o POST → 200, 0 PA e q1 removida. Para recompensa fixa sem espaço, `pendingRewards[0].source` = `{"type":"quest","questId":"q1","questCardId":"B"}`. Resolver com `{"type":"resolveReward","rewardId":"r1","choice":"leave"}` → 200, escolha removida e conclusão preservada. |
| Abandono e retomada | Em qualquer zona com 0 PA, POST ações `{"type":"abandonQuest","questId":"q1"}` → 200, q1 removida e 0 PA. Em campanha com quadro de origem cheio, B retorna ao fundo e o quadro permanece `[A,D,C]`. Com vaga e deck vazio, B entra na vaga; GET após voltar à origem mostra B. Aceitá-la novamente inicia a etapa 0 com novo ID. `POST /parties/P/session` após encerrar, e `GET /parties/P`, mostram o mesmo estado persistido, inclusive a escolha pendente se houver. |
| Provação e progresso simultâneo | A fixture define `knight` (Cavaleiro) em Guerreiro, com `additionalAttributes: ["wisdom"]` e `reinforcedAttributes: ["endurance"]`. Em Urbana com Pico 30, POST ações `{"type":"takeTrialQuest","classId":"warrior","specializationId":"knight"}` → 200, 1 PA gasto e contadores `{"randomEventSuccesses":{"current":0,"target":3},"combatVictories":{"current":0,"target":3}}`, mesmo com vitórias anteriores. Um êxito aleatório com recompensa pendente muda `randomEventSuccesses.current` para 1 na provação e na etapa de zona elegível no primeiro 200. GET e o POST do último `resolveReward` preservam 1. Finalizar cedo → 409 `questObjectivesIncomplete`; tentar outra genérica com vaga → 409 `genericQuestAlreadyOpen`; com três abertas e nenhuma genérica, tentar aceitar uma → 409 `questLimitReached`. |
| Vitória e nova tentativa | Com q1 em etapa de combate e provação com 1 vitória, o POST da Reflexão fatal que também derrota o último inimigo → 200, `lastCombatResult.resolution: "victory"`, `lastCombatResult.playerDown: true`, q1 `stage.status: "completed"` e provação em 1. Com recompensa pendente, o mesmo POST já traz esses campos e o último `resolveReward` completa o respawn mantendo a contagem. Derrota ou fuga bem-sucedida deixa q1 em `ready`. Vitória de pé avança o contador para 2. |
| Concessões e mentor | Finalizar a provação com ambos os contadores em 3 numa Urbana ou Habitada → 200, especialização permanente `{"classId":"warrior","specializationId":"knight","deckLockMet":false}`. Com 1 PA e as cópias disponíveis, POST `{"type":"adjustDeck","build":[{"cardId":"fixture.endurance-basic","copies":14},{"cardId":"fixture.strength-basic","copies":40},{"cardId":"fixture.wisdom-basic","copies":6}]}` → 200, 0 PA, Guerreiro e Cavaleiro com `deckLockMet: true`. Em uma vez posterior, com 2 PA e 200 de ouro e todas as classes especializadas, POST ações `{"type":"trainWithMentor","classId":"mage"}` → 200, 0 PA, 50 de ouro e missão do mentor com metas 5/5. Abandono mantém 50, e nova aceitação com PA sem ouro suficiente → 409 `notEnoughGold`. Em campanha com missão cumprida, Finalizar concede Mage inativo. Salvar build que ativa ambas as classes preserva os modificadores de Warrior; salvar outra que ativa só Mage usa os de Mage; salvar outra que desativa ambas usa os padrões. Reabrir preserva concessões, ordem e travas. |
| Laboratório | GET laboratório inclui `values.questBoardSize: 3` e `defaults.questBoardSize: 3` na instalação limpa. PATCH `{"questBoardSize":0}` → 400 `LAB_CONFIG_INVALID` com `details.fields: [{"field":"questBoardSize","reason":"outOfRange"}]`. PATCH `{"questBoardSize":4}` → 200 com valor 4 e padrão 3. Reset → 200 com valor 3. |

#### Tentativa e entrega em sequência

No exemplo, q1 tem duas etapas na zona atual e é a única missão aberta. A etapa 0 referencia um evento aleatório e a etapa 1 tem combate embutido. A zona está sem ofertas e o jogador está inelegível para provação e mentor. A vez começa com 3 PA. O evento referenciado exige apenas o pagamento `gold`, que o jogador pode fazer, e oferece uma carta fixa sem espaço. Os recortes de `questChoices` incluem todas as escolhas de missão desse cenário.

| Requisição ou transição | `turn.actionPoints` | Etapa de q1 | `questChoices` e desfecho |
| --- | ---: | --- | --- |
| GET `/parties/P` | 3 | 0, `ready` | `[{"type":"continueQuest","questId":"q1","actionPoints":1,"gold":0},{"type":"abandonQuest","questId":"q1","actionPoints":0,"gold":0}]` |
| POST ações `{"type":"continueQuest","questId":"q1"}` | 2 | 0, `inProgress` | `[]`. Abre o encontro e1. |
| POST ações `{"type":"revealEvent","encounterId":"e1"}`, depois `{"type":"payEventRequirement","encounterId":"e1","requirementId":"gold"}` | 2 | 0, `completed` no 200 do pagamento | `[]` enquanto `pendingRewards` contém r1. GET preserva o estado e a lista vazia. |
| POST ações `{"type":"resolveReward","rewardId":"r1","choice":"leave"}` | 2 | 0, `completed` | `[{"type":"continueQuest","questId":"q1","actionPoints":1,"gold":0},{"type":"abandonQuest","questId":"q1","actionPoints":0,"gold":0}]`. A entrega pendente está vazia. |
| POST ações `{"type":"continueQuest","questId":"q1"}` | 1 | 1, `ready` | `[{"type":"continueQuest","questId":"q1","actionPoints":1,"gold":0},{"type":"abandonQuest","questId":"q1","actionPoints":0,"gold":0}]`. Este POST só entrega a etapa intermediária. |
| POST ações `{"type":"continueQuest","questId":"q1"}`, seguido de vitória de pé sem recompensa pendente | 0 | 1, `inProgress` ao iniciar e `completed` no 200 da vitória | `[]` durante o combate. Após a vitória, apenas `[{"type":"abandonQuest","questId":"q1","actionPoints":0,"gold":0}]`, pois falta PA para finalizar. |
| POST ações `{"type":"endTurn"}` | 3 | 1, `completed` | `[{"type":"finishQuest","questId":"q1","actionPoints":1,"gold":0},{"type":"abandonQuest","questId":"q1","actionPoints":0,"gold":0}]`. |
| POST ações `{"type":"finishQuest","questId":"q1"}` | 2 | q1 removida | `[]`. A recompensa final acrescenta 5 de ouro à bolsa com espaço. |

#### Referências de conteúdo no editor

- Em `fixture`, Porto é uma zona publicada com título único, `fixture.wounded-traveler` é um evento aleatório publicado e executável, e `fixture.road-ambush` é uma carta publicada de combate. POST `/lab/content/collections/fixture/cards` com `{"slug":"help-at-the-port","type":"zoneQuest","title":"Ajuda no Porto","summary":"Socorra o viajante","stages":[{"type":"randomEvent","text":"Ajude o viajante","location":{"type":"zoneTitle","title":"Porto"},"eventCardId":"fixture.wounded-traveler"}],"rewards":[]}` → 201, `status: "draft"` e `card.id: "fixture.help-at-the-port"`. POST `/lab/content/cards/fixture.help-at-the-port/publish` → 200, `status: "published"`. Associada ao quadro de Porto, a etapa revela `fixture.wounded-traveler` ao enviar `revealEvent`. Em fixture determinística com `fixture.road-ambush` no topo do deck local, o próximo Iniciar evento e Revelar após a resolução da etapa revela `fixture.road-ambush`. A verificação do save confirma que a tentativa de missão manteve deck e descarte de eventos idênticos.
- Com o mesmo corpo e apenas `stages[0].eventCardId` trocado para `fixture.road-ambush`, PUT `/lab/content/cards/fixture.help-at-the-port` → 400 `CONTENT_INVALID` com `details.fields: [{"path":"stages.0.eventCardId","message":"A carta referenciada deve ser um evento aleatório executável da mesma coleção."}]`. A carta gravada conserva a referência anterior.
- Com o corpo válido e apenas `stages[0].location.title` trocado para `"Porto Inexistente"`, PUT na mesma rota → 400 `CONTENT_INVALID` com `details.fields: [{"path":"stages.0.location.title","message":"Não há uma zona com esse título na coleção."}]`. Esta é a validação do campo, feita no salvamento. Em uma coleção com duas zonas publicadas de título Porto e o restante do mapa válido, POST `/lab/content/collections/fixture/validate-dimension` → 200 com `{"valid":false,"problems":["A etapa 1 da missão fixture.help-at-the-port exige um título de zona único: Porto."]}`. Essa segunda operação verifica a unicidade no conjunto publicado. POST `/parties` para a mesma dimensão inválida → 409 `DIMENSION_INVALID` com o mesmo problema.

Troca de dimensão, ajudantes e recrutamento acompanham as FEATs correspondentes. O frontend aceitou na v0.71 a separação entre tentativa e entrega, o progresso no primeiro POST do desfecho e a vitória com dono caído. O frontend aceitou o combate embutido e os exemplos acrescentados na v0.72. O acordo libera a T-69 para cliente e fixtures MSW. A validação contra a API real fica para a etapa integrada.

### FEAT-16 — Mercado — `validado`

Regras: README 3.4 (a carta de zona lista o estoque e diz se há singles), 5.1–5.3, 6.3–6.6, 12.2 (Ir ao Mercado: 1 PA, repetível; Preparar e Usar cofre abrem booster), 24.1–24.5, 27, 28.1 e Apêndice A (linhas "Mercado" e "Guardar"); Apêndice B K5, K6, M4, O2, S3, C20, C25, F1, F2, F25. Base no backend: SPEC-BACKEND REQ-136 a REQ-144, D-114 a D-122.

**Fora desta FEAT:** Estábulo e espaço da montaria (FEAT-18); valorização por refino e encantamento e marcas de reparo na venda (FEAT-17); coleções estendidas e reprint (FEAT própria, a criar; até lá, só a coleção da dimensão é vigente); efeitos de desconto, de mais ouro na venda e `marketShowcaseModifier` (continua publicável e inerte, como os efeitos não executados da FEAT-13).

**Decisões que o frontend precisa saber:**
- **Ir ao Mercado é um lote**, como o Usar cofre (FEAT-32): um pedido com a lista de operações, aplicadas em ordem, por 1 PA. Se uma falha, nada muda (PA, ouro, cartas, vitrine e RNG) e o erro diz qual (`operationIndex`). A ação pode ser repetida na mesma vez.
- **Os preços vêm prontos** em `PlayerState.market` (estoque, boosters, vitrine, serviços e o valor de venda de cada carta vendável). O frontend não calcula preço, fator, escassez nem capacidade. Dentro de um lote, a vitrine pode mudar (compra de single repõe o slot): o resultado confirmado vem em `lastMarketVisit`.
- **Resultado pronto:** `lastMarketVisit` (o que cada operação comprou, vendeu ou pagou e o ouro perdido acima da bolsa) e `lastBoosterOpening` (as cartas que saíram do booster e para onde foram), no padrão do `lastScavenge`.
- **Capacidades efetivas:** `purseCapacity`, `vaultCapacity`, `vaultDeckSlots`, `vaultGoldCapacity` e `tcgFolderCapacity` passam a ser as do jogador (snapshot + expansões compradas). `inventoryCapacity` não muda.
- **A vitrine é do mercado, não do jogador:** quem chega depois vê o que sobrou. O sorteio é feito na criação do grupo e no fim de cada rodada (decaimento), pelo RNG do grupo, e é definitivo (README 28.1).

**Mudanças em outras seções:**
- **FEAT-03 (`validado`):** `GameConfigValues` ganha as 37 chaves abaixo; `LabConfigInvalidDetails.reason` ganha `sumMismatch`; `minAboveMax` vale também para o par do fator do mercado.
- **FEAT-04 (`validado`):** `AttributeCard` e `ItemCard` ganham `priceMultiplier`; `ItemCard` ganha `stockPrice`, `stockQuantity` e `boosterCollectionId`; `ZoneCard` ganha `market`. A `fixture` muda (abaixo).
- **FEAT-06 a FEAT-15 (`validado`):** `PlayerState` ganha `expansions`, `market`, `lastMarketVisit` e `lastBoosterOpening`; as capacidades viram efetivas; `PartyAction` ganha `VisitMarketAction`; `PrepareAction` e `VaultOperation` ganham `openBooster`; `availableActions` ganha `visitMarket` (ordem nova) e `prepare` entra também com booster no inventário; motivos novos em `ActionInvalidDetails` e `ActionNotAllowedDetails`. Saves de antes desta versão continuam: sem mercados sorteados (a zona com mercado mostra estoque e boosters, com fator 100 e sem vitrine), expansões em 0, `lastMarketVisit` e `lastBoosterOpening` `null`. **Cenários antigos mudam:** Porto Cinzento ganha `visitMarket`, então o `availableActions` esperado na cidade, com `actionPoints ≥ 1` e fora de escolha, ganha `visitMarket` depois das ações de missão de §21 (`takeQuest`…`takeTrialQuest`) e antes de `trainWithMentor`.
- **FEAT-12 (`validado`):** `PendingReward.source` ganha `{ type: 'booster'; boosterCardId: string }`; a origem dessas cópias é `{ type: 'fixed' }` (deixar → limbo).
- **FEAT-31 (`validado`):** o editor valida os campos novos (`CONTENT_INVALID`, `path` no campo); carta citada em `market.stock` de uma zona → `CONTENT_REFERENCED` ao excluir ou renomear; cartas no pool e nas vitrines de um save estão **em uso** (`CONTENT_IN_USE`).

#### Endpoints

| Método | Rota | Corpo | Sucesso | Erros |
|---|---|---|---|---|
| POST | `/parties/:partyId/actions` (FEAT-07) | `VisitMarketAction`, `PrepareAction` (`openBooster`), `UseVaultAction` (`openBooster`) | `200` `Party` | os da FEAT-07 |

Ordem das conferências do `visitMarket`: 404 → pedido malformado (400) → sem sessão (409 `PARTY_SESSION_NOT_ACTIVE`) → escolha aberta (`choicePending`, FEAT-12) → `noActionPoints` → `zoneActionUnavailable` → regra da **primeira operação** que falha, simulando em ordem. Em cada operação:
- `buyStock`: `notInMarketStock` → `notEnoughGold` → `inventoryFull`.
- `buyBooster`: `notMarketBooster` → `notEnoughGold` → `inventoryFull`.
- `buySingle`: `singlesUnavailable` → `showcaseSlotNotFound` → `showcaseSlotEmpty` → `notEnoughGold` → `inventoryFull` / `tcgFolderFull`.
- `sell`: `notInInventory` / `notInTcgFolder` → `notLotMultiple`.
- `buyExpansion`: `notEnoughGold`.

`openBooster` no `prepare` (gratuito, fora de encontro, combate e escolha pendente): `notInInventory` → `notBooster` → `tcgFolderFull` (menos de 8 vagas na pasta) → `boosterEmpty`. No `useVault`: `notInVault` → `notBooster` → `vaultFull` (menos de 8 slots livres) → `boosterEmpty`.

#### Tipos

```ts
interface GameConfigValues {
  // … chaves das FEATs 03 a 15 …
  // FEAT-16 (todas inteiras; ver tabela)
  singlesShowcaseSlots: number
  singlesDecayMax: number
  singlesPoolSize: number
  marketFactorMinPercent: number
  marketFactorMaxPercent: number
  singlesStockCommon: number; singlesStockUncommon: number; singlesStockRare: number
  singlesStockEpic: number; singlesStockLegendary: number
  singlesPriceCommon: number; singlesPriceUncommon: number; singlesPriceRare: number
  singlesPriceEpic: number; singlesPriceLegendary: number
  scarcityStepPercent: number
  treasureValueCommon: number; treasureValueUncommon: number; treasureValueRare: number
  treasureValueEpic: number; treasureValueLegendary: number
  boosterPrice: number
  boosterCardCount: number
  boosterSalePrice: number
  boosterChanceCommon: number; boosterChanceUncommon: number; boosterChanceRare: number
  boosterChanceEpic: number; boosterChanceLegendary: number // milésimos; soma = 1000
  vaultExpansionSlots: number; vaultExpansionBasePrice: number
  deckSlotExpansionSlots: number; deckSlotExpansionBasePrice: number
  tcgFolderExpansionSlots: number; tcgFolderExpansionBasePrice: number
  purseExpansionPricePercent: number
  vaultGoldExpansionPricePercent: number
}

interface LabConfigInvalidDetails {
  fields: {
    field: string | null
    reason: 'invalidBody' | 'unknownKey' | 'notInteger' | 'outOfRange' | 'minAboveMax'
      | 'sumMismatch' // FEAT-16: as 5 chances do booster não somam 1000; lista as 5 chaves
  }[]
}

interface AttributeCard {
  // … campos das FEATs 04 e 11 …
  /** FEAT-16. ×0,8 a ×1,5, até 2 casas decimais (README 24.4). Legado: 1. */
  priceMultiplier: number
}

interface ItemCard {
  // … campos das FEATs 04, 11 e 32 …
  /** FEAT-16. Como em EquipmentCard. Legado: 1. */
  priceMultiplier: number
  /** FEAT-16. Preço base de estoque (README 24.1), inteiro ≥ 1. Só em `consumable`, `material` e `tool`; `null` = não é carta de estoque. */
  stockPrice: number | null
  /** FEAT-16. Cópias entregues por compra no estoque e lote mínimo de venda (munição: 10). Inteiro ≥ 1; > 1 só com `stockPrice`. Legado: 1. */
  stockQuantity: number
  /** FEAT-16. Só em `itemCategory: "booster"` (obrigatório ali): a coleção de onde saem as cartas. Senão `null`. */
  boosterCollectionId: string | null
}

interface ZoneCard {
  // … campos das FEATs 04, 06 e 15 …
  /**
   * FEAT-16 (README 3.4, B O2). Presente se e só se `zoneActions` tem `visitMarket`; senão `null`.
   * `stock`: itens com `stockPrice`, de qualquer coleção, sem repetição, na ordem de exibição (pode ser vazio).
   * `singles`: se o mercado tem vitrine de singles.
   */
  market: { stock: string[]; singles: boolean } | null
}

type MarketExpansion = 'vaultSlots' | 'deckSlots' | 'tcgFolder' | 'purse' | 'vaultGold'

interface PlayerState {
  // … campos das FEATs 06 a 15 …
  /** FEAT-16. Expansões compradas (README 6.4, 24.5). Começa tudo 0. */
  expansions: Record<MarketExpansion, number>
  /** FEAT-16. Agora efetivos: snapshot + expansões. */
  purseCapacity: number      // purse × 2^expansions.purse
  vaultCapacity: number      // + vaultExpansionSlots × expansions.vaultSlots
  vaultDeckSlots: number     // + deckSlotExpansionSlots × expansions.deckSlots
  vaultGoldCapacity: number  // × 2^expansions.vaultGold
  tcgFolderCapacity: number  // + tcgFolderExpansionSlots × expansions.tcgFolder
  /** FEAT-16. Só para o membro da vez numa zona com `market`; senão `null`. */
  market: MarketView | null
  /** FEAT-16. Resultado do `visitMarket` aceito mais recente deste jogador; `null` na criação. Cada `visitMarket` aceito o substitui. */
  lastMarketVisit: MarketVisitResult | null
  /** FEAT-16. Resultado do `openBooster` aceito mais recente deste jogador; `null` na criação. */
  lastBoosterOpening: BoosterOpeningResult | null
  /**
   * Ordem sem mudança, com `visitMarket` depois das ações de missão de §21 e antes de `trainWithMentor`.
   * `visitMarket`: membro da vez, zona atual com `visitMarket`, `actionPoints ≥ 1`, fora de encontro, combate e escolha pendente.
   * `prepare` entra também quando há um booster no `inventory`.
   */
  availableActions: PartyActionType[]
}

interface MarketView {
  zoneId: string
  /** Fator do mercado em pontos percentuais (80 a 120 no padrão). Só informativo: os preços já o incluem. */
  factorPercent: number
  /** Na ordem de `market.stock`. `price` por compra; cada compra entrega `copiesPerPurchase` cópias. */
  stock: { cardId: string; price: number; copiesPerPurchase: number }[]
  /** Itens `booster` publicados cuja `boosterCollectionId` é a coleção vigente, em ordem de `cardId`. */
  boosters: { cardId: string; price: number }[]
  /** `null` = mercado sem singles. Senão `singlesShowcaseSlots` entradas, em ordem de `slotIndex`; `offer: null` = slot vazio. */
  showcase: { slotIndex: number; offer: { cardId: string; price: number; destination: 'inventory' | 'tcgFolder' } | null }[] | null
  /** Sempre as 5, nesta ordem: vaultSlots, deckSlots, tcgFolder, purse, vaultGold. `capacity` = capacidade depois da compra. */
  services: { expansion: MarketExpansion; price: number; capacity: number }[]
  /**
   * O que o jogador pode vender agora: inventário (na ordem dos slots, agregado por `cardId`) e depois a pasta de TCG.
   * `owned` = unidades naquele lugar; `lotSize` = `stockQuantity` da carta de estoque, senão 1; `price` = ouro por lote.
   */
  sellOffers: { source: 'inventory' | 'tcgFolder'; cardId: string; owned: number; lotSize: number; price: number }[]
}

interface MarketVisitResult {
  zoneId: string
  /** Uma entrada por operação, na ordem do lote. `gold` < 0 = pago; > 0 = recebido (antes do limite da bolsa). */
  results: MarketOperationResult[]
  /** Ouro de vendas que passou de `purseCapacity` e foi perdido (README 5.3). */
  goldLost: number
}

type MarketOperationResult =
  | { operation: 'buyStock'; cardId: string; quantity: number; copiesReceived: number; gold: number }
  | { operation: 'buyBooster'; cardId: string; quantity: number; gold: number }
  | { operation: 'buySingle'; slotIndex: number; cardId: string; destination: 'inventory' | 'tcgFolder'; gold: number }
  | { operation: 'sell'; source: 'inventory' | 'tcgFolder'; cardId: string; quantity: number; gold: number }
  | { operation: 'buyExpansion'; expansion: MarketExpansion; capacity: number; gold: number }

interface BoosterOpeningResult {
  boosterCardId: string
  via: 'prepare' | 'useVault'
  /** As cartas na ordem do sorteio (a última é o slot garantido). `pending` = foi para a entrega pendente (FEAT-12). */
  cards: { cardId: string; destination: 'tcgFolder' | 'inventory' | 'vault' | 'pending' }[]
}

type PartyAction = /* … das FEATs 07 a 15 … */ | VisitMarketAction

/** Ir ao Mercado (README 12.2, 24). 1 PA; só numa zona com `visitMarket`; repetível. Operações aplicadas em ordem. */
interface VisitMarketAction {
  type: 'visitMarket'
  operations: MarketOperation[] // 1 a 50
}

type MarketOperation =
  /** `quantity` compras de um item de `market.stock` → inventário (cada compra entrega `stockQuantity` cópias). */
  | { operation: 'buyStock'; cardId: string; quantity: number }
  /** `quantity` boosters de `market.boosters` → inventário. */
  | { operation: 'buyBooster'; cardId: string; quantity: number }
  /** A carta do slot: atributo → pasta de TCG; equipamento/item → inventário. O slot é reposto na hora. */
  | { operation: 'buySingle'; slotIndex: number }
  /** Vende `quantity` unidades (múltiplo de `lotSize`). Do inventário: os slots de 1 cópia primeiro, como no `store` do cofre. */
  | { operation: 'sell'; source: 'inventory' | 'tcgFolder'; cardId: string; quantity: number }
  /** Expansão permanente (README 6.4, 24.5). */
  | { operation: 'buyExpansion'; expansion: MarketExpansion }
// `quantity`: inteiro ≥ 1. `slotIndex`: inteiro ≥ 0.

type PrepareAction = /* … equip, unequip, activate … */
  /** FEAT-16. Gratuita. Abre 1 booster do inventário: atributos → pasta; recursos → inventário (o que não couber abre a entrega pendente). Embalagem → limbo. */
  | { type: 'prepare'; operation: 'openBooster'; cardId: string }

type VaultOperation = /* … da FEAT-32 … */
  /** FEAT-16. Abre 1 booster de `vault.slots`; as cartas vão para `vault.slots`. Embalagem → limbo. */
  | { operation: 'openBooster'; cardId: string }

interface PendingReward {
  // … campos da FEAT-12; origem das cópias do booster: { type: 'fixed' } …
  source: /* … variantes das FEATs 12 e 15 … */ | { type: 'booster'; boosterCardId: string }
}

interface ActionInvalidDetails {
  fields: {
    field: string | null // ex.: "operations.0.slotIndex", "operations.1.source"
    reason: /* … motivos das FEATs 07 a 32 (inclui unknownOption, invalidLength, notNonNegativeInteger) … */
  }[]
}
// `source` fora de inventory|tcgFolder e `expansion` fora das 5 → `unknownOption`; `operation` desconhecida → `unknownOperation`.

interface ActionNotAllowedDetails {
  reason: /* … motivos existentes … */
    | 'notInMarketStock'      // FEAT-16: buyStock de carta fora do estoque deste mercado
    | 'notMarketBooster'      // FEAT-16: buyBooster de carta fora de `market.boosters`
    | 'singlesUnavailable'    // FEAT-16: buySingle num mercado sem singles
    | 'showcaseSlotNotFound'  // FEAT-16: slotIndex ≥ número de slots
    | 'showcaseSlotEmpty'     // FEAT-16: slot sem carta
    | 'notLotMultiple'        // FEAT-16: venda fora de múltiplo do lote
    | 'notBooster'            // FEAT-16: openBooster de carta que não é booster
    | 'boosterEmpty'          // FEAT-16: a coleção do booster não tem nenhuma carta elegível publicada
  // reusados: notEnoughGold, inventoryFull, tcgFolderFull, notInInventory, notInTcgFolder, notInVault, vaultFull, choicePending
  cardId?: string
  operationIndex?: number // visitMarket e useVault
}
```

**Preços** (SPEC D-119: conta com inteiros e arredonda só no fim). Compra para cima; venda para baixo com mínimo 1 por unidade ou lote.
- Estoque: ⌈`stockPrice` × fator⌉ por compra.
- Booster: `boosterPrice`, sem fator.
- Single: ⌈preço base da raridade × `priceMultiplier` × fator × (1 + `scarcityStepPercent` × cópias já saídas da carta)⌉.
- Venda de carta de estoque: ⌊50% × `stockPrice`⌋ por lote de `stockQuantity`; tesouro: `treasureValue…` da raridade; booster: `boosterSalePrice`; demais: ⌊50% × preço base da raridade × `priceMultiplier`⌋. Sem fator nem escassez (README 24.2).
- Serviços: `vaultSlots`, `deckSlots`, `tcgFolder` custam base × 2^(compras feitas); `purse` custa ⌈capacidade atual × `purseExpansionPricePercent` ÷ 100⌉; `vaultGold`, ⌈capacidade atual × `vaultGoldExpansionPricePercent` ÷ 100⌉.

**Laboratório:** chaves inteiras, nos formatos de `values`, `defaults` e `limits` da FEAT-03. PATCH aplica o lote inteiro ou devolve `LAB_CONFIG_INVALID`. Snapshots de grupos existentes ganham os padrões nas chaves ausentes.

| Chave | Padrão | Limites |
|---|---:|---|
| `singlesShowcaseSlots` | 4 | 1–20 |
| `singlesDecayMax` (D20 ≤ valor tira a carta) | 3 | 0–20 |
| `singlesPoolSize` | 20 | 1–1000 |
| `marketFactorMinPercent` / `marketFactorMaxPercent` | 80 / 120 | 1–1000 cada (`min ≤ max`, senão `minAboveMax` nas duas) |
| `singlesStockCommon` … `Legendary` | 6 / 4 / 2 / 1 / 1 | 1–100 cada |
| `singlesPriceCommon` … `Legendary` | 5 / 15 / 45 / 130 / 370 | 1–1000000 cada |
| `scarcityStepPercent` | 10 | 0–1000 |
| `treasureValueCommon` … `Legendary` | 10 / 25 / 60 / 150 / 400 | 1–1000000 cada |
| `boosterPrice` / `boosterSalePrice` | 30 / 15 | 0–1000000 / 1–1000000 |
| `boosterCardCount` | 8 | 1–50 |
| `boosterChanceCommon` … `Legendary` (milésimos) | 600 / 250 / 110 / 35 / 5 | 0–1000 cada; soma 1000 (senão `sumMismatch` nas cinco) |
| `vaultExpansionSlots` / `vaultExpansionBasePrice` | 5 / 50 | 1–1000 / 0–1000000 |
| `deckSlotExpansionSlots` / `deckSlotExpansionBasePrice` | 1 / 100 | 1–100 / 0–1000000 |
| `tcgFolderExpansionSlots` / `tcgFolderExpansionBasePrice` | 10 / 60 | 1–1000 / 0–1000000 |
| `purseExpansionPricePercent` / `vaultGoldExpansionPricePercent` | 50 / 25 | 0–1000 cada |

O "8" do `openBooster` (vagas exigidas) é `boosterCardCount`.

**`CONTENT_INVALID` dos campos novos** (editor, import e boot; `fields[].message` em pt-BR pronto do backend). Textos usados nos cenários:
- `priceMultiplier`: "O ajuste de preço deve estar entre 0,8 e 1,5, com até 2 casas decimais."
- `stockPrice`: "Só consumíveis, materiais e ferramentas têm preço de estoque."
- `stockQuantity`: "Lote maior que 1 exige preço de estoque."
- `boosterCollectionId`: "Booster precisa de uma coleção existente." / "Só boosters indicam coleção."
- `market`: "Zona com Ir ao Mercado precisa do mercado, e só ela."
- `market.stock.i`: "O item do estoque precisa ter preço de estoque." / "Item repetido no estoque." / "Carta inexistente."

Mensagem de `CONTENT_REFERENCED` para estoque: "Esta carta está no estoque do mercado de uma zona.".

#### Cenários de validação

Contra a `fixture` com as mudanças desta FEAT:
- `fixture.gray-harbor` ganha `visitMarket` (`zoneActions = ["startEvent", "scavenge", "useVault", "visitMarket", "saveRespawnPoint"]`) e `market = { "stock": ["fixture.healing-potion", "fixture.arrows", "fixture.fishing-rod"], "singles": true }`. As outras zonas: `market: null`.
- `fixture.healing-potion` ganha `stockPrice: 6`; `fixture.fishing-rod`, `stockPrice: 20`; `fixture.short-sword` passa a `priceMultiplier: 1.2`.
- Cartas novas (item): `fixture.arrows` (Flechas, `consumable`, `common`, `stockPrice: 3`, `stockQuantity: 10`) e `fixture.booster` (Booster de Teste, `booster`, `common`, `boosterCollectionId: "fixture"`). As demais cartas ganham os campos novos nos valores legados.
- `cardCounts.item` da `fixture` sobe 2.

Seja `G` criado com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }` com o laboratório em `{ "initialGold": 0, "marketFactorMinPercent": 115, "marketFactorMaxPercent": 115 }` (fator fixo), posto em sessão; `M` o membro e `/grants` a doação (FEAT-10). `A` = `fixture.arrows`, `P` = `fixture.healing-potion`, `F` = `fixture.fishing-rod`, `BO` = `fixture.booster`, `C` = `fixture.lucky-coin` (tesouro Incomum), `W` = `fixture.short-sword`, `STR` = `fixture.strength-basic`.

| Cenário | Requisição e recorte esperado |
|---|---|
| Estado inicial | `POST /parties` → `player.expansions` com as 5 em 0, `lastMarketVisit: null`, `lastBoosterOpening: null`, `availableActions` com `visitMarket` entre `useVault` e `saveRespawnPoint`. `market.factorPercent: 115`; `market.stock = [{ "cardId": P, "price": 7, "copiesPerPurchase": 1 }, { "cardId": A, "price": 4, "copiesPerPurchase": 10 }, { "cardId": F, "price": 23, "copiesPerPurchase": 1 }]`; `market.boosters = [{ "cardId": BO, "price": 30 }]`; `market.showcase` com 4 slots; `market.services = [{ "expansion": "vaultSlots", "price": 50, "capacity": 35 }, { "expansion": "deckSlots", "price": 100, "capacity": 11 }, { "expansion": "tcgFolder", "price": 60, "capacity": 40 }, { "expansion": "purse", "price": 150, "capacity": 600 }, { "expansion": "vaultGold", "price": 500, "capacity": 4000 }]`; `market.sellOffers: []`. |
| Estoque e lote | Com `gold: 100` (doação), `{ "type": "visitMarket", "operations": [{ "operation": "buyStock", "cardId": A, "quantity": 2 }] }` → 200, `gold: 92`, `inventory` com `{ "cardId": A, "quantity": 20 }`, `actionPoints: 2`, `lastMarketVisit.results = [{ "operation": "buyStock", "cardId": A, "quantity": 2, "copiesReceived": 20, "gold": -8 }]`, `sellOffers` com `{ "source": "inventory", "cardId": A, "owned": 20, "lotSize": 10, "price": 1 }`. Vender 15 de `A` → 409 `{ "reason": "notLotMultiple", "cardId": A, "operationIndex": 0 }`; vender 10 → 200, `gold: 93`. |
| Venda | Com `C`, `W` e 2 `STR` na pasta (doações): `sellOffers` traz `C` a 25, `W` a 3 e `{ "source": "tcgFolder", "cardId": STR, "owned": 2, "lotSize": 1, "price": 2 }`. Lote `[{sell C 1}, {sell W 1}, {sell tcgFolder STR 2}]` → 200 com `+25`, `+3` e `+4`, as cartas fora do inventário e da pasta. |
| Ouro perdido | Com `gold: 290` e `C` no inventário, vender `C` → 200, `gold: 300`, `lastMarketVisit.goldLost: 15`. |
| Lote recusado | Com `gold: 35`, `[{ "operation": "buyBooster", "cardId": BO, "quantity": 1 }, { "operation": "buyStock", "cardId": P, "quantity": 1 }]` → 409 `{ "reason": "notEnoughGold", "cardId": P, "operationIndex": 1 }`; GET mostra `gold: 35`, sem `BO` e os mesmos PA. `buyStock` de `fixture.pickaxe` → 409 `notInMarketStock`. |
| Single | Para o slot `i` com carta, `buySingle` com `slotIndex: i` e ouro bastante → 200, `gold` menos `showcase[i].offer.price`, a carta na pasta (atributo) ou no inventário (demais), `lastMarketVisit.results[0].cardId` = a carta comprada e o slot reposto (ou `offer: null`). Valor de referência: `W` (Comum, ×1,2) num mercado de fator 90 custa 6 sem saídas e 7 com 2 saídas. `slotIndex: 4` → 409 `showcaseSlotNotFound`; slot vazio → 409 `showcaseSlotEmpty`. |
| Expansões | Com `gold: 300`, `[{ "operation": "buyExpansion", "expansion": "vaultGold" }]` → 409 `notEnoughGold` (500 > 300). `[{ "operation": "buyExpansion", "expansion": "purse" }]` → 200, `gold: 150`, `purseCapacity: 600`, `expansions.purse: 1`, serviço `purse` a 300 com `capacity: 1200`. Com `gold: 110`, `[{buyExpansion vaultSlots}, {buyExpansion vaultSlots}]` → 409 `{ "reason": "notEnoughGold", "operationIndex": 1 }` (50 + 100 > 110). Reabrir a sessão preserva as expansões. |
| Abrir booster | Com `BO` no inventário, `prepare` em `availableActions` e `{ "type": "prepare", "operation": "openBooster", "cardId": BO }` → 200, `BO` fora do inventário, `lastBoosterOpening.via: "prepare"` com 8 cartas da `fixture` e os destinos `tcgFolder`/`inventory`, os PA sem mudança. Com 23 cartas na pasta (capacidade 30) → 409 `tcgFolderFull`. `openBooster` de `P` → 409 `notBooster`. |
| Booster no cofre | `{ "type": "useVault", "operations": [{ "operation": "store", "cardId": BO, "quantity": 1 }, { "operation": "openBooster", "cardId": BO }] }` → 200, as 8 cartas em `vault.slots`, `lastBoosterOpening.via: "useVault"`. Com 23 slots ocupados no cofre → 409 `{ "reason": "vaultFull", "operationIndex": 1 }`. |
| Formato | `operations: []` → 400 `fields = [{ "field": "operations", "reason": "invalidLength" }]`; `[{ "operation": "buySingle", "slotIndex": -1 }]` → `[{ "field": "operations.0.slotIndex", "reason": "notNonNegativeInteger" }]`; `[{ "operation": "sell", "source": "vault", "cardId": P, "quantity": 1 }]` → `[{ "field": "operations.0.source", "reason": "unknownOption" }]`; `[{ "operation": "haggle" }]` → `[{ "field": "operations.0.operation", "reason": "unknownOperation" }]`. |
| Fora do mercado | Depois de `move` para fora de Porto Cinzento: `market: null`, sem `visitMarket` em `availableActions`, `visitMarket` → 409 `zoneActionUnavailable`. Com 0 PA no Porto: `market` presente, sem `visitMarket`, e o POST → 409 `noActionPoints`. |
| Laboratório | GET inclui `values.boosterPrice: 30`, `defaults.singlesPoolSize: 20`. PATCH `{ "boosterChanceCommon": 700 }` → 400 com `fields` = as 5 chaves de chance com `sumMismatch`. PATCH `{ "marketFactorMinPercent": 130 }` → 400 com `minAboveMax` em `marketFactorMinPercent` e `marketFactorMaxPercent`. |
| Editor | PUT `fixture.pickaxe` com `stockPrice: 20` e `itemCategory: "relic"` → 400 `CONTENT_INVALID` com `{ "path": "stockPrice", "message": "Só consumíveis, materiais e ferramentas têm preço de estoque." }`. PUT `fixture.gray-harbor` com `market: null` → `{ "path": "market", "message": "Zona com Ir ao Mercado precisa do mercado, e só ela." }`. `DELETE /lab/content/cards/fixture.arrows` sem nenhum grupo → 409 `CONTENT_REFERENCED`. |

Só nos e2e do backend: sorteio exato do fator, do pool, da distribuição e da vitrine (`fixedRng`); decaimento no fim da rodada e na rodada do nocaute solo; saída do pool e novo pool; refazer a raridade sem elegíveis e `boosterEmpty`; entrega pendente com fonte `booster`; saves v2 a v8. Para a validação integrada (T-66), o backend entrega campanhas preparadas com a vitrine, os IDs e os resultados esperados.

### FEAT-17 — Ferreiro e Oficina do Artífice — `validado`

Regras: README 3.4 (a carta de zona lista os encantamentos do ferreiro), 5.1 (quebra e marca de reparo), 5.2 (Documentos), 8.2 (trava de classe), 8.8 (Ferreiro Arcano), 12.2 (Ir ao Ferreiro: todos os PA restantes; Oficina do Artífice: 1 PA), 16.1 (bônus de elemento), 24.2 (valorização na venda), 25 e Apêndice A (linhas "Artífice", "Ferreiro" e "Mercado"); Apêndice B 17, C4, C21, E26. Base no backend: SPEC-BACKEND REQ-145 a REQ-154, D-129 a D-134.

**Fora desta FEAT:** atender equipamento de outro jogador na Oficina e a aceitação do dono (README 25.5, 11.4: entram com o grupo; no solo, o Artífice atende só os próprios equipamentos); as especializações Engenhoqueiro, Inventor e Construtor e os efeitos que mudam custos, dados ou a regra de falha (continuam publicáveis e inertes, como os efeitos não executados da FEAT-13).

**Decisões que o frontend precisa saber:**
- **Cada cópia de equipamento tem estado** (`EquipmentState`: refino, encantamentos, marcas de reparo, quebrado). Ele aparece no equipamento em uso, no inventário e no cofre, e acompanha a cópia em todos os movimentos. Equipamento recebido de qualquer fonte chega com o estado padrão.
- **Ir ao Ferreiro e Oficina do Artífice são lotes**, como o Ir ao Mercado: um pedido com a lista de operações. O backend confere o lote inteiro **antes de rolar**, supondo que as operações anteriores dão certo. Se uma operação é recusada, nada muda (PA, ouro, cartas, RNG) e o erro diz qual (`operationIndex`). Aceito o lote, o backend executa em ordem e rola 1 D20 por teste. Uma falha não interrompe o lote, mas a operação que ficou impossível por causa dela volta `skipped`, sem custo (ex.: dois refinos seguidos e o 1º falhou).
- **Ir ao Ferreiro gasta todos os PA restantes** (mínimo 1). A Oficina gasta 1 PA e pode ser repetida na mesma vez.
- **Tudo chega pronto:** custos, limiares, bônus do Artífice e o que cada equipamento aceita vêm em `PlayerState.blacksmith`; o desfecho de cada operação (rolagem, sucesso, quebra, `skipped`) vem em `lastBlacksmithVisit`. Os modificadores efetivos e o valor de venda no mercado já incluem refino, encantamentos ligados e marcas de reparo. O frontend não calcula nada disso.
- **Lote de vários níveis (v0.84, pedido do FE):** como Ir ao Ferreiro gasta todos os PA, o jogador monta num lote só vários refinos e o encantamento que o refino libera. Para isso a projeção traz **cada nível seguinte** (`refineSteps`) e **os encantamentos que só cabem depois de refinar** (`enchantOptions[].requiresRefinement`). O frontend nunca calcula custo, limiar, quebra nem requisito de slot: lê esses valores. O cobrado vem de `lastBlacksmithVisit`.
- **Encantamento ligado/desligado:** cada encantamento aplicado traz `active`. Desligado (refino abaixo do requisito) não dá benefício nem valoriza a venda.

**Mudanças em outras seções:**
- **FEAT-03 (`validado`):** `GameConfigValues` ganha as 19 chaves abaixo.
- **FEAT-04 (`validado`):** `EquipmentCard.refinement.materials` passa de `RuleText` para `MaterialRequirement[]`; `EquipmentCard.enchantment` passa de `RuleText` para `{ slots }`; `ItemCard` ganha `recipe`; `ZoneCard` ganha `blacksmith`. A `fixture` muda (abaixo). **Conteúdo legado:** materiais em texto viram `materials: []` (o equipamento continua refinável, mas não publica nem refina até ganhar materiais); `enchantment` em texto vira `null`.
- **FEAT-10 e FEAT-32 (`validado`):** `PlayerState` ganha `equipmentStates`; `InventorySlot` e os slots do cofre ganham `equipmentState` (só em equipamento). No cofre, cópias com estado diferente do padrão ocupam slots próprios (não empilham com as de estado padrão). `effectiveModifiers` passa a incluir o refino e os encantamentos ligados; equipamento quebrado não conta (já valia no backend, agora visível).
- **FEAT-16 (`validado`):** `MarketView.sellOffers` passa a listar **cada equipamento do inventário em sua própria entrada**, já com o preço da REQ-154 (tipo abaixo, v0.84); `MarketOperation` `sell` de equipamento ganha `inventorySlotIndex` opcional (sem ele, vende primeiro as cópias de estado padrão).
- **FEAT-06 a FEAT-15 (`validado`):** `PartyAction` ganha `VisitBlacksmithAction` e `ArtificerWorkshopAction`; `availableActions` ganha `artificerWorkshop` e `visitBlacksmith` na ordem de `ZONE_ACTIONS` (`artificerWorkshop` depois de `abandonQuest`; `visitBlacksmith` antes de `visitMarket`); motivos novos em `ActionNotAllowedDetails`. Saves de antes desta versão continuam: estado padrão em todo equipamento, exceto `broken: true` no que já estava quebrado; `blacksmith` e `lastBlacksmithVisit` `null`. **Cenários antigos mudam:** Porto Cinzento ganha `visitBlacksmith`, então o `availableActions` esperado na cidade, com `actionPoints ≥ 1` e fora de escolha, ganha `visitBlacksmith` logo antes de `visitMarket`.
- **FEAT-31 (`validado`):** o editor valida os campos novos (`CONTENT_INVALID`, `path` no campo); carta citada em `refinement.materials`, `recipe` ou `blacksmith` → `CONTENT_REFERENCED` ao excluir ou renomear.

#### Endpoints

| Método | Rota | Corpo | Sucesso | Erros |
|---|---|---|---|---|
| POST | `/parties/:partyId/actions` (FEAT-07) | `VisitBlacksmithAction`, `ArtificerWorkshopAction` | `200` `Party` | os da FEAT-07 |

Ordem das conferências: 404 → pedido malformado (400) → sem sessão (409 `PARTY_SESSION_NOT_ACTIVE`) → escolha aberta (`choicePending`, FEAT-12) → em combate (`combatInProgress`, FEAT-13) → `noActionPoints` → `zoneActionUnavailable` (`visitBlacksmith` fora de zona com ferreiro) ou `artificerInactive` (`artificerWorkshop` sem Artífice ativo) → regra da **primeira operação** que falha, simulando em ordem. *(v0.84, pedido do FE: a v0.83 citava `eventActionBlock`, motivo que não existe no contrato; encontro aberto é `choicePending`, como nas FEATs 12 e 16.)* Em cada operação:
- alvo: `equipmentNotFound` (slot vazio, índice inexistente ou a carta ali não é equipamento).
- `repair`: `notBroken` → `notEnoughGold`.
- `refine`: `equipmentBroken` → `notRefinable` → `refinementMaterialsMissing` (equipamento sem materiais definidos) → `refineLevelMax` → `refineLevelTooHigh` (só na Oficina: acima de `artificerMaxRefineLevel`) → `materialsMissing` → `notEnoughGold`.
- `enchant` (só no ferreiro; na Oficina → `enchantNotAvailable`): `equipmentBroken` → `enchantmentNotOffered` → `notEnchantable` → `enchantSlotUnavailable` (nenhum slot do tipo com o refino exigido, nem `extra` possível) → `replaceIndexRequired` / `replaceIndexInvalid` → `materialsMissing` → `notEnoughGold`.
- `craft`: `notInInventory` → `recipeMissing` (carta não é documento com receita) → `materialsMissing` → `notEnoughGold` → `inventoryFull`.

#### Tipos

```ts
interface GameConfigValues {
  // … chaves das FEATs 03 a 16 …
  // FEAT-17 (todas inteiras; ver tabela)
  repairBaseGold: number; repairGoldPerLevel: number
  repairMarkPercent: number
  refineGoldPerLevel: number
  refineThreshold1to3: number; refineThreshold4to6: number; refineThreshold7to9: number; refineThreshold10: number
  refineBreakFromLevel: number
  refineBonusPercent: number
  enchantElementGold: number; enchantEffectGold: number
  enchantElementThreshold: number; enchantEffectThreshold: number
  saleRefinePercent: number; saleEnchantPercent: number
  artificerRepairDiscountPercent: number; artificerMaxRefineLevel: number; artificerD20Bonus: number
}

/** FEAT-17. Item `material` existente; `quantity` inteiro ≥ 1; sem `cardId` repetido na lista. */
interface MaterialRequirement { cardId: string; quantity: number }

interface EquipmentCard {
  // … campos das FEATs 04, 11, 13 e 16 …
  /** `null` = não refinável. `maxLevel` 1–10. `materials`: 1 conjunto por tentativa (README 25.2, B C21); não vazia para publicar. */
  refinement: { maxLevel: number; materials: MaterialRequirement[] } | null
  /**
   * `null` = não encantável. 1 ou mais slots; cada um aceita um tipo e exige um refino mínimo
   * (0–10, ≤ `refinement.maxLevel`; 0 se não refinável).
   */
  enchantment: { slots: { kind: EnchantmentKind; minRefinement: number }[] } | null
}

type EnchantmentKind = 'element' | 'effect'

interface ItemCard {
  // … campos das FEATs 04, 11, 16 e 32 …
  /** FEAT-17. Só em `itemCategory: "document"` (opcional ali); senão `null`. `materials` pode ser vazia; `gold` ≥ 0; `consumed` = a receita some ao criar. */
  recipe: { equipmentId: string; materials: MaterialRequirement[]; gold: number; consumed: boolean } | null
}

interface ZoneCard {
  // … campos das FEATs 04, 06, 15 e 16 …
  /** FEAT-17 (README 3.4, 25.3). Presente se e só se `zoneActions` tem `visitBlacksmith`; senão `null`. Lista pode ser vazia. */
  blacksmith: { enchantments: BlacksmithEnchantment[] } | null
}

/** `id` único na zona. Nunca habilidade da pool exclusiva de inimigos (README 17.5). */
type BlacksmithEnchantment =
  | { id: string; name: string; kind: 'element'; element: Element; bonusPercent: number /* 1–100 */; materials: MaterialRequirement[] }
  | { id: string; name: string; kind: 'effect'; effects: Effect[]; abilities: Ability[] /* ao menos um não vazio */; materials: MaterialRequirement[] }

/** FEAT-17. Estado de uma cópia de equipamento. Padrão: { refinement: 0, enchantments: [], repairMarks: 0, broken: false }. */
interface EquipmentState {
  refinement: number // 0–10
  enchantments: AppliedEnchantment[] // na ordem em que foram aplicados
  repairMarks: number // "Reparado ×N"
  broken: boolean
}

interface AppliedEnchantment {
  /** Cópia da definição no momento do encantamento (não muda se a carta de zona mudar). */
  enchantment: BlacksmithEnchantment
  zoneId: string
  /** Índice em `enchantment.slots` da carta; `null` = o encantamento extra do Ferreiro Arcano. */
  slotIndex: number | null
  /** Refino ≥ requisito do slot (o extra está sempre ligado) e equipamento não quebrado. */
  active: boolean
}

interface InventorySlot {
  cardId: string
  quantity: number
  /** FEAT-17. Só em equipamento (sempre presente ali); ausente nas demais cartas. */
  equipmentState?: EquipmentState
}
// Os slots do cofre (`vault.slots`, FEAT-32) ganham o mesmo `equipmentState?`.

/** Onde está o equipamento que a operação atende. */
type EquipmentTarget =
  | { location: 'equipment'; slot: EquipmentSlot }
  | { location: 'inventory'; inventorySlotIndex: number }

interface PlayerState {
  // … campos das FEATs 06 a 16 …
  /** FEAT-17. Estado do equipamento em uso; `null` onde `equipment[slot]` é `null`. */
  equipmentStates: Record<EquipmentSlot, EquipmentState | null>
  /** FEAT-17. Para o membro da vez numa zona com ferreiro **ou** com Artífice ativo; senão `null`. */
  blacksmith: BlacksmithView | null
  /** FEAT-17. Resultado do `visitBlacksmith` ou `artificerWorkshop` aceito mais recente; `null` na criação. */
  lastBlacksmithVisit: BlacksmithVisitResult | null
  /**
   * `artificerWorkshop`: membro da vez com Artífice ativo, `actionPoints ≥ 1`, fora de encontro, combate e escolha pendente, em qualquer zona.
   * `visitBlacksmith`: membro da vez, zona atual com `visitBlacksmith`, `actionPoints ≥ 1`, fora de encontro, combate e escolha pendente.
   */
  availableActions: PartyActionType[]
}

interface BlacksmithView {
  /** `null` = a zona não tem ferreiro (só a Oficina está disponível). */
  zoneId: string | null
  /** Os dois locais, com os valores de cada um. `workshop` é `null` sem Artífice ativo; `blacksmith`, `null` fora de zona com ferreiro. */
  blacksmith: ServiceView | null
  workshop: ServiceView | null
  /** Encantamentos da zona, na ordem da carta (vazio fora do ferreiro). */
  enchantments: { enchantment: BlacksmithEnchantment; gold: number; threshold: number }[]
  /** Documentos com receita no inventário, na ordem dos slots. `canCraft` = materiais e ouro bastam agora. */
  recipes: { inventorySlotIndex: number; cardId: string; equipmentId: string; materials: MaterialRequirement[]; gold: number; consumed: boolean; canCraft: boolean }[]
}

interface ServiceView {
  /** Cada equipamento em uso (ordem de `EquipmentSlot`) e depois os do inventário (ordem dos slots). */
  equipment: {
    target: EquipmentTarget
    cardId: string
    state: EquipmentState
    /** `null` = não quebrado. */
    repair: { gold: number } | null
    /**
     * v0.84 (pedido do FE; substitui `refine`). Cada nível seguinte, do refino atual + 1 até `refinement.maxLevel`
     * (na Oficina, até `artificerMaxRefineLevel`), em ordem crescente. `[]` = não refinável aqui (não refinável,
     * quebrado, no máximo, sem materiais ou no teto da Oficina). Valores supondo os níveis anteriores alcançados.
     */
    refineSteps: { targetLevel: number; materials: MaterialRequirement[]; gold: number; threshold: number; d20Bonus: number; breaksOnFailure: boolean }[]
    /**
     * Ids de `enchantments` que cabem neste equipamento; `replaceRequired` = precisa de `replaceIndex`; `extra` = só cabe como
     * encantamento extra. v0.84 (pedido do FE): `requiresRefinement` = refino mínimo para caber (0 = cabe agora); inclui os que só
     * cabem depois de refinar até um nível de `refineSteps`. Sempre `[]` na Oficina.
     */
    enchantOptions: { enchantmentId: string; replaceRequired: boolean; extra: boolean; requiresRefinement: number }[]
  }[]
}
// threshold 0 = sem rolagem (sucesso automático). d20Bonus = artificerD20Bonus com Artífice ativo, senão 0.

interface BlacksmithVisitResult {
  source: 'blacksmith' | 'workshop'
  zoneId: string
  actionPointsSpent: number
  /** Uma entrada por operação, na ordem do lote. `gold` ≤ 0 = pago. */
  results: BlacksmithOperationResult[]
}

type BlacksmithOperationResult =
  | { operation: 'repair'; target: EquipmentTarget; cardId: string; gold: number; repairMarks: number; skipped: boolean }
  | { operation: 'refine'; target: EquipmentTarget; cardId: string; targetLevel: number; gold: number; roll: number | null; d20Bonus: number; threshold: number; success: boolean; broke: boolean; skipped: boolean }
  | { operation: 'enchant'; target: EquipmentTarget; cardId: string; enchantmentId: string; gold: number; roll: number | null; threshold: number; success: boolean; replaced: AppliedEnchantment | null; skipped: boolean }
  | { operation: 'craft'; recipeCardId: string; equipmentId: string; gold: number; inventorySlotIndex: number; skipped: boolean }
// `roll`: o D20 sem o bônus; `null` = sem rolagem. `skipped: true` → gold 0, success false, nada mudou.

/** FEAT-16, alterado (v0.84, pedido do FE). */
interface MarketView {
  // … demais campos da FEAT-16 …
  /**
   * Equipamento do inventário: uma entrada por cópia, com `inventorySlotIndex` (índice do slot) e `equipmentState`
   * (o estado dessa cópia); `owned: 1`, `lotSize: 1`. Demais cartas: como na FEAT-16, sem os dois campos.
   */
  sellOffers: { source: 'inventory' | 'tcgFolder'; cardId: string; owned: number; lotSize: number; price: number; inventorySlotIndex?: number; equipmentState?: EquipmentState }[]
}

type PartyAction = /* … das FEATs 07 a 16 … */ | VisitBlacksmithAction | ArtificerWorkshopAction

/** Ir ao Ferreiro (README 12.2, 25). Gasta todos os PA restantes; só numa zona com `visitBlacksmith`. */
interface VisitBlacksmithAction {
  type: 'visitBlacksmith'
  operations: BlacksmithOperation[] // 1 a 50
}

/** Oficina do Artífice (README 25.5). 1 PA; qualquer zona; repetível; sem `enchant`. */
interface ArtificerWorkshopAction {
  type: 'artificerWorkshop'
  operations: BlacksmithOperation[] // 1 a 50
}

type BlacksmithOperation =
  | { operation: 'repair'; target: EquipmentTarget }
  /** Sobe 1 nível. */
  | { operation: 'refine'; target: EquipmentTarget }
  /** `replaceIndex`: índice em `state.enchantments` a substituir; `extra`: usar o slot extra do Ferreiro Arcano. */
  | { operation: 'enchant'; target: EquipmentTarget; enchantmentId: string; replaceIndex?: number; extra?: boolean }
  /** O equipamento criado entra no fim do inventário com o estado padrão. */
  | { operation: 'craft'; inventorySlotIndex: number }
// `inventorySlotIndex` e `replaceIndex`: inteiro ≥ 0. `slot` fora de EquipmentSlot e `location` desconhecida → `unknownOption`.
// O `inventorySlotIndex` de cada operação vale para o inventário **antes do lote**; o backend acompanha as mudanças de posição.
// v0.84/v0.85 (pedido do FE, confirmado pelo BE): por isso, um equipamento criado por `craft` não pode ser alvo de outra operação do mesmo lote (o índice aponta para o inventário de antes do lote; um índice sem slot ali → `equipmentNotFound`).

interface ActionNotAllowedDetails {
  reason: /* … motivos existentes … */
    | 'artificerInactive'          // FEAT-17: artificerWorkshop sem Artífice ativo
    | 'equipmentNotFound'          // FEAT-17: alvo vazio ou não é equipamento
    | 'notBroken'                  // FEAT-17: repair de equipamento inteiro
    | 'equipmentBroken'            // FEAT-17: refine/enchant de equipamento quebrado
    | 'notRefinable'
    | 'refinementMaterialsMissing' // FEAT-17: refinável sem materiais definidos (conteúdo legado)
    | 'refineLevelMax'             // FEAT-17: já no maxLevel
    | 'refineLevelTooHigh'         // FEAT-17: Oficina acima de artificerMaxRefineLevel
    | 'enchantNotAvailable'        // FEAT-17: enchant na Oficina
    | 'enchantmentNotOffered'      // FEAT-17: enchantmentId fora da lista da zona
    | 'notEnchantable'
    | 'enchantSlotUnavailable'
    | 'replaceIndexRequired'
    | 'replaceIndexInvalid'
    | 'recipeMissing'
    | 'materialsMissing'
  // reusados: notEnoughGold, inventoryFull, notInInventory, choicePending, combatInProgress, noActionPoints, zoneActionUnavailable
  cardId?: string
  operationIndex?: number
}
```

**Custos e testes** (inteiros; arredondamento só no fim):
- Consertar: `repairBaseGold` + `repairGoldPerLevel` × refino (5 + 2 × nível). Na Oficina: ⌈custo × (100 − `artificerRepairDiscountPercent`) ÷ 100⌉ (ex.: +4 → 13 no ferreiro, 7 na Oficina). Tira `broken` e soma 1 a `repairMarks`.
- Refinar: 1 conjunto de `materials` + `refineGoldPerLevel` × nível desejado. Limiar pela faixa do nível desejado; `threshold` 0 = sem rolagem. Sucesso: D20 + `d20Bonus` ≥ limiar. Falha: perde materiais e ouro; com nível desejado ≥ `refineBreakFromLevel`, também quebra (o nível fica).
- Encantar: `materials` do encantamento + `enchantElementGold` ou `enchantEffectGold`. Sucesso: D20 ≥ `enchantElementThreshold` ou `enchantEffectThreshold` (sem bônus do Artífice; 0 = sem rolagem). Falha: perde materiais e ouro. Ferreiro Arcano ativo: `extra: true` coloca 1 encantamento a mais, sem requisito de refino, só no ferreiro e só nos próprios equipamentos (1 por equipamento).
- Criar: materiais e ouro da receita; a receita sai do inventário só se `consumed`.
- Modificador principal (o primeiro da carta): + refino × `refineBonusPercent`% do valor base, com decimais, arredondado só no fim do pipeline de README 7.4.
- Venda (README 24.2, 5.1): quebrado → 0; senão ⌊50% × preço base da raridade × `priceMultiplier` × (1 + `saleRefinePercent`% × refino + `saleEnchantPercent`% × encantamentos ligados) × max(0, 1 − `repairMarkPercent`% × `repairMarks`)⌋, mínimo 1 enquanto o fator de reparo for > 0.

**Laboratório:** chaves inteiras, nos formatos de `values`, `defaults` e `limits` da FEAT-03. Snapshots de grupos existentes ganham os padrões nas chaves ausentes.

| Chave | Padrão | Limites |
|---|---:|---|
| `repairBaseGold` / `repairGoldPerLevel` | 5 / 2 | 0–1000000 cada |
| `repairMarkPercent` | 12 | 0–100 |
| `refineGoldPerLevel` | 10 | 0–1000000 |
| `refineThreshold1to3` / `4to6` / `7to9` / `10` | 0 / 8 / 12 / 16 | 0–21 cada (0 = automático; 21 = impossível sem bônus) |
| `refineBreakFromLevel` | 7 | 1–11 (11 = nunca quebra) |
| `refineBonusPercent` | 5 | 0–1000 |
| `enchantElementGold` / `enchantEffectGold` | 50 / 100 | 0–1000000 cada |
| `enchantElementThreshold` / `enchantEffectThreshold` | 10 / 13 | 0–21 cada |
| `saleRefinePercent` / `saleEnchantPercent` | 8 / 20 | 0–1000 cada |
| `artificerRepairDiscountPercent` | 50 | 0–100 |
| `artificerMaxRefineLevel` | 6 | 0–10 |
| `artificerD20Bonus` | 2 | 0–20 |

**`CONTENT_INVALID` dos campos novos** (editor, import e boot; mensagens em pt-BR prontas do backend). Textos usados nos cenários:
- `refinement.materials`: "Equipamento refinável precisa dos materiais de refino."
- `refinement.materials.i.cardId`: "O material precisa ser um item da categoria material." / "Material repetido."
- `enchantment.slots.i.minRefinement`: "O refino mínimo não pode passar do refino máximo."
- `recipe`: "Só documentos têm receita."
- `recipe.equipmentId`: "A receita precisa criar um equipamento existente."
- `blacksmith`: "Zona com Ir ao Ferreiro precisa do ferreiro, e só ela."
- `blacksmith.enchantments.i.id`: "Encantamento repetido nesta zona."
- `blacksmith.enchantments.i.abilities.j`: "Habilidades exclusivas de inimigos não podem ser encantadas."

Mensagem de `CONTENT_REFERENCED` para materiais e receitas: "Esta carta é usada como material, receita ou encantamento de outra carta.".

#### Cenários de validação

Contra a `fixture` com as mudanças desta FEAT:
- `fixture.short-sword` ganha `refinement = { "maxLevel": 10, "materials": [{ "cardId": "fixture.iron-ore", "quantity": 1 }] }` e `enchantment = { "slots": [{ "kind": "element", "minRefinement": 2 }] }`.
- `fixture.blade-of-dusk` passa a `refinement.materials = [{ "cardId": "fixture.iron-ore", "quantity": 1 }]` e `enchantment: null`.
- Cartas novas (item): `fixture.ember-shard` (Fragmento de Brasa, `material`, `rare`) e `fixture.sword-blueprint` (Projeto: Espada Curta, `document`, `uncommon`, `recipe = { "equipmentId": "fixture.short-sword", "materials": [{ "cardId": "fixture.iron-ore", "quantity": 2 }], "gold": 15, "consumed": false }`). As demais cartas: `recipe: null`.
- `fixture.gray-harbor` ganha `visitBlacksmith` (`zoneActions = ["startEvent", "scavenge", "useVault", "visitBlacksmith", "visitMarket", "saveRespawnPoint"]`) e `blacksmith = { "enchantments": [{ "id": "ember-edge", "name": "Fio de Brasa", "kind": "element", "element": "fire", "bonusPercent": 10, "materials": [{ "cardId": "fixture.ember-shard", "quantity": 1 }] }] }`. As outras zonas: `blacksmith: null`.
- `cardCounts.item` da `fixture` sobe 2.

Seja `G` criado com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }` com o laboratório em `{ "initialGold": 0, "refineThreshold4to6": 21, "refineBreakFromLevel": 4, "enchantElementThreshold": 0 }` (refino até +3 e o encantamento sem rolagem; +4 sempre falha e quebra), posto em sessão, em Porto Cinzento com 3 PA; `M` o membro e `/grants` a doação (FEAT-10). `W` = `fixture.short-sword`, `O` = `fixture.iron-ore`, `E` = `fixture.ember-shard`, `B` = `fixture.sword-blueprint`. Doações: `W`, 4 `O`, 1 `E`, `gold: 300`; depois `prepare` equipa `W`.

| Cenário | Requisição e recorte esperado |
|---|---|
| Estado inicial | `equipmentStates.weapon = { "refinement": 0, "enchantments": [], "repairMarks": 0, "broken": false }`, `lastBlacksmithVisit: null`, `availableActions` com `visitBlacksmith` logo antes de `visitMarket` e sem `artificerWorkshop`. `blacksmith.zoneId: "fixture.gray-harbor"`, `blacksmith.workshop: null`, `blacksmith.enchantments = [{ "enchantment": <ember-edge>, "gold": 50, "threshold": 0 }]`, `blacksmith.blacksmith.equipment[0]` com `target = { "location": "equipment", "slot": "weapon" }`, `repair: null`, `refineSteps` com 10 itens (`targetLevel` 1 a 10), o 1º `{ "targetLevel": 1, "materials": [{ "cardId": O, "quantity": 1 }], "gold": 10, "threshold": 0, "d20Bonus": 0, "breaksOnFailure": false }` e o 4º `{ "targetLevel": 4, …, "gold": 40, "threshold": 21, "d20Bonus": 0, "breaksOnFailure": true }`; `enchantOptions = [{ "enchantmentId": "ember-edge", "replaceRequired": false, "extra": false, "requiresRefinement": 2 }]`. |
| Lote com falha e quebra | `{ "type": "visitBlacksmith", "operations": [refine weapon, refine weapon, enchant weapon "ember-edge", refine weapon, refine weapon] }` → 200. `results`: dois refinos com `success: true` e `roll: null` (−10, −20), o encantamento com `success: true`, `roll: null` e −50 (a validação supôs o refino +2), o 3º refino com `success: true` e −30. O 4º refino: `targetLevel: 4`, `threshold: 21`, `success: false`, `broke: true`, −40. Nenhuma operação volta `skipped` (o pedido tem 5 operações; o 4º refino é a 5ª). *(v0.87: a v0.84 citava um "5º refino `skipped`", uma 6ª operação que o pedido não envia; o backend segue o lote enviado, SPEC-BACKEND D-139 g.)* Depois: `gold: 150`, 0 `O` e 0 `E` no inventário, `actionPoints: 0`, `actionPointsSpent: 3`, `equipmentStates.weapon` com `refinement: 3`, `broken: true` e 1 encantamento com `slotIndex: 0` e `active: false` (quebrado). |
| Lote recusado | Na vez seguinte (3 PA, `gold: 150`), `[{ repair weapon }, { repair weapon }]` → 409 `{ "reason": "notBroken", "operationIndex": 1 }` (a validação supõe o 1º conserto); GET mostra o mesmo `gold`, os mesmos PA e `broken: true`. `[{ refine weapon }]` → 409 `{ "reason": "equipmentBroken", "operationIndex": 0 }`. |
| Consertar | `[{ "operation": "repair", "target": { "location": "equipment", "slot": "weapon" } }]` → 200, `gold: 139` (5 + 2 × 3), `equipmentStates.weapon` com `broken: false`, `repairMarks: 1`, encantamento `active: true`, `actionPoints: 0`. |
| Venda valorizada | Na vez seguinte, `prepare` desequipa `W` e o jogador vai ao mercado: `market.sellOffers` traz `W` com `inventorySlotIndex` dele, o mesmo `equipmentState` do `InventorySlot`, `owned: 1`, `lotSize: 1` e `price: 3` (⌊3 × (1 + 0,24 + 0,20) × 0,88⌋ = ⌊3,80⌋). |
| Criar | Com `B` e 2 `O` no inventário (doação) e `gold: 139`, `[{ "operation": "craft", "inventorySlotIndex": <B> }]` → 200, `gold: 124`, `O` some, `B` continua, um `W` novo no fim do inventário com o estado padrão. Sem `O` → 409 `materialsMissing`; `craft` apontando para `W` → 409 `recipeMissing`. |
| Oficina sem Artífice | `{ "type": "artificerWorkshop", "operations": [{ "operation": "repair", "target": { "location": "equipment", "slot": "weapon" } }] }` → 409 `artificerInactive`. |
| Fora do ferreiro | Depois de `move` para fora de Porto Cinzento: `blacksmith: null`, sem `visitBlacksmith`, e o POST → 409 `zoneActionUnavailable`. |
| Formato | `operations: []` → 400 `[{ "field": "operations", "reason": "invalidLength" }]`; `[{ "operation": "refine", "target": { "location": "bag", "slot": "weapon" } }]` → `[{ "field": "operations.0.target.location", "reason": "unknownOption" }]`; `[{ "operation": "craft", "inventorySlotIndex": -1 }]` → `[{ "field": "operations.0.inventorySlotIndex", "reason": "notNonNegativeInteger" }]`; `[{ "operation": "polish" }]` → `[{ "field": "operations.0.operation", "reason": "unknownOperation" }]`. |
| Laboratório | GET inclui `values.refineGoldPerLevel: 10`, `defaults.artificerMaxRefineLevel: 6`. PATCH `{ "refineThreshold10": 22 }` → 400 `outOfRange` em `refineThreshold10`. |
| Editor | PUT `fixture.short-sword` com `refinement.materials: []` → 400 `CONTENT_INVALID` com `{ "path": "refinement.materials", "message": "Equipamento refinável precisa dos materiais de refino." }`. PUT `fixture.gray-harbor` com `blacksmith: null` → `{ "path": "blacksmith", "message": "Zona com Ir ao Ferreiro precisa do ferreiro, e só ela." }`. `DELETE /lab/content/cards/fixture.ember-shard` sem nenhum grupo → 409 `CONTENT_REFERENCED`. |

Só nos e2e do backend: rolagens exatas com `fixedRng` (limiares padrão, +2 do Artífice, quebra a partir de +7); encantamento de efeito, substituição com `replaceIndex` e Ferreiro Arcano (`extra`); Oficina com Artífice ativo (1 PA, desconto, teto +6, `enchantNotAvailable`, repetição); estado no cofre; bônus de refino nos `effectiveModifiers` e de elemento no combate; saves v2 a v9. Para a validação integrada (T-73), o backend entrega campanhas preparadas com Artífice ativo e com Ferreiro Arcano, os IDs e os resultados esperados.

### FEAT-18 — Montarias e Estábulo — `validado`

Regras: README 3.4 (a carta de zona lista as montarias do Estábulo), 5.1 (equipamento guardado não funciona), 6.2, 6.3, 6.5, 6.6, 12.2 (Movimentar; Ir ao Mercado inclui o Estábulo), 24, 24.5, 26 e Apêndice A (linha "Montaria"); Apêndice B 26, D2, E5, E6, E21, J1, K6, M4, O2, S3, U1 e U2 (B.20, 2026-11-24). Base no backend: SPEC-BACKEND REQ-155 a REQ-163, D-142 a D-147.

**Fora desta FEAT:** negociar o conteúdo da montaria e qualquer coisa com montaria de outro jogador (grupo, README 22); saque de PvP (não existe); `moveDistanceBonus` e os efeitos "ao entrar nesta zona" continuam sem execução (a zona do meio do movimento só fica registrada); benefícios secundários que dependam de gatilhos ainda não executados ficam publicáveis e inertes.

**Decisões que o frontend precisa saber:**
- **Montaria é um tipo de carta novo** (`mount`): raridade, tipos, criatura, efeitos e habilidades. Sem categoria e sem `priceMultiplier`. Nunca aparece em booster nem na vitrine de singles.
- **O jogador tem no máximo 1** (`PlayerState.mount`), com inventário extra (+4 slots) e pasta extra (10 cartas). Os efeitos e habilidades da montaria valem como os de um equipamento em uso. Equipamento no inventário extra não funciona e guarda o seu `equipmentState`.
- **Estábulo dentro do Ir ao Mercado:** operações `buyMount` e `sellMount` no mesmo lote do `visitMarket` (1 PA, repetível, lote atômico). Só em zona Rural ou Habitada cujo `market.mounts` não esteja vazio. Preços prontos em `market.stable`.
- **Destino automático (Apêndice B U2):** o que chega (compra, single, booster, recompensa, doação, Vasculhar, Criar) vai ao inventário ou à pasta; o que não couber vai à montaria. O frontend não pergunta o destino. Para reorganizar, o jogador usa a transferência.
- **Transferir (Apêndice B U1):** operação gratuita da Preparar, só na própria vez, também com 0 PA, repetível. Vender, guardar no cofre, consumir materiais/itens e equipar usam **só** o inventário e a pasta: o jogador transfere antes.
- **Espaço somado:** as regras de espaço livre contam inventário + inventário extra e pasta + pasta extra (abrir booster, comprar single, arma que bloqueia escudo). Em Ajustar deck, as cartas da pasta extra entram no conjunto disponível; o que sai da build vai à pasta e, cheia, à pasta extra.
- **Movimentar com montaria:** até 2 zonas por 1 PA. `moveTargets` passa a incluir as zonas a 2 travessias; `moveRoutes` diz, para cada destino, se há travessia direta e as zonas do meio possíveis. `viaZoneId` é opcional; sem ele, a 1 travessia é movimento simples e, só a 2, o backend usa a primeira zona do meio em ordem de id.
- **Montaria ganha com montaria em uso** não é recebida e não abre escolha: volta ao deck de recompensas ou vai ao limbo (`lastRewardDelivery.disposition`).
- **Perder a montaria** (ativação `loseMount`): montaria, inventário extra e pasta extra vão ao limbo, sem escolha.
- **v0.89 (pedido do FE) — a montaria como origem:** efeitos e habilidades da montaria chegam com origem própria (`source: 'mount'`, `{ type: 'mount' }`, `{ type: 'mountAbility' }`) e a habilidade da montaria é usada sem `equipmentSlot` (`mountAbility: true`).
- **v0.89 (pedido do FE) — destino pronto:** todo campo de destino que hoje diz `inventory`/`tcgFolder` ganha `mountInventory`/`mountTcgFolder`, para a tela dizer onde a carta foi parar sem recalcular espaço.
- **v0.89 (pedido do FE) — descarte da recompensa pendente:** como o espaço é somado, `discardOptions` e o `keep` indicam de qual espaço sai cada cópia (`space`).

**Mudanças em outras seções:**
- **FEAT-03 (`validado`):** `GameConfigValues` ganha as 7 chaves abaixo.
- **FEAT-04 (`validado`):** `CardType` ganha `mount`; `Card` ganha `MountCard`; `CollectionSummary.cardCounts.mount`. `ZoneCard.market` ganha `mounts` (conteúdo legado lê `[]`).
- **FEAT-07 (`validado`):** `MoveAction` ganha `viaZoneId?`; `PlayerState` ganha `moveRoutes`.
- **FEAT-09 (`validado`):** `adjustDeck` usa a pasta extra (acima); `notOwned` passa a contar build + pasta + pasta extra, e `tcgFolderFull` vale quando o que sai não cabe nas duas.
- **FEAT-10 (`validado`):** `PlayerState` ganha `mount`; `PrepareAction` ganha `transferMount`; a doação do laboratório aceita carta `mount` (`LabGrantNoSpaceDetails.reason` ganha `mountAlreadyOwned`) e, com montaria, o que não cabe no inventário/pasta vai à montaria.
- **FEAT-11 (`validado`):** `Activation` ganha `{ kind: 'loseMount' }` (sem parâmetros; alvo: o próprio jogador). Pode ir em efeitos e habilidades de qualquer carta que aceite ativações. v0.89: `ActivatableEffect.source` ganha `'mount'`; `PrepareAction` `activate` aceita a carta da montaria.
- **FEAT-12 e FEAT-15 (`validado`):** recompensas (deck de recompensas, recompensas fixas de eventos e missões) aceitam carta `mount`. Montaria nunca gera `PendingReward`. v0.89: `PendingReward.destination`, `discardOptions` e `ResolveRewardAction` `keep` ganham os espaços da montaria (tipos abaixo).
- **FEAT-13 (`validado`):** v0.89: `CombatEffectOption.origin` e `TriggeredEffectOrigin` ganham as variantes da montaria; `CombatState.abilities`, `usableAbilities` e `abilityStates` ganham `mountAbility`; `useAbility` (combate) e `prepare` `useAbility` aceitam `mountAbility: true` no lugar de `equipmentSlot`.
- **FEAT-16 (`validado`):** `MarketView` ganha `stable`; `MarketOperation` e `MarketOperationResult` ganham `buyMount` e `sellMount`. `sellOffers` continua só com inventário e pasta. v0.89: `showcase[].offer.destination`, `MarketOperationResult` `buySingle`/`buyStock`/`buyBooster` e `BoosterOpeningResult.cards[].destination` ganham os espaços da montaria.
- **FEAT-31 (`validado`):** o editor valida a carta `mount` e `market.mounts`; montaria citada em `market.mounts` → `CONTENT_REFERENCED` ao excluir ou renomear.
- Saves de antes desta versão leem `mount: null`.

#### Endpoints

Nenhuma rota nova. `POST /parties/:partyId/actions` (FEAT-07) com `MoveAction` (alterada), `VisitMarketAction` (operações novas) e `PrepareAction` `transferMount`; `POST /lab/parties/:partyId/members/:memberId/grants` (FEAT-10) com carta `mount`; rotas do catálogo e do editor (FEAT-04, FEAT-31) com o tipo `mount`.

Ordem das conferências novas:
- `move`: as da FEAT-08 → `viaZoneId` sem montaria → `noMount` → destino fora de `moveTargets`, ou `viaZoneId` sem travessia com a zona atual e com o destino → `notConnected`. `viaZoneId` fora do mapa → 400 `zoneNotInMap` no campo `viaZoneId`.
- `buyMount` (dentro do lote do `visitMarket`): `mountNotOffered` (zona sem Estábulo ou `cardId` fora de `market.mounts`) → `mountAlreadyOwned` (inclusive comprada antes no mesmo lote) → `notEnoughGold`.
- `sellMount`: `noMount` → `mountNotEmpty`.
- `transferMount`: as da Preparar (vez, combate, escolha pendente) → `noMount` → `notOwned` (cópias insuficientes na origem; `inventorySlotIndex` vazio, de outra carta ou com `quantity` ≠ 1) → `inventoryFull` / `tcgFolderFull` (destino sem espaço).
- v0.89, `useAbility` com `mountAbility: true` (combate e Preparar): forma — enviar `equipmentSlot` e `mountAbility` juntos, ou nenhum dos dois → 400 `ACTION_INVALID`; regra — sem montaria → `noMount`; depois as conferências da FEAT-13.
- v0.89, `resolveReward` `keep`: `discard[].space` fora dos espaços do destino da recompensa → 400 `unknownOption`; cópias acima do que há naquele espaço → 409 `rewardDoesNotFit`.

#### Tipos

```ts
type CardType = /* … */ | 'mount'
type Card = /* … */ | MountCard

/** FEAT-18 (README 26). Sem categoria; o tipo não tem mecânica própria. */
interface MountCard {
  type: 'mount'
  id: string
  collectionId: string
  name: string
  flavorText: string | null
  rarity: Rarity
  /** 1 ou mais, sem repetição. */
  mountTypes: EnemyType[]
  /** Ex.: "Dragão Artefato". Não vazio. */
  creature: string
  /** Mesmas regras dos efeitos e habilidades de equipamento (FEATs 11 e 13). */
  effects: Effect[]
  abilities: Ability[]
}

interface ZoneCard {
  // … campos anteriores …
  /** FEAT-18: `mounts` = ids de cartas `mount` do Estábulo, de qualquer coleção, sem repetição; não vazia só em zona `rural` ou `inhabited`. */
  market: { stock: string[]; singles: boolean; mounts: string[] } | null
}

interface GameConfigValues {
  // … chaves das FEATs 03 a 17 …
  // FEAT-18
  mountPriceCommon: number; mountPriceUncommon: number; mountPriceRare: number; mountPriceEpic: number; mountPriceLegendary: number
  mountInventorySlots: number
  mountFolderCapacity: number
}

interface PlayerState {
  // … campos das FEATs 06 a 17 …
  /** FEAT-18. `null` = sem montaria. */
  mount: MountState | null
  /**
   * FEAT-18. Para cada destino de `moveTargets` (mesma ordem): `direct` = há travessia com a zona atual;
   * `via` = zonas do meio possíveis (travessia com a atual e com o destino), em ordem de id. Sem montaria, `via` é sempre `[]`.
   */
  moveRoutes: { zoneId: string; direct: boolean; via: string[] }[]
}

interface MountState {
  cardId: string
  /** Inventário extra: empilha como `inventory`; equipamento com `equipmentState`. */
  inventory: InventorySlot[]
  inventoryCapacity: number // mountInventorySlots
  /** Pasta extra: só atributos, como `tcgFolder`. */
  tcgFolder: { cardId: string; copies: number }[]
  tcgFolderCapacity: number // mountFolderCapacity (a expansão da pasta não muda)
}

/** FEAT-07, alterado. */
interface MoveAction {
  type: 'move'
  zoneId: string
  /** FEAT-18. Zona do meio; só com montaria. */
  viaZoneId?: string
}

type PrepareAction = /* … equip, unequip, activate, openBooster … */
  /**
   * FEAT-18 (Apêndice B U1). Gratuita. `toMount`: inventário → inventário extra ou pasta → pasta extra; `fromMount`: o contrário.
   * `inventorySlotIndex` (só `space: 'inventory'`): escolhe a cópia de equipamento pelo índice no espaço de origem; exige `quantity: 1`.
   * Sem ele, saem primeiro as cópias de estado padrão. O `equipmentState` vai junto.
   */
  | { type: 'prepare'; operation: 'transferMount'; direction: 'toMount' | 'fromMount'; space: 'inventory' | 'tcgFolder'; cardId: string; quantity: number; inventorySlotIndex?: number }

interface MarketView {
  // … campos das FEATs 16 e 17 …
  /** FEAT-18. Só em zona com Estábulo (`market.mounts` não vazio); senão `null`. */
  stable: {
    /** Na ordem de `market.mounts`. `price` = ⌈preço base da raridade × fator⌉. */
    offers: { cardId: string; price: number }[]
    /** Montaria atual: `price` = ⌊50% × preço base⌋, sem fator; `sellable` = inventário extra e pasta extra vazios. `null` sem montaria. */
    currentMount: { cardId: string; price: number; sellable: boolean } | null
  } | null
}

type MarketOperation = /* … */
  /** A montaria chega vazia. */
  | { operation: 'buyMount'; cardId: string }
  /** A montaria sai do jogo (não muda a oferta). */
  | { operation: 'sellMount' }

type MarketOperationResult = /* … */
  | { operation: 'buyMount'; cardId: string; gold: number }
  | { operation: 'sellMount'; cardId: string; gold: number }

type Activation = /* … */ | { kind: 'loseMount' }

interface LabGrantNoSpaceDetails {
  reason: 'inventoryFull' | 'tcgFolderFull' | 'mountAlreadyOwned' // FEAT-18
}

// ---------- v0.89 (pedidos do FE) ----------

/** Espaço onde a carta chegou ou de onde sai. */
type ReceiveSpace = 'inventory' | 'tcgFolder' | 'mountInventory' | 'mountTcgFolder'

/** 1. A montaria como origem de efeitos e habilidades (FEATs 11 e 13). */
interface ActivatableEffect {
  // … campos da FEAT-11 …
  /** `'mount'`: efeito da carta de montaria (em uso). O `activate` envia o `cardId` da montaria. */
  source: 'inventory' | 'equipment' | 'mount'
}
type CombatEffectOrigin = /* origens da FEAT-13 */
  | { type: 'mount'; cardId: string; effectIndex: number }
type TriggeredEffectOrigin = /* origens da FEAT-13 */
  | { type: 'mount'; cardId: string; effectIndex: number }
  | { type: 'mountAbility'; cardId: string; abilityId: string; effectIndex: number }
/** Opção de habilidade (CombatState.abilities, usableAbilities): exatamente um dos dois. */
type AbilitySource = { equipmentSlot: EquipmentSlot; mountAbility?: never } | { equipmentSlot?: never; mountAbility: true }
// CombatState.abilities e PlayerState.usableAbilities: (CombatOption & AbilitySource & { abilityId: string })[]
// CombatState.abilityStates[].equipmentSlot continua `EquipmentSlot | null` e ganha `mountAbility: boolean`.
// CombatUpdate `combatAbilityUsed` ganha `mountAbility: boolean`.
// Ações: `useAbility` (combate) e `{ type: 'prepare'; operation: 'useAbility' }` enviam `equipmentSlot` OU `mountAbility: true`.

/** 2. Destinos prontos (FEATs 12 e 16). */
// MarketView.showcase[].offer.destination: ReceiveSpace
// MarketOperationResult: `buySingle.destination: ReceiveSpace`; `buyStock` e `buyBooster` ganham
//   `received: { space: 'inventory' | 'mountInventory'; quantity: number }[]` (quanto entrou em cada espaço).
// BoosterOpeningResult.cards[].destination: ReceiveSpace | 'vault' | 'pending'
// PendingReward.destination: ReceiveSpace — o espaço onde a cópia entra se o jogador mantiver
//   (`inventory`/`mountInventory` para recursos; `tcgFolder`/`mountTcgFolder` para atributos;
//   o backend escolhe o primeiro em que ela caberia depois do descarte, U2).
// lastRewardDelivery ganha `space: ReceiveSpace | null` (`null` quando não ficou com o jogador).
// lastScavenge.delivery ganha `'mountInventory'`.
// v0.91 (BE, T-77): BlacksmithOperationResult `craft` ganha `destination: 'inventory' | 'mountInventory'`
//   (onde o equipamento criado entrou; o Criar também transborda, REQ-159); `inventorySlotIndex` é o índice nesse espaço.
//   `skipped: true` → `destination: 'inventory'`.
// v0.91: `PendingReward.destination` é o espaço principal (`inventory`/`tcgFolder`); o espaço final sai em `lastRewardDelivery.space`.
// v0.91: no `keep`, `discard[].space` ausente = o espaço principal (compatível com a FEAT-12).

/** 3. Descarte da recompensa pendente com o espaço somado (FEAT-12). */
interface PendingReward {
  // … demais campos …
  /** Uma entrada por carta e espaço: as cópias elegíveis no inventário e no inventário extra (ou na pasta e na pasta extra). */
  discardOptions: { cardId: string; space: ReceiveSpace; maxCopies: number }[]
}
type ResolveRewardAction = { type: 'resolveReward'; rewardId: string } & (
  | { choice: 'leave' }
  | { choice: 'keep'; discard: { cardId: string; space: ReceiveSpace; copies: number }[] }
)

interface ActionNotAllowedDetails {
  reason: /* … motivos existentes … */
    | 'noMount'           // FEAT-18: sellMount, transferMount ou viaZoneId sem montaria
    | 'mountAlreadyOwned' // FEAT-18: buyMount com montaria
    | 'mountNotOffered'   // FEAT-18: zona sem Estábulo ou montaria fora da lista
    | 'mountNotEmpty'     // FEAT-18: sellMount com algo no inventário extra ou na pasta extra
  // reusados: notOwned, inventoryFull, tcgFolderFull, notEnoughGold, notConnected
  cardId?: string
  operationIndex?: number
}
```

**Laboratório:** chaves inteiras, nos formatos de `values`, `defaults` e `limits` da FEAT-03. Snapshots de grupos existentes ganham os padrões nas chaves ausentes.

| Chave | Padrão | Limites |
|---|---:|---|
| `mountPriceCommon` … `Legendary` | 80 / 150 / 280 / 550 / 1100 | 0–1000000 cada |
| `mountInventorySlots` | 4 | 0–100 |
| `mountFolderCapacity` | 10 | 0–1000 |

**`CONTENT_INVALID` dos campos novos** (editor, import e boot; mensagens pt-BR prontas do backend). Textos usados nos cenários:
- `mountTypes`: "A montaria precisa de ao menos um tipo, sem repetição."
- `creature`: "A montaria precisa da criatura."
- `market.mounts`: "Só zonas Rurais e Habitadas têm Estábulo."
- `market.mounts.i`: "A carta do Estábulo precisa ser uma montaria." / "Montaria repetida no Estábulo."

Mensagem de `CONTENT_REFERENCED` para o Estábulo: "Esta montaria está no Estábulo de uma zona.".

#### Cenários de validação

Contra a `fixture` com as mudanças desta FEAT:
- Carta nova `fixture.plow-horse` (Cavalo de Arado, `mount`, `rare`, `mountTypes: ["beast"]`, `creature: "Cavalo"`, `effects: []`, `abilities: []`). `cardCounts.mount` da `fixture` = 1.
- `fixture.old-mine` passa a `zoneType: "rural"`, `zoneActions = ["startEvent", "visitMarket"]` e `market = { "stock": [], "singles": false, "mounts": ["fixture.plow-horse"] }`. `fixture.gray-harbor` ganha `mounts: []`; as demais zonas continuam `market: null`. *(Muda o tipo de zona e as ações de `fixture.old-mine` nos cenários antigos que a citam; o mercado novo consome 1 sorteio de fator na criação do grupo, então cenários antigos com semente fixa podem ter outros resultados. O backend confere os e2e antigos na T-74 e avisa se algum cenário do contrato mudar.)*

Seja `G` criado com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }` com o laboratório em `{ "initialGold": 0, "marketFactorMinPercent": 115, "marketFactorMaxPercent": 115, "mountInventorySlots": 1, "inventoryCapacity": 1 }`, posto em sessão; `M` o membro e `/grants` a doação (FEAT-10). `H` = `fixture.plow-horse`, `P` = `fixture.healing-potion`, `W` = `fixture.short-sword`, `STR` = `fixture.strength-basic`. Para chegar a `fixture.old-mine`, `move` pelas zonas de `moveTargets` (o mapa é o da FEAT-06).

| Cenário | Requisição e recorte esperado |
|---|---|
| Estado inicial | `player.mount: null`; cada item de `moveRoutes` com `direct: true` e `via: []`. Em Porto Cinzento, `market.stable: null`. |
| Estábulo | Em `fixture.old-mine` com `gold: 400` (doação): `market.stable = { "offers": [{ "cardId": H, "price": 322 }], "currentMount": null }`. `{ "type": "visitMarket", "operations": [{ "operation": "buyMount", "cardId": H }] }` → 200, `gold: 78`, `mount = { "cardId": H, "inventory": [], "inventoryCapacity": 1, "tcgFolder": [], "tcgFolderCapacity": 10 }`, `lastMarketVisit.results = [{ "operation": "buyMount", "cardId": H, "gold": -322 }]`, `stable.currentMount = { "cardId": H, "price": 140, "sellable": true }`. |
| Estábulo recusado | Com montaria: `[{ buyMount H }]` → 409 `{ "reason": "mountAlreadyOwned", "operationIndex": 0, "cardId": H }`. Em Porto Cinzento: `[{ buyMount H }]` → 409 `mountNotOffered`. Sem montaria: `[{ "operation": "sellMount" }]` → 409 `noMount`. Nada muda. |
| Transbordo | Com `H` e o inventário (1 slot) com `W`, doação de `P` → 200, `P` em `mount.inventory`. Outra `P` → empilha em `mount.inventory`. Doação de `W` → 409 `LAB_GRANT_NO_SPACE` `inventoryFull`. |
| Transferir | `{ "type": "prepare", "operation": "transferMount", "direction": "fromMount", "space": "inventory", "cardId": P, "quantity": 2 }` → 409 `inventoryFull` (inventário ocupado por `W`). `{ …, "direction": "toMount", "space": "tcgFolder", "cardId": STR, "quantity": 1 }` sem `STR` na pasta → 409 `notOwned`. Com `STR` na pasta (doação): → 200, `STR` em `mount.tcgFolder`, `actionPoints` igual. |
| Vender com conteúdo | Com algo na montaria: `stable.currentMount.sellable: false`; `[{ sellMount }]` → 409 `mountNotEmpty`. Esvaziada (transferências e vendas): `[{ sellMount }, { buyMount H }]` → 200, `gold` −322 +140, `mount` vazia de novo. |
| Movimentar | Com `H`: `moveTargets` inclui as zonas a 2 travessias; cada item de `moveRoutes` traz `direct` e `via` (em ordem de id). `move` para um destino com `direct: false`, sem `viaZoneId` → 200, `zoneId` = destino, 1 PA gasto. Com `viaZoneId` que não está no `via` do destino → 409 `notConnected`. Sem montaria, `move` com `viaZoneId` → 409 `noMount`; `viaZoneId: "x"` → 400 `[{ "field": "viaZoneId", "reason": "zoneNotInMap" }]`. |
| Formato | `transferMount` com `direction: "up"` → 400 `[{ "field": "direction", "reason": "unknownOption" }]`; `quantity: 0` → `notPositiveInteger`. |
| Laboratório | GET inclui `values.mountPriceRare: 280`, `defaults.mountFolderCapacity: 10`. PATCH `{ "mountInventorySlots": 101 }` → 400 `outOfRange`. |
| Editor | PUT `fixture.plow-horse` com `mountTypes: []` → 400 `CONTENT_INVALID` `{ "path": "mountTypes", "message": "A montaria precisa de ao menos um tipo, sem repetição." }`. PUT `fixture.gray-harbor` com `market.mounts: [H]` → `{ "path": "market.mounts", "message": "Só zonas Rurais e Habitadas têm Estábulo." }`. `DELETE /lab/content/cards/fixture.plow-horse` → 409 `CONTENT_REFERENCED`. |
| Destino pronto (v0.89) | Com o inventário ocupado: um `buyStock` de `P` num mercado com estoque traz `lastMarketVisit.results[0].received = [{ "space": "mountInventory", "quantity": 1 }]`; um booster aberto com o inventário cheio traz em `lastBoosterOpening.cards` o destino `mountInventory` ou `mountTcgFolder` das cartas que foram à montaria. |
| Descarte com montaria (v0.89) | Com `W` no inventário, `P` em `mount.inventory`, inventário e inventário extra cheios e uma recompensa fixa de recurso pendente: `discardOptions` traz `{ "cardId": W, "space": "inventory", "maxCopies": 1 }` e `{ "cardId": P, "space": "mountInventory", "maxCopies": <cópias de P> }`. `{ "type": "resolveReward", "rewardId": <id>, "choice": "keep", "discard": [{ "cardId": P, "space": "mountInventory", "copies": <todas> }] }` → 200, `P` no limbo e a recompensa em `mount.inventory` (`lastRewardDelivery.space: "mountInventory"`). |
| Habilidade da montaria (v0.89) | Por HTTP com a montaria de teste `fixture.war-pony` (abaixo), doada: `activatableEffects` com `source: "mount"`, `usableAbilities` com `mountAbility: true`; `useAbility` com `equipmentSlot` e `mountAbility` juntos → 400; sem montaria → 409 `noMount`. |

Montaria de teste (v0.90, aceita a oferta do FE): o backend acrescenta à `fixture` `fixture.war-pony` (Pônei de Guerra, `mount`, `common`, `mountTypes: ["beast"]`, `creature: "Pônei"`) com 1 efeito ativável e 1 habilidade fora de combate; os textos e valores exatos vão no aviso da `implementado (BE)`. `cardCounts.mount` da `fixture` passa a 2. Não entra em `market.mounts` (só por doação).

Só nos e2e do backend: abrir booster e comprar single somando o espaço da montaria; arma que bloqueia escudo com o escudo indo ao inventário extra; Ajustar deck com a pasta extra; equipamento com estado no inventário extra; montaria como recompensa (sem montaria; com montaria → volta ao deck ou limbo); `loseMount` com conteúdo; efeitos passivos da montaria nos `effectiveModifiers`; saves v2 a v10. Para a validação integrada (T-80), o backend entrega campanhas preparadas (Estábulo, montaria com conteúdo, inventário cheio, mapa com dois caminhos a 2 zonas), os IDs e os resultados esperados.

### FEAT-19 — Conclusão da dimensão, chefe final, passagem e save congelado — `validado`

Regras: README 3.2, 12.1, 12.2, 18.3, 19.1 (item 10), 21.1, 23, 24.5, 28.1 ("Ir para nova dimensão", "Mantém / Reinicia") e Apêndice A ("Pico por fonte"); Apêndice B I3 e V1 (B.21). Base no frontend: SPEC-FRONTEND REQ-90 a REQ-96, D-65.

**Fora desta FEAT:** coleções estendidas e reprint (README 27; FEAT-33, decisão do autor em 2026-11-25); recrutar ajudantes no combate do chefe e negociar itens de conclusão (FEATs de grupo); ajudantes de IA.

**Decisões que o frontend precisa saber:**
- **Item de conclusão** é um `ItemCard` com `completionItem: true`. Vai sempre para `PlayerState.completionItems` (sem slot, nunca falta espaço) e nunca aparece em inventário, montaria, cofre, venda, descarte, booster, singles ou recompensa pendente. Nenhum efeito o manda ao limbo.
- **Ação `completeDimension`** (1 PA). O backend só a põe em `availableActions` na zona cujo título é `completion.zoneTitle`, para o membro que tem sozinho todo o `requirement`, com ≥ 1 PA e fora de combate, encontro ou escolha pendente. Os itens são só verificados, nunca consumidos.
- **Sem chefe:** o POST já conclui. **Com chefe:** o POST abre o combate (FEAT-13) com `CombatState.finalBoss: true`; `escape` segue `noEscape`. A vitória conclui no mesmo POST que encerra o combate; outro resultado não conclui nada.
- **Conclusão** (README 28.1, "Ir para nova dimensão"): todos os membros recebem o prêmio e o Pico de conclusão; o Pico de Chefe vai para quem venceu (as fontes somam). A vez termina, os itens de conclusão saem do jogo e, havendo próxima dimensão lançada, o backend faz a nova preparação completa (menos classe e deck) no mesmo POST. Sem próxima, a sessão termina e o save fica `frozen`.
- **Próxima dimensão** = a Carta de Dimensão publicada com o menor `releaseOrder` maior que o da atual. "Lançar", no dev, é publicar no editor.
- **Prêmio sem espaço (README Apêndice B.21, V1):** as cartas do prêmio seguem o destino automático (U2); a cópia que não couber vira `PendingReward` com `source: { type: 'grandPrize'; dimensionCardId }`, resolvida pelo dono já na nova dimensão (ou ao descongelar). `leave` manda a cópia ao limbo. Montarias seguem o README §26: equipar a primeira cópia se o membro estiver sem montaria e mandar ao limbo cada cópia recebida com o slot ocupado. Só a cópia equipada consta no recibo, com `destination: 'mount'`. Ouro: o excesso é perdido, como nas outras recompensas.
- **Resumo persistido:** `lastDimensionCompletion` fica gravado até a próxima conclusão, para o painel sobreviver a GET e reabertura.
- **Pico de Chefe (v0.96, BE):** `bossPeakGain` fica. Até a v0.95 o backend aplicava o +15 de Chefe sem chave de laboratório (valor fixo); na FEAT-19 esse valor passa a vir de `bossPeakGain`, também nos combates de evento. O chefe final ganha esse Pico pelo cálculo normal da vitória (por inimigo `boss` derrotado), sem contagem dupla: 1 chefe → 15 + 25 = 40.

**Mudanças em outras seções:**
- **FEAT-03 (`validado`):** `GameConfigValues` ganha `dimensionCompletionPeakGain` (0–1000, padrão 25) e `bossPeakGain` (0–1000, padrão 15).
- **FEAT-04 (`validado`):** `ItemCard` ganha `completionItem`; `DimensionCard` ganha `completion`.
- **FEAT-05 (`validado`):** `PartyStatus` ganha `frozen` (também em `PartySummary`); `POST …/session` num save congelado → `409 PARTY_FROZEN`.
- **FEAT-08 (`validado`):** `PartyAction` ganha `CompleteDimensionAction`; `availableActions` ganha `completeDimension`, logo antes de `endTurn`.
- **FEAT-10 (`validado`):** a doação do laboratório aceita item de conclusão (vai a `completionItems`, nunca `LAB_GRANT_NO_SPACE`).
- **FEAT-12 (`validado`):** `PendingReward.source` ganha `{ type: 'grandPrize'; dimensionCardId: string }`. Recompensas (eventos, missões, deck de recompensas) aceitam item de conclusão, sempre entregue em `completionItems`.
- **FEAT-13 (`validado`):** `CombatState` e `CombatResult` ganham `finalBoss: boolean`. No chefe final, `card` é a projeção `CombatEventCard` com `id` = id da Carta de Dimensão, `title` = `finalBoss.title`, os inimigos e o `noEscape` do chefe, e `goodOutcome`/`badOutcome` com `text` vazio. `combatStarted.cardTitle` = `finalBoss.title`.
- **FEAT-16 (`validado`):** `sellOffers`, vitrine e boosters nunca incluem item de conclusão.
- **FEAT-31 (`validado`):** o editor valida `completion` e `completionItem` (caminhos abaixo); "Validar como dimensão" acrescenta os problemas da conclusão; item de conclusão citado em `requirement` → `CONTENT_REFERENCED` ao excluir.
- Saves e conteúdo de antes desta versão leem `completionItem: false`, `completion: null` (dimensão sem conclusão: a ação nunca aparece), `completionItems: []`, `lastDimensionCompletion: null` e `finalBoss: false`.

#### Endpoints

Sem rota nova; `completeDimension` usa `POST /parties/:partyId/actions`.

| Método | Rota | Mudança |
|---|---|---|
| POST | `/parties/:partyId/session` | `409` `PARTY_FROZEN` num save congelado. |
| POST | `/parties/:partyId/actions` | `completeDimension`; motivos novos em `ACTION_NOT_ALLOWED`. |

Ordem das conferências do `completeDimension`: 404 → pedido malformado (400) → sem sessão (409 `PARTY_SESSION_NOT_ACTIVE`) → `noActionPoints` → `noCompletion` → `notCompletionZone` → `completionRequirementNotMet`.

#### Tipos

```ts
interface ItemCard {
  // … campos anteriores …
  /** FEAT-19. Legado: false. */
  completionItem: boolean
}

interface DimensionCard {
  // … campos anteriores …
  /** FEAT-19. null = dimensão sem conclusão (legado); completeDimension nunca aparece. */
  completion: DimensionCompletion | null
}

interface DimensionCompletion {
  /** Título de uma zona da coleção (README 3.4). */
  zoneTitle: string
  /** ≥ 1 entrada, sem cardId repetido; cada carta é ItemCard com completionItem: true; count ≥ 1. */
  requirement: { cardId: string; count: number }[]
  grandPrize: {
    /** Cartas attribute, equipment, item (não de conclusão) ou mount; copies ≥ 1; pode ser vazia. */
    cards: { cardId: string; copies: number }[]
    /** ≥ 0. */
    gold: number
  }
  finalBoss: FinalBoss | null
}

interface FinalBoss {
  title: string
  flavorText: string | null
  /** ≥ 1; mesma validação executável dos inimigos da FEAT-13. */
  enemies: Enemy[]
  noEscape: boolean
  /** Como em CombatEventCard (FEAT-13). */
  escapeThreshold?: number | null
}

type PartyStatus = 'idle' | 'inSession' | 'frozen'

interface PlayerState {
  // … campos anteriores …
  /** Área própria, sem slot, em ordem de id da carta. */
  completionItems: { cardId: string; quantity: number }[]
}

interface Party {
  // … campos anteriores …
  lastDimensionCompletion: DimensionCompletionResult | null
}

interface CompleteDimensionAction { type: 'completeDimension' }

interface DimensionCompletionResult {
  completedDimensionCardId: string
  completedDimensionName: string
  completedByMemberId: string
  finalBossDefeated: boolean
  /** Um por membro, na ordem de members. */
  members: {
    memberId: string
    /** Pico total recebido (conclusão + Chefe, se for o caso). */
    peakDelta: number
    /** Ouro efetivamente recebido (após o limite da bolsa). */
    gold: number
    /** Cópias entregues. As que não couberam ficam em pendingRewards, exceto montarias, que vão ao limbo. 'mount' é exclusivo deste recibo. */
    cards: { cardId: string; copies: number; destination: ReceiveSpace | 'mount' }[]
  }[]
  next: { type: 'nextDimension'; dimensionCardId: string; name: string } | { type: 'frozen' }
  completedAt: string
}

// ActionNotAllowedDetails.reason ganha: 'noCompletion' | 'notCompletionZone' | 'completionRequirementNotMet'
// PendingReward.source ganha: { type: 'grandPrize'; dimensionCardId: string }
// CombatState e CombatResult ganham: finalBoss: boolean
// GameConfigValues ganha: dimensionCompletionPeakGain, bossPeakGain
```

**Ao descongelar:** um save `frozen` cuja próxima dimensão foi publicada aparece `idle` em `GET /parties` e `GET /parties/:id`. O `POST …/session` seguinte faz a nova preparação, troca `lastDimensionCompletion.next` para `nextDimension` e devolve `200` na nova dimensão.

**Editor (`CONTENT_INVALID`):** caminhos `completion.zoneTitle`, `completion.requirement`, `completion.requirement.{n}.cardId`, `completion.requirement.{n}.count`, `completion.grandPrize.cards.{n}.cardId`, `completion.grandPrize.gold`, `completion.finalBoss.title` e `completion.finalBoss.enemies.{n}.<campo>` (como na FEAT-13).

Cada problema vem como `{ path, message }` conforme a FEAT-31. Mensagens verificadas na T-86:

| Caminho | Mensagem |
|---|---|
| `completion.requirement.0.cardId` | A carta precisa ser um item de conclusão. |
| `completion.zoneTitle` | O título precisa identificar uma zona da coleção. |

Mensagem: `PARTY_FROZEN` "Este save está congelado até o lançamento da próxima dimensão.".

#### Cenários de validação

Contra a `fixture`, com o que o backend acrescenta nesta FEAT: `F` = `fixture.shard` ("Fragmento", item, `completionItem: true`); `fixture.test-dimension` com `completion = { zoneTitle: "Mina Velha", requirement: [{ cardId: F, count: 3 }], grandPrize: { cards: [{ cardId: "fixture.blade-of-dusk", copies: 1 }], gold: 100 }, finalBoss: null }`; e a coleção `fixture-next` com a Carta de Dimensão `fixture-next.next-dimension` ("Segunda Dimensão", `releaseOrder: 2`), publicada ou não conforme o cenário. Laboratório no padrão. `G` = grupo solo em sessão; `M` = o membro.

| Cenário | Dado / Quando | Então |
|---|---|---|
| Catálogo | `GET /catalog/cards/fixture.test-dimension` e `…/fixture.shard` | `completion` como acima; `F.completionItem: true`; os demais itens com `false`. |
| Doação | `POST /grants` `{ type: "card", cardId: F, quantity: 3 }` com o inventário cheio | `200`, `completionItems: [{ cardId: F, quantity: 3 }]`, inventário igual. |
| Ação disponível | M na Mina Velha com 3 F e ≥ 1 PA | `availableActions` tem `completeDimension` antes de `endTurn`. Com 2 F ou em outra zona: ausente. |
| Recusas | POST `{ type: "completeDimension" }` no Porto Cinzento com 3 F | `409 ACTION_NOT_ALLOWED`, `details.reason: "notCompletionZone"`. Na Mina Velha com 2 F → `completionRequirementNotMet`; com 0 PA → `noActionPoints`. Nada muda. |
| Concluir com próxima | `fixture-next` publicada; POST na Mina Velha com 3 F | `200`: `lastDimensionCompletion` com `finalBossDefeated: false`, `members[0] = { peakDelta: 25, gold: 100, cards: [{ cardId: "fixture.blade-of-dusk", copies: 1, destination: "inventory" }] }`, `next: { type: "nextDimension", dimensionCardId: "fixture-next.next-dimension", name: "Segunda Dimensão" }`; `dimension.dimensionCardId: "fixture-next.next-dimension"`; `completionItems: []`; `openQuests: []`; mão com 7 cartas; zona atual e respawn = a cidade inicial nova; `status: "inSession"`. O GET devolve o mesmo resumo. |
| Concluir e congelar | `fixture-next` não publicada; mesmo POST | `200`, `next: { type: "frozen" }`, `status: "frozen"`. `GET /parties` lista G como `frozen`. `POST /parties/G/session` → `409 PARTY_FROZEN`. |
| Descongelar | Publicar `fixture-next` | `GET /parties` → G `idle`; `POST …/session` → `200` na Segunda Dimensão, com `next.type: "nextDimension"`. |
| Prêmio sem espaço | Inventário, pasta e montaria cheios; concluir | `members[0].cards: []`, `pendingRewards[0].source = { type: "grandPrize", dimensionCardId: "fixture.test-dimension" }` e `availableActions: ["resolveReward"]` na nova dimensão. `leave` → a cópia vai ao limbo. |
| Prêmio de montaria com slot vazio | Concluir com duas cópias da mesma montaria no prêmio e o membro sem montaria | A primeira é equipada e o recibo traz `{ cardId, copies: 1, destination: 'mount' }`. A segunda vai ao limbo, sem recibo nem pendência. |
| Prêmio de montaria com slot ocupado | Concluir com montaria no prêmio e o membro já equipado | A montaria equipada é preservada. As cópias do prêmio vão ao limbo, sem recibo nem pendência. |
| Chefe final | Dimensão editada com `finalBoss` (1 inimigo `boss`, `noEscape: true`); POST | `200`, `combat.finalBoss: true`, `combatStarted.cardTitle` = título do chefe, `escape.unavailableReason` não nulo. Vitória → `lastCombatResult.finalBoss: true`, `lastDimensionCompletion.finalBossDefeated: true`, `peakDelta: 40`. Derrota ou limite de ciclos → nenhum `lastDimensionCompletion` novo, F mantidos, e a ação volta quando M estiver apto de novo. |
| Editor | Salvar a Carta de Dimensão com `requirement[0].cardId: "fixture.healing-potion"` | `400 CONTENT_INVALID` com um item em `completion.requirement.0.cardId` (carta que não é item de conclusão). Com `zoneTitle: "Nenhuma"` → item em `completion.zoneTitle`. |

### FEAT-33 — Coleções estendidas e reprint — `validado`

Base: README §§24.3, 24.4 e 27, ROADMAP v0.89 e SPEC-FRONTEND v1.09 (REQ-97 a REQ-101, D-66). As mudanças abaixo passam a valer com esta FEAT. Rotas, ações, formato de `MarketView` e configuração do laboratório são os já contratados.

#### Catálogo e editor (FEAT-04 e FEAT-31)

```ts
interface DimensionCard {
  // … campos atuais …
  extendedCollectionIds: string[]
  reprintCollectionIds: string[]
}
```

- Cada lista contém IDs de coleções anteriores. Uma coleção anterior tem Carta de Dimensão publicada com `releaseOrder` menor que o da dimensão que a referencia. As listas preservam a ordem do autor e participam do `CardInput` e de `CollectionExport`. Ausência na leitura ou importação de conteúdo legado equivale a `[]`.
- Validar as referências na publicação e na importação de conteúdo publicado. Coleção inexistente, sem lançamento anterior, própria, repetida ou presente nas duas listas → `400 CONTENT_INVALID` com `fields[].path` apontando para `extendedCollectionIds.N` ou `reprintCollectionIds.N`, com o prefixo da carta no import. Para sobreposição, indicar a entrada de reprint. Uma edição de Carta de Dimensão já publicada aplica as mesmas validações ao salvar.
- Impedir exclusão ou substituição que invalide uma referência de outra dimensão com `409 CONTENT_REFERENCED`. Aplicar `409 CONTENT_IN_USE` quando a operação remover conteúdo protegido pelo save, inclusive a coleção registrada na vigência, cartas do pool ou da vitrine. Seguir a precedência da FEAT-31, com `CONTENT_IN_USE` antes de `CONTENT_REFERENCED`. Manter a proteção de IDs de cartas publicadas.

#### Vigência e mercado (FEAT-16 e FEAT-19)

- Ao criar a campanha ou iniciar uma nova dimensão, o backend grava a união dos IDs da coleção própria, das estendidas e dos reprints como vigência comercial daquela dimensão. Alterações no editor se aplicam a dimensões iniciadas depois da publicação. Save legado sem registro de vigência usa só a coleção própria na dimensão atual, preserva o pool e as vitrines já gravados e aplica a configuração publicada ao avançar. Zonas, eventos, inimigos e deck de recompensas continuam sendo gerados pela coleção própria.
- `MarketView.boosters` inclui todos os boosters publicados cuja `boosterCollectionId` pertence à vigência, em ordem de `cardId`. Os preços retornados e a disponibilidade ilimitada seguem a FEAT-16. `buyBooster` usa `notMarketBooster` para IDs fora da oferta e preserva a atomicidade do lote, com `operationIndex` indicando a primeira falha. O estoque segue `ZoneCard.market.stock`.
- Tanto no primeiro pool de singles quanto na renovação, sortear do conjunto de cartas publicadas elegíveis das coleções vigentes, com cada `cardId` participando uma única vez. Aplicar as exclusões do README §24.4 e as regras atuais de tamanho do pool, estoque, escassez e decaimento. Uma coleção pode ficar sem cartas no pool. `buySingle` continua a operar por slot com os destinos já contratados.
- Reprint usa as cartas originais, com os mesmos IDs e raridades. A abertura em `prepare` ou `useVault` continua usando a coleção indicada em `boosterCollectionId`, inclusive para boosters que saíram de oferta. Venda e uso de cartas já adquiridas seguem as regras existentes.

#### Cenários de acordo e validação

Para a T-99, o backend entrega campanhas preparadas para mercado, abertura nos dois fluxos, transição e save legado, com URL da API, IDs de campanha, membro, dimensões, coleções, zonas, boosters e singles, raridades, slots e resultados esperados. O roteiro inclui os dados de editor e o estado inicial necessário para repetir cada cenário. A T-96 pode usar fixtures MSW com o mesmo formato.

- Dado conteúdo legado e uma Carta de Dimensão com as duas listas, quando o catálogo e o editor leem cada carta, então retornam, respectivamente, listas vazias e os IDs configurados. Referência inválida na publicação ou no import retorna `400 CONTENT_INVALID` com o caminho correspondente em `error.details.fields`. Conferir coleção inexistente, sem dimensão publicada, com ordem igual ou posterior, própria, duplicada e sobreposição. Excluir ou substituir uma coleção referenciada retorna `409 CONTENT_REFERENCED`. Se a coleção constar na vigência de um save, a recusa é `409 CONTENT_IN_USE`.
- Dado um mercado com boosters das três coleções vigentes, quando o jogador consulta a oferta e compra um lote válido, então vê as três origens ofertadas pelos IDs de booster e o resultado das compras. Em uma campanha preparada com single disponível e reposição possível, enviar um lote com `buySingle` válido seguido de `buyBooster` fora da oferta. A resposta é `409 ACTION_NOT_ALLOWED` com `details.reason: "notMarketBooster"` e `details.operationIndex: 1`. O GET seguinte preserva PA, ouro, cartas, vitrine, `lastMarketVisit` e `savedAt`. A verificação do backend também compara pool, estoques e RNG antes e depois da recusa.
- Dado o pool controlado, quando a vitrine oferece um single estendido ou reimpresso e o jogador compra seu slot, então o resultado contém seu ID original e seu destino. No backend, conferir que o pool inicial e o renovado usam apenas atributos e recursos elegíveis da vigência gravada, com IDs únicos e sem cota por coleção. Esgotar o estoque global da última carta por compra ou decaimento deve iniciar a renovação com os mesmos filtros.
- Dado um booster reimpresso ou fora de vigência em posse do jogador e espaço suficiente, quando o abre em Preparar ou Usar cofre, então `lastBoosterOpening` registra os IDs originais das cartas da coleção do booster e os destinos da FEAT-16 e da FEAT-18. Conferir no catálogo a raridade original de cada ID retornado. Conferir `prepare` a partir do inventário e `useVault` a partir do cofre.
- Dado um save legado na dimensão atual, quando consulta o mercado, então a vigência é a coleção própria. Ao avançar para uma dimensão configurada, aplica-se a vigência do destino.
- Dado um save com extensão ativa, quando avança para uma dimensão que encerra essa extensão e traz outra coleção por reprint, então a extensão encerrada sai da oferta de boosters e dos candidatos ao novo pool, o reprint volta e o conteúdo gerado pertence à coleção própria do destino. Reabrir o save após editar as listas da dimensão atual preserva sua vigência comercial, inclusive ao renovar o pool de singles.

### FEAT-20 — Ajudantes de IA — `validado`

Base: README §§1.3, 10.1, 11.2, 11.3, 28.1 e II.7, ROADMAP v0.93 e SPEC-FRONTEND v1.10 (REQ-102 a REQ-106). A entrega cobre criação, estado e avanço automático. A exibição das jogadas ao vivo, o recrutamento e combate em grupo, a negociação e as métricas ficam nas FEATs 21 a 24.

#### Criação e estado público

- Proposta para `POST /parties`: acrescentar `aiHelperCount?: number` a `CreatePartyRequest`, inteiro com padrão 0. O servidor valida o total de participantes (1 humano + ajudantes) contra os limites vigentes. O padrão do laboratório permite 0 a 5 ajudantes. Proposta de erro: `400 PARTY_INVALID` com `details.fields` apontando para `aiHelperCount`. O BE confirma os motivos e a leitura de `minPlayers` e `maxPlayers` disponível à tela de produção, inclusive a resposta se a configuração mudar antes do envio.
- `PartyMember.kind` aceita `'human' | 'aiHelper'`. Só o humano criador é host. Cada ajudante tem identidade e estado próprios, começa na cidade inicial e recebe o deck pré-pronto da classe inicial sorteada. A composição é permanente. Saves legados solo continuam sendo lidos como grupos de um humano.
- O BE confirma quais campos dos ajudantes podem ser retornados em `Party` e se a listagem de saves requer mudança. A resposta pública preserva as informações ocultas usadas pela heurística.
- Todos entram no `turnOrder` por D20 decrescente, com nova rolagem entre os empatados. A ordem fica fixa até a próxima dimensão, que tem novo D20 e preserva a progressão. O BE persiste os resultados de sorteios e a progressão no save. Todas as escolhas de classes primárias e especializações pelos ajudantes são sorteios uniformes entre as opções válidas.

#### Avanço automático

- Quando o início ou a retomada da sessão ou uma ação humana entregar a vez à IA, o BE roda as vezes automáticas na ordem até a próxima vez humana ou o congelamento. O POST de sessão devolve `Party` e o POST de ações devolve `PartyActionResponse` com o estado gravado ao fim do avanço. Vale também se uma IA iniciar uma dimensão nova. A criação prepara o grupo e a ordem.
- O BE decide as ações pela heurística do README II.7, valida quem pode agir e grava a cada fim de vez. A rodada avança ao passar do último membro para o primeiro. Com um único humano, os relógios ficam desligados. O BE confirma o comportamento ao interromper o processamento, recuperar após resposta perdida e repetir um pedido sem duplicar a ação humana ou uma vez automática já aplicada.

#### Laboratório

- Confirmar em `LabConfig` a representação das prioridades, o PATCH, validação, reset e quando mudanças passam a valer. Ordem padrão: evitar nocaute, avançar o requisito de conclusão, missões, Pico, ouro.

#### Cenários para o acordo e a validação integrada

1. Criar grupos com campo omitido, zero e máximo. Recusar valor fracionário, negativo, acima do máximo ou total abaixo do mínimo vigente. Abrir save solo anterior à FEAT.
2. Preparar empate no D20 e IA em primeiro lugar. Verificar que só os empatados rerrolam, que a ordem fica fixa na dimensão e que iniciar sessão entrega ao humano o estado após as vezes automáticas.
3. Encerrar uma vez humana com ajudantes consecutivos cruzando o fim da ordem. Verificar progresso salvo, avanço de rodada, estado de cada ajudante e próxima vez humana.
4. Retomar o save por reenvio da ação e por POST de sessão após interrupção. Após a conclusão pelo POST de sessão ou a perda da resposta da ação concluída, reenviar a mesma chave e o mesmo corpo e verificar a resposta completa da ação, inclusive `combatUpdates`. Aplicar uma jogada posterior com chave nova e reenviar novamente a ação original. O reenvio devolve o mesmo corpo original completo, e o GET devolve o estado atual após a jogada posterior, sem duplicar jogadas ou sorteios.
5. Transitar para nova dimensão com IA em primeiro lugar e verificar a nova ordem, a progressão preservada e o avanço até o humano. Cobrir também o save congelado ao concluir a última dimensão lançada.
6. Consultar, alterar e restaurar as prioridades no laboratório. Verificar recusa de configuração inválida conforme os erros acordados.

#### Formatos acordados

Os formatos abaixo completam e prevalecem sobre os pontos em aberto nesta seção.

**Quantidade e limites.** `GET /parties/creation-options` responde `200 { minPlayers: number, maxPlayers: number }`, inclusive com `LAB_ENABLED=false`. A consulta e a criação usam a mesma configuração efetiva. Os padrões são 1 e 6 participantes. A UI calcula o intervalo inclusivo de ajudantes `minPlayers - 1` a `maxPlayers - 1`. Só a ausência do campo equivale a zero. Para `aiHelperCount`, `400 PARTY_INVALID` usa `details.fields: [{ field: 'aiHelperCount', reason }]` para esse campo. Motivos: `notInteger` para tipo inválido (inclusive null) ou valor fracionário, `outOfRange` para negativo, `belowMinPlayers` e `aboveMaxPlayers` conforme o total. Se os limites mudarem entre consulta e criação, a configuração vigente na criação decide. Em caso de conflito, a UI pode consultar novamente as opções.

**Estado público.** `Party.members` inclui `id`, `characterName`, `kind`, `isHost` e o mesmo formato público `player: PlayerState` para cada ajudante. Os campos de ações e alvos acionáveis dos ajudantes ficam vazios ou ausentes conforme a obrigatoriedade do campo; as intenções HTTP só podem agir pelo humano da sessão. As informações privadas da heurística, o estado interno do RNG e a ordem oculta de compra ficam no servidor. `PartySummary.characterNames` inclui os nomes de todos os membros na ordem de composição, com o formato existente. A ordem pública de jogo vem de `Party.turnOrder`. A mão dos ajudantes usa `hand: []`; os demais campos de cartas seguem as projeções públicas existentes.

**Gatilhos e resposta.** Criar prepara e grava a campanha em `idle`, mesmo com IA em primeiro. Iniciar/retomar a sessão e qualquer ação humana aceita que deixe uma IA na vez disparam o avanço, inclusive se a ação fizer a transição de dimensão. `POST /parties/:partyId/session` devolve `200 Party`. `POST /parties/:partyId/actions` preserva `200 PartyActionResponse`, com `combatUpdates` obrigatório no nível superior, em ordem de resolução e vazio quando a ação e seu avanço não gerarem transições públicas de combate. Nos dois POSTs, o estado retornado é o gravado na vez humana ou em `frozen`. A retomada de save congelado com sucessora segue a FEAT-19 e então aplica o avanço. Sem sucessora, mantém `409 PARTY_FROZEN`. `GET /parties/:partyId` devolve `200 Party` com o estado atual gravado, sem `combatUpdates`. O limite de trabalho, incluindo as escolhas dentro de cada vez, é responsabilidade do backend. A preparação integrada registra a duração observada com cinco ajudantes e confirma que o fluxo cabe no timeout do cliente e da infraestrutura antes de marcar a entrega pronta.

**Recuperação e repetição.** Em grupos com ajudantes, `POST /parties/:partyId/actions` exige `Idempotency-Key` em UUID. Cabeçalho ausente ou inválido retorna `400 ACTION_INVALID` com `details.fields: [{ field: 'Idempotency-Key', reason: 'invalidIdempotencyKey' }]`. Reuso no mesmo save com outro corpo validado retorna `409 ACTION_IDEMPOTENCY_CONFLICT`. O cliente gera a chave por intenção e conserva a chave e o corpo até obter confirmação. A ação humana e seu recibo persistem na mesma transação. Cada vez automática concluída faz um commit próprio do estado e RNG, com trava por save e nova leitura antes de decidir a vez. Os checkpoints preservam o lote público de `combatUpdates` acumulado pela ação e seu avanço. Ao concluir o avanço, o recibo registra o corpo completo de `PartyActionResponse`, com o snapshot público gravado ao concluir e o lote completo. Isso vale também quando o POST de sessão conclui o avanço pendente.

Reenviar a mesma chave e o mesmo corpo validado enquanto o avanço estiver pendente retoma do checkpoint. Após a conclusão, o reenvio devolve `200` com o corpo original completo do recibo, inclusive `combatUpdates`, mesmo após outra jogada. O reenvio concluído não altera o save, não executa jogadas e não consome RNG. Recibos permanecem enquanto existir o save. Uma chave nova enquanto o avanço de uma ação anterior estiver pendente recebe `409 ACTION_ADVANCE_PENDING`. A retomada pode ocorrer com a chave original ou pelo POST de sessão. O POST de sessão reaproveita a semântica idempotente existente e, com a sessão ativa e uma IA na vez, retoma o checkpoint. Grupos solo preservam a entrada atual sem chave.

**LabConfig.** `values.aiPlayerPriorities` e `defaults.aiPlayerPriorities` são arrays com a permutação completa de `avoidKnockout`, `dimensionCompletion`, `quests`, `peak`, `gold`, nessa ordem por padrão. A chave não entra em `limits` numéricos. PATCH substitui a lista toda e recusa tipo inválido, ausência de item na lista enviada, duplicata ou valor desconhecido com `400 LAB_CONFIG_INVALID`, `details.fields: [{ field: 'aiPlayerPriorities', reason: 'invalidPriorities' }]` para esse campo. Reset restaura os padrões globais. Criação fotografa as prioridades no save; editar/resetar tem efeito em campanhas novas. Saves legados leem a configuração padrão ausente.

**Preparação da validação integrada.** Entregar URL, IDs, ordem inicial e esperada, rodada, sementes e condições iniciais. Usar catálogo de teste e Postgres dedicados, com restauração da configuração anterior. Preparar grupos pelo fluxo real e usar sementes conhecidas para forçar D20 e sorteios, sem simular respostas do backend.

1. Publicar opções com lab desligado e confirmar 1–6 em configuração padrão. Exercitar os corpos válidos e inválidos do cenário 1 e o save legado. Com lab ligado, mudar o mínimo entre consulta e POST, verificar o erro e restaurar.
2. Preparar semente com empate inicial e IA vencedora após a rerrolagem. Conferir o consumo de D20 no teste determinístico e entregar ao FE a ordem esperada, o primeiro membro e o estado antes/depois de iniciar sessão.
3. Preparar ordem com humano entre ajudantes, de modo que a sequência automática passe do último para o primeiro. Entregar os estados antes/depois, a rodada esperada e os checkpoints de cada vez.
4. Preparar uma ação com `combatUpdates` não vazio e avanço automático. Interromper após o commit da ação humana e, em outra execução, após o commit de uma vez da IA. Cobrir retomada pela mesma chave e pelo POST de sessão. Comparar o estado, o RNG e o corpo completo devolvido pelo reenvio com os resultados de uma execução equivalente sem interrupção, inclusive o lote em ordem. Cobrir também perda de resposta após conclusão e reenvios simultâneos. Depois, aplicar uma ação válida com chave nova que mude o estado. Comparar o GET antes e depois de reenviar a chave e o corpo originais. Ambos os GETs devem devolver o estado da jogada posterior, sem `combatUpdates`, e o reenvio deve devolver o `PartyActionResponse` original completo. Conferir que o reenvio não muda a versão gravada ou o RNG nem acrescenta jogadas.
5. Preparar dois saves perto da conclusão: um com sucessora e semente que coloque IA primeiro no novo D20, outro na última dimensão. Conferir ordem, cidade inicial, progressão individual e próxima vez humana no primeiro; status congelado e fim do avanço no segundo.
6. Entregar configuração inicial e uma permutação alternativa. Exercitar GET/PATCH/reset e uma lista inválida, comparar duas campanhas criadas antes/depois do PATCH e confirmar que a primeira conserva a configuração fotografada.

### FEAT-21 — Acompanhar as vezes dos ajudantes — `validado`

Base: README §11.4, P-02 aprovada no ROADMAP v0.99, SPEC-FRONTEND D-67 e REQ-107 a REQ-109, e avanço da FEAT-20 (SPEC-BACKEND REQ-183 a REQ-185 e D-157). No momento 2, o frontend apresenta as vezes em sequência após a resposta HTTP. A entrega contínua por Socket.IO fica para a FEAT-26.

#### Respostas e acontecimentos públicos

```ts
type PartyActionResponse = Party & { combatUpdates: CombatUpdate[]; domainEvents: DomainEvent[] }
type PartySessionResponse = Party & { domainEvents: DomainEvent[] }

type DomainEvent = { id: string; memberId: string; dimensionId: string; round: number } & (
  | { type: 'turnStarted'; payload: { zoneId: string; actionPoints: number } }
  | { type: 'turnEnded'; payload: { reason: 'passed' | 'dimensionChanged' | 'frozen' } }
  | { type: 'moved'; payload: { fromZoneId: string; traversedZoneIds: string[] } }
  | { type: 'randomEventStarted'; payload: { encounterId: string; zoneId: string } }
  | { type: 'randomEventRevealed'; payload: { encounterId: string; cardId: string; cardTitle: string } }
  | { type: 'randomEventPhaseChanged'; payload: { encounterId: string; phase: 'success' | 'setback' } }
  | { type: 'randomEventEnded'; payload: {
      encounterId: string; cardId: string;
      resolution: RandomEventResult['resolution']; cause: RandomEventResult['cause']
    } }
  | { type: 'combatUpdated'; payload: { update: CombatUpdate; combatUpdateIndex: number } }
)
```

- O lote de `domainEvents` cobre as vezes automáticas. Retorna no nível superior dos dois POSTs, mesmo quando vazio. O GET devolve o `Party` corrente sem os dois lotes. Cada ID é opaco, único por save e estável por checkpoint e recibo. O array segue a ordem de resolução. `memberId` identifica o ajudante da vez, inclusive quando outro participante age no combate. `dimensionId` é o `PartyDimension.dimensionCardId` e `round` é a rodada daquela vez, inclusive no fechamento. Uma vez encerrada por passagem de dimensão ou congelamento fecha no contexto de origem. A primeira vez da sucessora usa o contexto novo. Exemplos de payloads de abertura e fechamento: `{ "zoneId": "city", "actionPoints": 3 }` e `{ "reason": "passed" }`.
- Exemplo de movimento: `{ "fromZoneId": "city", "traversedZoneIds": ["road", "forest"] }`. A lista segue o percurso, exclui a origem inicial e inclui o destino. Um movimento de uma travessia tem um único item.
- O evento aleatório começa com a antecipação e identifica a carta na revelação. Exemplo de sequência de payloads: `{ "encounterId": "e1", "zoneId": "forest" }`, `{ "encounterId": "e1", "cardId": "fixture.wounded-traveler", "cardTitle": "Viajante ferido" }`, `{ "encounterId": "e1", "phase": "setback" }` e `{ "encounterId": "e1", "cardId": "fixture.wounded-traveler", "resolution": "setback", "cause": "gaveUp" }`. Cada fase só é emitida se ocorrer. Uma revelação que se converte em combate usa as variantes de combate para a carta e suas transições. O lote segue a projeção pública da FEAT-20 e preserva em sigilo mão e cópias de cartas ocultas, ordem de compra, estado do RNG e dados internos da IA.
- Cada transição pública de combate na vez automática gera um `combatUpdated`, inclusive início e desfecho. Em ações, `combatUpdateIndex` é o índice de base zero no `combatUpdates` completo da resposta, inclusive quando precedido por atualizações da ação humana. `payload.update` é igual ao item desse índice. Exemplo: `{ "update": { "type": "combatTurnStarted", "combatId": "c1", "actorId": "enemy-1", "turnId": "ct2", "cycle": 1 }, "combatUpdateIndex": 2 }`. No POST de sessão o mesmo índice aponta para a posição no lote de combate da operação, ainda que o array separado só seja exposto no recibo de ação, quando houver. A apresentação da sessão usa `payload.update`. Ao retomar ação pendente via sessão, o lote de acontecimentos é idêntico ao do recibo da ação, inclusive nos índices.

#### Revisão do save

- Acrescentar `Party.revision: number`, inteiro seguro, no nível superior de toda resposta que devolve um `Party` completo, inclusive criação e encerramento de sessão. Novos saves começam em 1 e a migração inicializa os legados em 1. A revisão avança em 1 por transação que altera o estado gravado do save. Isso inclui a intenção humana, a abertura ou o encerramento que altera estado, cada checkpoint que grava uma vez automática, a progressão de dimensão, doações e reparos de legado persistidos pelo GET. Um mesmo commit com várias mudanças avança uma vez. Leituras, projeções derivadas, reenvios, recusas e gravações só de recibo preservam a revisão. A leitura e o incremento são serializados com a gravação do save.
- O recibo captura o estado e a revisão da transação que confirma a conclusão. Recibos completos anteriores à FEAT-21 preservam os campos históricos e recebem apenas `revision: 0` e `domainEvents: []` no reenvio. Esse zero identifica um recibo histórico sem revisão persistida, sempre anterior à primeira revisão consultável.
- Antes de apresentar um recibo de atualidade incerta após falha de comunicação, o frontend confirma a revisão via GET. Se houver revisão superior, descarta o lote e usa o estado atual. A mesma proteção vale para respostas que cheguem fora de ordem. O frontend deduplica IDs já consumidos na sessão da interface e usa o estado confirmado ao terminar ou pular a apresentação.

#### Persistência e recuperação

- A chave e o corpo de ações mantêm as regras da FEAT-20. A intenção aceita, seu recibo e os acontecimentos acumulados são gravados junto ao estado e ao RNG a cada checkpoint pertinente. A conclusão grava o snapshot e o lote completos no recibo na mesma transação. A ação original pode ser retomada pela sua chave e corpo ou por abertura de sessão. Quando o POST de sessão conclui uma ação pendente, devolve a projeção de sessão do mesmo resultado.
- `POST /parties/:partyId/session` continua sem corpo e aceita o cabeçalho opcional `Idempotency-Key` com UUID, no mesmo formato da rota de ações. Um cabeçalho presente e inválido devolve `400 ACTION_INVALID`, `details.fields` com `field: "Idempotency-Key"` e `reason: "invalidIdempotencyKey"`. O frontend gera um UUID por tentativa lógica de abertura, guarda-o antes do envio e o reutiliza se a resposta se perder. O escopo da chave é save e rota. Uma nova abertura intencional usa outro UUID.
- Uma abertura com chave registra o recibo junto à abertura ou à associação ao avanço pendente, sob a trava do save. Aberturas que encontram o mesmo avanço pendente compartilham os checkpoints e o resultado final, inclusive se a chave original era de ação. O avanço iniciado pela sessão também persiste os lotes por vez concluída. A conclusão finaliza na mesma transação todos os recibos associados. Uma chave concluída devolve o mesmo `200 PartySessionResponse`, inclusive IDs e revisão, antes de avaliar a situação atual do save. Os recibos ficam disponíveis pela vida do save. Durante o avanço pendente, novas ações recebem `409 ACTION_ADVANCE_PENDING`, mantendo a retomada da intenção original.
- Uma abertura nova sem avanço pendente nem novas vezes automáticas devolve `domainEvents: []`, inclusive após recuperar uma tentativa anterior. Aberturas sem cabeçalho podem retomar avanço ainda pendente. Para recuperar o lote de uma abertura já concluída cuja resposta se perdeu, é necessário reenviar a chave usada nela. Se a abertura terminar em `frozen`, seu recibo continua recuperável e uma nova abertura sem sucessora devolve `409 PARTY_FROZEN`.

#### Cenários para acordo e validação integrada

1. Abrir save solo legado e grupo com humano em primeiro. Conferir `domainEvents: []`, revisão inicial 1 antes da primeira gravação e 2 se a abertura mudar o estado. Repetir uma abertura sem mutação e conferir a mesma revisão. GET devolve a revisão corrente sem lotes.
2. Abrir com IA em primeiro e verificar início, percurso, fases de evento aleatório, transições de combate e fechamento em ordem de resolução. Conferir os payloads públicos mesmo quando o snapshot final já não contém o encontro. Em avanço iniciado por ação, verificar os índices e a igualdade dos itens, inclusive quando a ação humana ocupou os primeiros índices. Na sessão, a apresentação usa a transição contida no acontecimento.
3. Encerrar a vez humana com ajudantes consecutivos cruzando a virada de rodada. Conferir a rodada em cada vez, o avanço da revisão por checkpoint, a próxima vez humana e o mesmo estado confirmado ao concluir ou pular a apresentação.
4. Interromper após um checkpoint e retomar pela chave e corpo da ação original ou por POST de sessão. Conferir o mesmo lote no recibo da ação e na sessão que a concluiu. Em abertura que inicia seu próprio avanço, testar tanto interrupção após checkpoint quanto perda da resposta final. Reenviar o UUID original, inclusive em paralelo, e conferir ordem, IDs estáveis, revisão final idêntica e ausência de jogadas ou sorteios duplicados.
5. Reenviar uma ação ou abertura com recibo após jogada posterior. Conferir o recibo original, a revisão superior no GET e a ausência de regressão ou repetição na interface. Abrir normalmente com nova chave e conferir lote vazio. Conferir também o fallback do recibo de ação legado com revisão zero.
6. Transitar para a sucessora com IA em primeiro e conferir a ordem nova, os contextos de dimensão e a apresentação até o humano. Na última dimensão sem sucessora, conferir fechamento em `frozen`, ações indisponíveis, recuperação da resposta de abertura pela chave original se ela tiver concluído o avanço e `409 PARTY_FROZEN` numa nova abertura.

A T-105 começa com MSW após o acordo. A validação integrada ocorre após a implementação no backend, com os seis cenários e a medição de tamanho do lote e duração da resposta com cinco ajudantes.


### FEAT-22 — Recrutar ajudantes e combate em grupo — `validado`

Base: README §§3.2, 11.3, 19.1, 19.5, 20.2, 21.1 e II.7, ROADMAP v1.02, SPEC-FRONTEND v1.12 (D-68, REQ-110 a REQ-114). Momento 2, um humano por save, incluindo combate de evento, missão e chefe final. A composição da campanha continua definida na criação. Reutilizar os parâmetros aplicáveis do laboratório, inclusive o limite de ciclos. Os relógios ficam desligados.

#### Estado público e intenções

Reutilizar `POST /parties/:partyId/actions`, GET de save e POST de sessão. Proposta de projeção com uma decisão de combate pendente por save, identificada por ID opaco estável, ID do combate, membro responsável e tipo. GET e sessão devolvem a decisão corrente com suas opções públicas. Se o elenco confirmado contiver apenas o iniciador, aplicar as regras de combate solo. Isso vale sem candidato elegível, com lista vazia, com recusa de todos os convidados e com recusa do humano como único convidado.

| Decisão | Quem responde | Intenção e projeção |
|---|---|---|
| Recrutamento | Humano iniciador | `confirmCombatRoster` recebe `combatId`, `decisionId` e IDs dos convidados escolhidos entre os candidatos projetados. Lista vazia confirma solo. O servidor avalia as respostas de IA antes do primeiro ciclo. |
| Convite | Humano convidado pela IA | `respondCombatInvite` recebe `combatId`, `decisionId` e `accept`. A projeção identifica o iniciador e o encontro. |
| Acordo de desempate | Humano que participa do combate | Quando houver empate entre jogadores, a janela anterior ao primeiro ciclo projeta a ordem padrão e as alternativas aceitas pelas IAs. Proposta de `confirmCombatOrder` com `combatId`, `decisionId` e a ordem escolhida. Confirmar a padrão basta para seguir. |
| Turno de combate | Humano combatente | Reutilizar ações da FEAT-13 com `combatId` e `turnId`. Opções, alvos e custos correspondem ao ator humano do turno, inclusive na vez de exploração de uma IA. |
| Entrega de recompensa | Humano destinatário | Reutilizar `resolveReward` com o ID da recompensa corrente. Projetar destinatário e posição no rodízio quando aplicável. |

**Projeção.** `Party.pendingCombatDecision` é opcional em saves e recibos históricos e, nas projeções da FEAT-22, vale `null` ou contém `id`, `combatId`, `memberId` e `type`. Variantes: `roster` com `candidateMemberIds: string[]`, `invite` com `initiatorMemberId` e `cardTitle`, `order` com `defaultMemberIds: string[]` e `alternativeMemberOrders: string[][]`, `turn` com `turnId` e `reward` com `rewardId` e `rotationPosition?: number` (base 1, posição do destinatário na ordem gravada). Os novos corpos usam `inviteeMemberIds: string[]` em `confirmCombatRoster` e `memberIds: string[]` em `confirmCombatOrder`. As variantes de turno e recompensa referenciam as opções já projetadas pela FEAT-13 e por `pendingRewards`.

No combate em grupo, `CombatState.participants` contém `{ memberId, health, maxHealth, condition }`, com `condition: 'standing' | 'knockedOut' | 'escaped'`. `CombatResult.participants` contém `{ memberId, condition, peakDelta, vigorDelta, goldGranted, rewardIds, knockedOut, revived, respawned, skipsNextTurn }`. A condição é a do resultado coletivo antes do respawn. Os deltas registram efeitos do desfecho de combate e penalidade de nocaute, com a conclusão de dimensão no recibo da FEAT-19. Atualizar o resumo conforme as entregas e o respawn forem efetivados. Os campos históricos `CombatState.memberId` e `CombatResult.memberId` continuam identificando o iniciador. A vez de exploração continua em `Party`; o ator vem do turno; o responsável pela escolha vem da decisão. O combate solo conserva sua projeção e os campos novos de elenco e desfecho podem estar ausentes nos recibos antigos.

**Autorização.** Com sessão ativa, só o humano autenticado que é dono da decisão corrente pode responder. Durante a pausa, a decisão autoriza exclusivamente a intenção correspondente, inclusive quando o dono da vez de exploração é IA. Ações de exploração e negociação continuam bloqueadas. Para turno e recompensa, `combatId`/`turnId` e `rewardId`, respectivamente, vinculam a ação à decisão corrente. Aplicar a precedência abaixo após verificar o acesso ao save e a sessão.

1. Payload malformado recebe `400 ACTION_INVALID`. A chave segue as regras das FEATs 20 e 21.
2. A mesma chave e o mesmo corpo validado retomam o checkpoint de uma operação incompleta ou devolvem o `200` original completo se ela terminou, inclusive após uma segunda pausa. A mesma chave com outro corpo validado recebe `409 ACTION_IDEMPOTENCY_CONFLICT`.
3. Chave nova durante um avanço incompleto recebe `409 ACTION_ADVANCE_PENDING`, inclusive se a decisão referenciada já foi consumida nesse avanço.
4. Após a conclusão do avanço, uma resposta com chave nova a uma decisão de consumo único já consumida recebe `409 ACTION_NOT_ALLOWED` com `combatDecisionExpired`, inclusive se o recrutamento já fechou. Uma tentativa tardia de recrutamento no combate identificado, sem referência a uma decisão consumida correspondente, recebe `409 ACTION_NOT_ALLOWED` com `combatRecruitmentClosed`.
5. Nas demais respostas a decisões, verificar os identificadores antes do responsável. ID de decisão, combate, turno ou recompensa superado recebe `409 ACTION_NOT_ALLOWED` com `combatDecisionExpired`, inclusive quando o responsável pela decisão atual é diferente. Com os IDs correntes e responsável incorreto, devolver `409 ACTION_NOT_ALLOWED` com `combatDecisionNotOwned`.
6. Validar fase, candidatos, ordem, alvos e custos. Usar `409 ACTION_NOT_ALLOWED` com `combatCandidateIneligible` para convidado inválido, `combatOrderInvalid` para ordem fora das opções e `combatDecisionPending` para intenção alheia à pausa.

Recusas preservam estado, revisão e RNG.

**Convite e resposta de IA.** Candidatos são outros membros na mesma zona, de pé e aptos a entrar no combate. PA e a posição na ordem das vezes não afetam a elegibilidade. Revalidar na confirmação, rejeitar IDs repetidos e cobrar o custo do encontro uma vez, do iniciador. Como política inicial para aceite, a IA iniciadora convida todos os elegíveis na ordem da campanha. A IA convidada aceita com pelo menos metade dos PV máximos, inclusive na igualdade, e recusa abaixo disso. Usar os PV no momento do convite, sem RNG. O humano aceita ou recusa explicitamente. A confirmação do elenco publica `combatRosterConfirmed` com `initiatorMemberId`, `participantMemberIds` e `declinedMemberIds` e fecha o recrutamento antes de `combatStarted`.

**Desempate.** Usar a ordem da campanha como prioridade padrão entre jogadores e manter a prioridade dos inimigos em empate conforme §19.1. Proposta de alternativa pré-aprovada pelas IAs: mover o humano participante para a frente da prioridade entre jogadores, preservando a ordem relativa das IAs. Oferecer a escolha antes do primeiro ciclo quando houver empate inicial entre jogadores e a alternativa mudar esse empate. Sem humano no elenco ou sem alternativa aplicável, gravar a ordem padrão. Gravar a prioridade escolhida uma vez e aplicá-la somente a empates de Celeridade em todos os ciclos e no rodízio. Recalcular a Celeridade no início de cada ciclo e fixar uma fotografia no desfecho para o rodízio.

#### Pausa, recuperação e acontecimentos

Uma decisão humana é um ponto de conclusão da requisição. Gravar decisão, continuação da vez automática, RNG, revisão e recibo na mesma transação. A requisição que chega à decisão devolve 200 com o estado e o lote já resolvidos. A resposta à decisão usa uma nova chave e retoma a continuação a partir do ponto gravado, uma única vez. Consumir a decisão e gravar a intenção aceita e seu checkpoint serializadamente. Duas chaves concorrentes para uma decisão de consumo único (elenco, convite, ordem ou recompensa) só podem aplicar uma resposta. Intenções de turno continuam sujeitas ao turno atual e às opções e custos autoritativos. Ao atingir outro ponto de decisão humana, concluir o novo recibo e gravar a pausa correspondente. O avanço preserva o ator, a rodada e a vez de exploração enquanto houver trabalho nessa vez. Enquanto o servidor recupera uma operação incompleta, preservar `ACTION_ADVANCE_PENDING`; uma decisão humana já gravada e aguardando resposta aceita a intenção correspondente. GET só projeta. Uma nova abertura de sessão com decisão já gravada devolve a escolha corrente, sem respondê-la; a recuperação de operação interrompida segue FEATs 20 e 21. Uma pausa de turno conserva o mesmo ID enquanto o mesmo turno continuar, mesmo após uma ativação humana. Uma ativação aceita grava e devolve suas opções atualizadas. Para confirmar ou encerrar o turno, usar nova chave.

Propor transições públicas `combatInviteOpened`, `combatInviteAnswered`, `combatRosterConfirmed`, `combatParticipantKnockedOut`, `combatParticipantRevived` e `combatRewardDelivered`, com `combatId`, IDs dos participantes envolvidos, aceite quando aplicável e `rewardId` na entrega. Emitir `combatStarted` com elenco final antes do primeiro turno, e `combatEnded` uma vez no resultado coletivo. Nas vezes automáticas, manter IDs de acontecimento, posições em `combatUpdates` e ordem de resolução conforme a FEAT-21. `DomainEvent.memberId` continua identificando o dono da vez automática, inclusive quando o humano é o ator. Abertura, recuperação e reenvio preservam a semântica de revisão e recibos da FEAT-21 e o sigilo das mãos e da heurística.

#### Desfecho e dependências

- O servidor resolve as regras do README §19.5 e do limite de ciclos do §19.1. Projetar separadamente o resultado coletivo e a saída, penalidade ou recompensa de cada participante.
- Gravar a ordem do rodízio pela Celeridade efetiva dos sobreviventes no desfecho, usando o desempate acordado quando aplicável. Concluir a entrega ou escolha da carta atual antes da próxima compra. As escolhas das IAs são automáticas. Reutilizar o fluxo de escolha por falta de espaço e projetar a próxima decisão humana, se houver.
- Gravar o progresso da missão na transação da vitória, inclusive com dono caído ou que fugiu. No limite de ciclos, os de pé saem como fuga sem custo de Vigor, com a perda de Pico configurada, inclusive em Sem fuga. Aplicar a tabela coletiva aos estados resultantes. Só nocauteados sofrem o revés na derrota.
- Na vitória, calcular uma vez o Pico da carta ou o padrão, acrescido de `bossPeakGain` por inimigo de categoria Chefe derrotado, e aplicar esse total e o Vigor explícito aos participantes de pé. Se o iniciador estiver de pé, entregar a ele ouro e cartas. Se tiver fugido ou estiver caído, dividir o ouro entre os sobreviventes com arredondamento para baixo e perder o resto. Distribuir as cartas pelo rodízio já gravado. Com apenas o iniciador no elenco confirmado, preservar a recompensa da vitória solo histórica mesmo quando ele cair pela Reflexão. Em grupo, se o ataque derrubar o último inimigo e a Reflexão derrubar o último combatente de pé, registrar vitória coletiva, avançar a etapa da missão do dono quando aplicável e aplicar as consequências normais do nocaute. Encerrar sem conceder Pico ou Vigor de combate, distribuir ouro ou comprar cartas de saque. Se for o chefe final, concluir a dimensão uma vez após os respawns, com Pico de conclusão e prêmio máximo para todos os membros.
- Ordem proposta: fixar resultado coletivo e condições individuais, aplicar Pico de vitória e Vigor e registrar o progresso da missão; resolver ouro e todas as cartas do combate, pausando antes da próxima compra se necessário; aplicar os respawns pendentes e a perda da próxima vez segundo a FEAT-14; então retomar a exploração ou concluir a dimensão. A vitória do chefe final conclui a dimensão mesmo com o iniciador fugido ou caído. Aplicar o prêmio máximo e o Pico de conclusão separadamente a todos os membros, uma vez, e então preparar a sucessora ou congelar. As pendências com origem `grandPrize` continuam conforme FEAT-19, resolvidas na sucessora ou após descongelamento, antes de prosseguir com a exploração do destinatário. Sem vitória, preservar os itens de conclusão e manter a dimensão aberta.

#### Cenários para acordo e validação integrada

1. Humano inicia evento com IA que aceita, IA que recusa e membro de outra zona. Conferir elenco, início após confirmação, custo único do iniciador e `409 ACTION_NOT_ALLOWED` com `combatRecruitmentClosed` em tentativa tardia sem referência a uma decisão consumida correspondente. Repetir sem candidatos num save solo legado, com lista vazia e com recusa de todos os convidados. Conferir o fluxo solo quando só o iniciador entrar. Fixar uma IA exatamente na metade dos PV e outra abaixo. Conferir IDs duplicados e que PA zero não impede o convite.
2. IA inicia combate e convida o humano. Testar aceitar e recusar em saves equivalentes. Se o humano for o único convidado e recusar, conferir o fluxo solo da IA iniciadora. Recuperar por GET e sessão no convite e no turno humano. Conferir autorização fora da vez, retomada da mesma vez automática e ordem das transições. Conferir `409 ACTION_NOT_ALLOWED` com `combatDecisionPending` para ação comum durante a pausa. Com ID vencido e responsável diferente, esperar `409 ACTION_NOT_ALLOWED` com `combatDecisionExpired`. Com os IDs correntes e responsável diferente, esperar `409 ACTION_NOT_ALLOWED` com `combatDecisionNotOwned`. Payload malformado recebe `400 ACTION_INVALID`. Conferir ausência de mutação nas recusas. Ao passar a outra decisão humana na mesma vez, verificar que ela tem novo ID e que só as ações correspondentes são aceitas. No mesmo turno, uma ativação aceita mantém o ID e atualiza as opções.
3. Forçar empates, mudança de Celeridade entre ciclos e nocaute seguido de ressurreição. Conferir ordem padrão e alternativa acordada, alvos permitidos, turno pulado, ausência de penalidade após ressurreição e respawn normal numa vitória com aliado ainda caído. Conferir a alternativa com humano primeiro só entre empatados, prioridade do inimigo em empate e ordem padrão num elenco só de IAs. Confirmar que a prioridade gravada também vale em novos empates após recálculo.
4. Forçar fuga falha, fuga de todos, fuga seguida de derrota dos remanescentes e limite de ciclos com participantes de pé e nocauteados. Conferir ataque livre, resultado coletivo, custos e destinatários das penalidades.
5. Comparar vitória com iniciador de pé, caído e fugido. Usar ouro com resto, cartas suficientes para rodízio, empate de Celeridade e escolha humana com inventário cheio. Verificar Pico, Vigor explícito e ausente, progresso único de missão para o dono e missão aberta após derrota ou fuga coletiva. Conferir a ordem do rodízio imutável durante a pausa, nenhuma nova compra antes de resolver a carta corrente, e a vitória coletiva por Reflexão com zero sobreviventes, com progresso da missão quando aplicável, consequências normais do nocaute e nenhum Pico, Vigor, ouro ou compra de cartas de combate. Repetir a Reflexão fatal com elenco final apenas com o iniciador após lista vazia ou recusas. Conferir vitória, recompensa solo histórica e nocaute.
6. Vencer chefe final com iniciador fora de combate, tanto com sucessora quanto na última dimensão. Conferir bônus, recompensas, respawn, conclusão única e transição ou congelamento na ordem acordada. Cobrir a vitória por Reflexão com zero sobreviventes no chefe final. Conferir ausência de recompensas de combate e conclusão única após os respawns, com Pico de conclusão e prêmio máximo para todos os membros. Cobrir também chefe sem fuga permitida e desfecho sem vitória. Conferir Pico de Chefe por inimigo Chefe derrotado, destinatários distintos do Pico de conclusão e prêmio máximo, e escolha do prêmio após a transição ou o descongelamento. Durante a escolha de saque do combate, verificar que o save permanece na dimensão de origem e o respawn está pendente, quando esses estados coexistirem em uma fixture de combate.
7. Interromper operação antes da decisão e perder o 200 que confirma uma decisão. Retomar pela chave original e por sessão nos casos aplicáveis. Reenviar em paralelo e após revisão posterior. Comparar estado, RNG e recibos com execução de controle e verificar na interface que a apresentação e o estado não regridem. Enviar duas chaves concorrentes para a mesma decisão de consumo único. A chave concorrente recebe `409 ACTION_ADVANCE_PENDING` durante a recuperação e `409 ACTION_NOT_ALLOWED` com `combatDecisionExpired` após o consumo e a conclusão do avanço, inclusive para recrutamento já fechado. Reenviar a chave vencedora com o mesmo corpo e esperar o `200` original completo mesmo depois de gravada uma segunda pausa. Conferir consumo único e que GET e sessão preservam a decisão corrente.

Preparar URL, IDs de saves, catálogo, sementes, estado inicial e resultados por participante. T-109 começa após o acordo. T-112 usa API real, MSW desligado e os cenários acima.

#### Aditivo FEAT-12 / FEAT-13 / FEAT-22 / FEAT-37 — Durações de desfecho — `validado`

Na T-192 do frontend, a restrição deste aditivo aplica-se somente a passos `effect` de desfechos de cartas de combate. Em desfechos de eventos aleatórios, `untilEventPhaseEnd` e `untilEventEnd` continuam admitidas. O passo cria o status marcado ao executar. `untilEventPhaseEnd` usa a fase efetivamente executada (`success` ou `setback`). Durante uma pausa para escolha de recompensa, os status já criados permanecem. O fechamento do encontro remove ambos.

Em cartas de combate, a restrição vale para vitória e derrota, em solo e em grupo. O Editor omite as duas durações na autoria guiada de desfechos de combate. Na criação, edição, publicação ou importação de uma carta de combate, o backend recusa essas durações com `CONTENT_INVALID` e aponta `goodOutcome.steps.<índice>.effect.duration` ou `badOutcome.steps.<índice>.effect.duration` em `details.fields[].path`. Na prévia e na gravação da importação em lote, a unidade afetada retorna `rejected` com `CONTENT_INVALID` e o caminho em `error.fields[].path`, conforme o modo da FEAT-37. No modo `collections`, o caminho absoluto identifica a carta dentro da coleção.

| Cenário | Resultado esperado |
| --- | --- |
| Evento aleatório em êxito ou revés, com um passo marcado de cada duração antes de uma recompensa pendente | Carta aceita. Ambos os status aparecem durante a pausa e são removidos quando o encontro termina. |
| Cada duração em vitória ou derrota de carta de combate | Opção ausente na autoria guiada. Entrada JSON recusada com `CONTENT_INVALID` no caminho do passo, inclusive na importação. |

O inventário informado pelo backend abrangeu quatro cartas de combate publicadas, um rascunho e 657 saves, sem ocorrências afetadas. Esse ambiente dispensa migração. O frontend confirmou na API real v1.66, com MSW desligado, a recusa de publicação e a preservação dos quatro rascunhos descartáveis. Confirmou também os dois status durante a escolha de recompensa e a expiração ao fechar o encontro, no êxito e no revés. Evidências nos devlogs 171 do backend e 248 do frontend.

#### Aditivo T-336 — Carta nas decisões anteriores ao primeiro ciclo — `validado`

Base: README §19.5, SPEC-FRONTEND REQ-311 (D-171). Com convite, elenco ou desempate pendente, o palco mostra a carta revelada ao lado da decisão. Hoje `combat` ainda é `null` nesse momento e a decisão traz no máximo `cardTitle`.

As variantes `roster`, `invite` e `order` de `pendingCombatDecision` ganham `card`:

```ts
type PendingRecruitmentDecision = {
  id: string
  combatId: string
  memberId: string
  card?: CombatEventCard // ausente só em recibos gravados antes deste aditivo
} & (
  | { type: 'roster'; candidateMemberIds: string[] }
  | { type: 'invite'; initiatorMemberId: string; cardTitle: string }
  | { type: 'order'; defaultMemberIds: string[]; alternativeMemberOrders: string[][] }
)
```

- É a mesma projeção de `CombatState.card` do combate que vai começar, em combate de evento, de missão e de chefe final (neste, `card.id` é o da Carta de Dimensão, como no aditivo da FEAT-13).
- Toda projeção nova envia `card`: GET do save, POST de sessão e POST de ação. Saves com recrutamento já pendente também, pois a carta é a do recrutamento gravado.
- `cardTitle`, `turn` e `reward` não mudam. Sem intenção, erro nem sorteio novos.

| Cenário | Resultado esperado |
| --- | --- |
| Humano inicia o evento "Emboscada de Goblins" com um ajudante elegível na zona | `pendingCombatDecision.type: "roster"`, com `card.title: "Emboscada de Goblins"` e o inimigo "Goblin Salteador"; `combat: null`. |
| IA inicia o mesmo combate e convida o humano | `type: "invite"`, `card.title` igual a `cardTitle`. GET e POST de sessão devolvem a mesma `card`. Após `accept: true` sem empate, `combat.card` é igual a ela. |
| Empate de Celeridade entre jogadores antes do primeiro ciclo | `type: "order"` com a mesma `card`; após `confirmCombatOrder`, `combat.card` é igual a ela. |
| Recrutamento no chefe final | `card.id` = id da Carta de Dimensão e `card.title` = título do chefe. |
| `respondCombatInvite` com `decisionId` superado | `409 ACTION_NOT_ALLOWED` com `combatDecisionExpired`, sem mutação; o GET mantém a decisão corrente e a sua `card`. |

### FEAT-23 — Negociação — `validado`

Base: README §§11.3–11.4, 23, 28.1 e II.7, ROADMAP v1.16 e SPEC-BACKEND v1.20 (REQ-192 a REQ-195, T-118). O escopo é a campanha com um humano e ajudantes de IA.

#### Intenções e projeção

Reutilizar `POST /parties/:partyId/actions` e os recibos das FEATs 20 e 21. O servidor identifica o humano pela sessão, o iniciador pela vez e o destinatário pelo ID do membro. A oferta contém o lote completo dos dois lados.

```ts
type IndexedTradeItem = {
  space: 'inventory' | 'mountInventory'
  slotIndex: number
  cardId: string
  copies: number
}

type UnindexedTradeItem = {
  space: 'tcgFolder' | 'mountTcgFolder' | 'completionItems'
  cardId: string
  copies: number
}

type TradeItem = IndexedTradeItem | UnindexedTradeItem
type TradeSide = { gold: number; items: TradeItem[] }

type TradeAction =
  | { type: 'negotiate'; inviteeMemberId: string; expectedRevision: number; offered: TradeSide; requested: TradeSide }
  | { type: 'respondToTrade'; tradeId: string; accept: boolean }
  | { type: 'cancelTrade'; tradeId: string }

type TradeItemView =
  | (IndexedTradeItem & { equipmentState?: EquipmentState })
  | UnindexedTradeItem

type TradeSideView = { gold: number; items: TradeItemView[] }
type TradeMemberOptions = TradeSideView & { memberId: string }
type TradeOptions = { initiator: TradeMemberOptions; targets: TradeMemberOptions[] }
type TradeReference = { tradeId: string; initiatorMemberId: string; inviteeMemberId: string }
type TradeResolution = TradeReference & { outcome: 'accepted' | 'declined' | 'cancelled' }

type PendingTrade = {
  id: string
  initiatorMemberId: string
  inviteeMemberId: string
  offered: TradeSideView
  requested: TradeSideView
  decisionDeadlineAt: null
  availableActions: ('respondToTrade' | 'cancelTrade')[]
}
```

- Ouro é inteiro seguro não negativo, cópias são inteiros seguros positivos, índices são de base zero e cada origem (espaço e índice ou espaço e carta) aparece no máximo uma vez por lado. Exigir pelo menos uma transferência. A revisão vincula os índices ao estado consultado. O backend lê o estado real da cópia a partir da origem validada. `equipmentState` é um campo exclusivo da projeção, presente em todo equipamento com índice (inclusive no estado padrão da FEAT-17) e omitido nos demais itens. As opções mostram os máximos disponíveis. A oferta mostra os valores e cópias selecionados por cada lado, com o estado das cópias na abertura.
- No catálogo, uma carta de zona pode proibir a negociação com a entrada `{ "kind": "forbidTrade" }` em `effects[].activation[]`, sem campos adicionais. `GET /catalog/cards/fixture.old-mine` é um exemplo.
- Nas projeções atuais, publicar sempre na raiz de `Party` `tradeOptions: TradeOptions | null` e `pendingTrade: PendingTrade | null`. Publicar `tradeOptions` com o humano iniciador e os destinatários elegíveis na mesma zona quando `negotiate` estiver em `members[].player.availableActions` do membro elegível, inclusive com 0 PA. A tela consulta a lista do anfitrião para habilitar **Negociar**. Em combate, escolha pendente, vez da IA, zona proibitiva ou sem destinatário elegível, publicar `tradeOptions: null` e omitir `negotiate` das ações disponíveis. Publicar `pendingTrade: null` quando não houver oferta aguardando resposta. Aceitar saves anteriores sem esses campos, interpretando a ausência de oferta como nenhuma oferta e calculando as opções para a projeção atual. Recibos históricos podem omitir ambos os campos e são devolvidos como gravados.
- A IA responde dentro do próprio `negotiate` humano. O `200 PartyActionResponse` inclui `tradeResult: TradeResolution` com `accepted` ou `declined`, e `pendingTrade: null`. O mesmo campo `tradeResult` é obrigatório no 200 das intenções `respondToTrade` e `cancelTrade` bem-sucedidas e identifica a oferta que a intenção resolveu, inclusive se o avanço abrir outra oferta no mesmo recibo. O campo é omitido nas demais respostas de ação atuais, em GET e em respostas de sessão. Recibos anteriores podem omiti-lo. O reenvio mantém o resultado original.
- Durante uma oferta pendente, só o humano convidado pode responder e só o humano iniciador pode cancelar, com as ações normais bloqueadas. No escopo atual, a única oferta pendente exposta é da IA ao humano. Ela tem `pendingTrade.availableActions: ['respondToTrade']`. A ação `cancelTrade` fica prevista para oferta pendente do próprio iniciador, sem percurso HTTP bem-sucedido para o humano neste escopo.
- Uma negociação aceita aplica as duas saídas e depois as duas entradas na mesma transação. Entradas seguem a ordem dos itens na oferta e preenchem primeiro os espaços do personagem, depois os da montaria. Ouro deve caber nas bolsas pelo saldo final. Itens de conclusão ficam na área própria. Uma recusa ou cancelamento encerra a oferta sem transferência nem gasto de PA.

#### Pausa, retomada e acontecimentos

- Como na FEAT-22, a oferta da IA ao humano conclui a requisição corrente. Gravar `pendingTrade`, continuação, RNG, revisão e recibo na mesma transação. A ação ou abertura de sessão devolve 200 com a oferta e os acontecimentos já produzidos. GET e reabertura com chave nova projetam a mesma oferta, com `decisionDeadlineAt: null`, sem avançar a vez. Reabrir pela chave de uma sessão já concluída devolve seu recibo original.
- Uma resposta válida com chave nova consome a oferta uma vez sob a trava do save, grava a intenção e seu checkpoint e retoma o ator e a rodada originais a partir da continuação gravada. Caso encontre outra escolha humana, grava a nova pausa e conclui o recibo da requisição de resposta. Reenviar a chave e o corpo validados originais de uma requisição concluída devolve seu próprio 200 completo, inclusive após outra pausa ou mudança de revisão. Durante recuperação de uma operação incompleta, a chave original e o POST de sessão seguem as FEATs 20 e 21.
- Acrescentar aos `domainEvents` das vezes automáticas as variantes `{ type: 'tradeOpened'; payload: TradeReference }` e `{ type: 'tradeResolved'; payload: TradeResolution }`, com o cabeçalho da FEAT-21. `DomainEvent.memberId` é o dono da vez, inclusive quando o humano responde a uma IA. `tradeOpened` entra no lote que chega à pausa e `tradeResolved` no lote da resposta que retoma a vez. Entre duas IAs a decisão é síncrona e a abertura precede a resolução no lote da mesma vez. O reenvio conserva IDs, ordem e conteúdo. O lote, as opções e a oferta expõem somente bens negociáveis, conforme a projeção da FEAT-20.

#### Recusas HTTP e precedência

Após verificar acesso ao save e sessão, aplicar a ordem abaixo.

1. Forma inválida da intenção ou da chave obrigatória recebe `400 ACTION_INVALID`, conforme a FEAT-20. Inclui tipos, quantidades, origens duplicadas e oferta vazia dos dois lados.
2. Para uma chave conhecida, corpo validado diferente recebe `409 ACTION_IDEMPOTENCY_CONFLICT`. Corpo igual recupera a operação incompleta ou devolve o recibo concluído antes das verificações do estado corrente.
3. Chave nova durante avanço incompleto gravado recebe `409 ACTION_ADVANCE_PENDING`, inclusive se o avanço já consumiu o ID informado. Quando o estado gravado está aguardando resposta humana, a intenção correspondente pode seguir.
4. As recusas de regra recebem `409 ACTION_NOT_ALLOWED` com `error.details.reason`. Em `negotiate`, verificar combate (`combatInProgress`), escolha pendente (`choicePending`), titularidade da vez (`notYourTurn`), revisão (`staleTradeRevision`), proibição da zona (`zoneActionUnavailable`), destinatário elegível (`tradeTargetUnavailable`) e, por fim, posse e capacidade de ambos (`tradeOfferUnavailable`). Em `respondToTrade` e `cancelTrade`, verificar primeiro o ID corrente (`staleTrade` se ausente, consumido ou divergente) e depois o ator autorizado para a intenção (`choicePending`). No aceite autorizado, revalidar combate, permissão da zona, elegibilidade, posse e capacidade, nessa ordem e com os motivos da abertura. A resposta referencia a oferta pelo ID.

Para `tradeOfferUnavailable`, usar o envelope do §1.4 com `error.code: 'ACTION_NOT_ALLOWED'` e `error.details: { reason: 'tradeOfferUnavailable', memberId: string, cause: 'assetUnavailable' | 'inventoryFull' | 'tcgFolderFull' | 'purseFull' }`. `memberId` identifica o membro sem o bem de saída ou sem capacidade para receber. Conferir posse dos dois lados antes da capacidade final. Dentro de cada conferência, avaliar iniciador antes do destinatário. Para cada membro, verificar inventário, pasta e bolsa nessa ordem na validação de capacidade. Devolver a primeira falha.

Duas chaves concorrentes podem consumir a oferta uma única vez. A segunda recebe `ACTION_ADVANCE_PENDING` se encontrar o checkpoint incompleto, ou `staleTrade` depois que o avanço completar, inclusive se houver uma nova pausa. Uma recusa HTTP deixa intacto o estado que encontrou. Se a revalidação do aceite falhar, a própria oferta continua pendente, com os mesmos bens, PA, revisão e RNG.

#### Cenários para acordo e validação integrada

| Cenário | Resultado esperado |
|---|---|
| Humano → IA com 0 PA | Na mesma zona, `negotiate` está disponível. Exercitar aceite e recusa em estados preparados. Os dois POSTs devolvem 200 com `tradeResult` explícito e `pendingTrade: null`. Conferir bens transferidos apenas no aceite, PA preservados e reenvio com o resultado original. |
| Projeções | Consultar os inventários normal e extra com um equipamento de estado padrão e outro modificado e comparar `equipmentState` das opções e da oferta com a cópia de origem. Conferir a omissão nos demais itens. Em combate, escolha pendente, vez da IA, zona proibitiva e sem alvo elegível, verificar `tradeOptions: null` e ausência de `negotiate`. Carregar save legado e reenviar recibo histórico sem os dois campos. |
| IA → humano e retomada | Capturar 200, oferta, revisão e lote inicial. GET e nova sessão devolvem a mesma oferta e prazo nulo, com `respondToTrade` como única ação. Em execuções distintas, aceitar e recusar com chave nova, conferir `tradeResult` e retomar o ator e a rodada gravados. Se o avanço chegar a outra escolha humana, a resposta deve registrar a nova pausa em seu próprio recibo. Reenviar cada chave com o corpo original e comparar cada recibo integralmente. |
| Concorrência e recuperação | Enviar duas chaves para a mesma oferta. Injetar interrupção após gravar o consumo para verificar `ACTION_ADVANCE_PENDING` enquanto o avanço está incompleto. Retomar pela chave original ou pela sessão e exigir `staleTrade` da concorrente após a conclusão, inclusive diante de outra escolha gravada. Corpo validado diferente com a chave vencedora retorna `ACTION_IDEMPOTENCY_CONFLICT`. Conferir consumo e transferência únicos. |
| IA → IA (REQ-194) | Usar dimensão de teste cujo requisito de itens seja uma cópia de A e de B. Na vez da IA 1, ela tem só A e a IA 2 só B, na mesma zona. Sem veto de sobrevivência, preparar uma oferta de ouro por B que deixe a IA 1 com A e B e a IA 2 com o ouro acordado. Confirmar que nenhuma IA completava o requisito antes da troca. Para a recusa, preparar uma oferta legal que dê ganho de ouro ao iniciador e perda líquida de ouro à convidada, sem conclusão para nenhum lado, sem ganho dela em missão ou Pico e sem mudança de sobrevivência. Os bens da oferta ficam intactos e a vez continua. Em ambos os casos, conferir `tradeOpened` antes de `tradeResolved` no lote automático e o desfecho correspondente. Reenviar a chave e o corpo originais e comparar IDs e ordem, sem reaplicar a transferência. |
| Capacidade bilateral | Encher os inventários dos dois lados e trocar itens que liberem, pelas saídas, o espaço exato para as entradas. Conferir que o equipamento chega com refino, encantamentos, reparos e quebra preservados. Completar a pasta principal do destinatário e verificar a entrada de uma carta na pasta extra com espaço. Testar bolsa no limite após o saldo bilateral e repetir em outro estado com o saldo final uma unidade acima da capacidade. O segundo lote recebe `tradeOfferUnavailable` com `purseFull`, sem transferência de nenhum bem. |
| Restrições e revalidação | Cobrir corpo inválido, combate, escolha pendente, revisão antiga, zona proibida, alvo inelegível, bem ausente e espaço insuficiente. Comparar motivo e, em `tradeOfferUnavailable`, membro e causa. Revalidar em teste controlado um aceite com posse ou capacidade alterada e comparar a oferta, bens, PA, revisão e RNG antes e depois da recusa HTTP. |
| Cancelamento | Exercitar no domínio uma oferta pendente cancelada pelo iniciador, com liberação da escolha, bens e PA preservados. Na API deste escopo, tentar cancelar a oferta da IA como humano convidado e esperar `choicePending`. Usar um ID superado e esperar `staleTrade`, mesmo com ator incompatível. Na interface, conferir que a oferta da IA permite responder e que a oferta humana recebe resultado síncrono. |

### FEAT-24 — Métricas da IA no laboratório — `validado`

Base: README II.6, II.7 e Apêndice B (L4), ROADMAP v1.18 e SPEC-BACKEND v1.21 (REQ-196 a REQ-200, D-159 a D-162). Como as demais rotas `/lab/*`, só existe com o laboratório ligado; desligado, `404 NOT_FOUND`.

#### Configuração

`GameConfigValues` ganha quatro chaves inteiras, com `values`, `defaults` e `limits` como as demais (PATCH tudo ou nada, reset, `LAB_CONFIG_INVALID` com `notInteger`/`outOfRange`). Só valem para a simulação; campanhas não as fotografam.

| Chave | Padrão | Mínimo–máximo | Uso |
|---|---|---|---|
| `aiSimulationMaxRuns` | 20 | 1–100 | Teto de `runs` por pedido. |
| `aiSimulationMaxRounds` | 200 | 1–300 | Rodadas por execução antes de parar sem conclusão. |
| `aiTargetMaxKnockoutsPer100Rounds` | 10 | 0–100 | Meta: nocautes por 100 rodadas-membro, no máximo. |
| `aiTargetMaxRoundsToComplete` | 60 | 1–1000 | Meta: média de rodadas até concluir, no máximo. |

#### Endpoint

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| POST | `/lab/ai-simulations` | `AiSimulationRequest` | `200` `AiSimulationReport` | `400` `AI_SIMULATION_INVALID`, `404` `CARD_NOT_FOUND`, `409` `DIMENSION_INVALID`, `404` `NOT_FOUND` |

Síncrono: a resposta traz o relatório completo. Roda `runs` campanhas só de ajudantes de IA, preparadas e avançadas pelas regras das FEATs 20 a 23 com as prioridades vigentes (`aiPlayerPriorities`), cada uma até a primeira conclusão da dimensão ou até `aiSimulationMaxRounds` rodadas. **Nada é gravado**: nenhuma campanha aparece em `/parties`. Mesmo pedido, configuração e conteúdo → mesmo relatório.

#### Tipos

```ts
/** POST /lab/ai-simulations */
interface AiSimulationRequest {
  /** Carta de Dimensão publicada. */
  dimensionCardId: string
  /** Ajudantes de IA, de 1 a values.maxPlayers. */
  aiCount: number
  /** Execuções, de 1 a values.aiSimulationMaxRuns. */
  runs: number
  /** Inteiro de 0 a 2147483647; a execução i (base 0) usa seed + i. */
  seed: number
}

interface AiSimulationRun {
  index: number
  seed: number
  /** Concluiu a dimensão antes do teto. */
  completed: boolean
  /** Rodadas iniciadas até a conclusão ou o teto (a rodada da conclusão conta). */
  rounds: number
  /** Nocautes de membros (README 21) na execução. */
  knockouts: number
  /** knockouts × 100 ÷ (aiCount × rounds), 2 casas. */
  knockoutsPer100Rounds: number
}

interface AiSimulationTarget {
  /** Valor vigente da chave de meta. */
  target: number
  /** Valor medido (null só em roundsToComplete sem execução concluída). */
  value: number | null
  /** value ≤ target; false quando value é null. */
  met: boolean
}

interface AiSimulationReport {
  request: AiSimulationRequest
  /** Limite de rodadas usado (values.aiSimulationMaxRounds). */
  maxRounds: number
  runs: AiSimulationRun[] // em ordem de index
  summary: {
    /** Concluídas ÷ runs, 2 casas (0 a 1). */
    completionRate: number
    /** Média de rounds das concluídas, 2 casas; null sem nenhuma. */
    meanRoundsToComplete: number | null
    /** Soma de knockouts × 100 ÷ soma de (aiCount × rounds), 2 casas. */
    knockoutsPer100Rounds: number
  }
  targets: {
    knockoutsPer100Rounds: AiSimulationTarget // aiTargetMaxKnockoutsPer100Rounds
    roundsToComplete: AiSimulationTarget // aiTargetMaxRoundsToComplete
  }
}

/** details do erro AI_SIMULATION_INVALID. */
interface AiSimulationInvalidDetails {
  fields: {
    /** null só com invalidBody; com unknownKey, o nome recebido. */
    field: string | null
    reason: 'invalidBody' | 'unknownKey' | 'required' | 'notString' | 'notInteger' | 'outOfRange'
  }[]
}
```

Arredondamento: meio para cima, 2 casas. O frontend exibe os valores como vêm; não recalcula. `CARD_NOT_FOUND`: `dimensionCardId` inexistente, não publicado ou que não é Carta de Dimensão. `DIMENSION_INVALID`: a preparação da dimensão falhou (como na criação de grupo, FEAT-06); nada é devolvido parcialmente.

#### Cenários de validação

Conteúdo de teste do backend (`fixture`), laboratório ligado e configuração padrão. Os números exatos das execuções (`rounds`, `knockouts`, `completed`) saem da implementação e são entregues na validação integrada (T-125), junto com as sementes.

- Quando `GET /lab/config`, então `values` e `defaults` trazem `aiSimulationMaxRuns: 20`, `aiSimulationMaxRounds: 200`, `aiTargetMaxKnockoutsPer100Rounds: 10`, `aiTargetMaxRoundsToComplete: 60`, e `limits` as faixas da tabela.
- Quando `PATCH /lab/config` com `{ "aiSimulationMaxRuns": 0 }`, então `400 LAB_CONFIG_INVALID` com `details.fields = [{ "field": "aiSimulationMaxRuns", "reason": "outOfRange" }]`.
- Quando `POST /lab/ai-simulations` com `{ "dimensionCardId": "fixture.test-dimension", "aiCount": 2, "runs": 3, "seed": 42 }`, então `200` com `runs` de `index` 0, 1, 2 e `seed` 42, 43, 44; `maxRounds: 200`; cada `rounds` entre 1 e 200; `summary` e `targets` coerentes com as fórmulas acima; `GET /parties` não muda.
- Repetir o pedido anterior → corpo idêntico.
- Dado `PATCH /lab/config` com `{ "aiSimulationMaxRounds": 1 }`, quando o mesmo pedido, então toda execução tem `rounds: 1` e, se nenhuma concluir, `meanRoundsToComplete: null` e `targets.roundsToComplete = { "target": 60, "value": null, "met": false }`.
- Quando `POST /lab/ai-simulations` com `{ "dimensionCardId": "fixture.test-dimension", "aiCount": 0, "runs": 21, "seed": 1.5, "foo": 1 }`, então `400` com `{ "error": { "code": "AI_SIMULATION_INVALID", "message": "Simulação do laboratório inválida.", "details": { "fields": [{ "field": "aiCount", "reason": "outOfRange" }, { "field": "runs", "reason": "outOfRange" }, { "field": "seed", "reason": "notInteger" }, { "field": "foo", "reason": "unknownKey" }] } } }`.
- Quando `POST /lab/ai-simulations` com `{}`, então `400 AI_SIMULATION_INVALID` com `required` para `dimensionCardId`, `aiCount`, `runs` e `seed`, nessa ordem.
- Quando o corpo tem `"dimensionCardId": "fixture.nope"` (demais campos válidos), então `404` com `{ "error": { "code": "CARD_NOT_FOUND", "message": "Carta não encontrada." } }`.
- Dado o laboratório desligado, quando `POST /lab/ai-simulations`, então `404 NOT_FOUND`.

### FEAT-34 — HUD: composição dos modificadores e avatar — `validado`

Origem: HUD da partida (spec FE REQ-151 e REQ-152, D-77 itens 7 e 8; T-141). README 7.1, 7.4 (composição) e 28.1 (criação do grupo). Decisões do autor em 2026-12-01: parcela tipada com rótulo, operação e número; galeria de avatares listada pelo backend.

**Altera:** FEAT-05/06 (`CreatePartyRequest`, `PartyMember`, `PartyInvalidDetails`), FEAT-10/11 (`PlayerState`). Saves de antes desta versão são lidos com `avatarId: null`.

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| GET | `/catalog/avatars` | — | `200` `AvatarOption[]` | — |
| POST | `/parties` | `CreatePartyRequest` (com `avatarId?`) | `201` `Party` | `400` `PARTY_INVALID` (motivo novo `unknownAvatar`) |

#### Tipos

```ts
/** GET /catalog/avatars. Ordem de exibição da galeria. As imagens ficam no frontend, pelo id (como a arte das cartas). */
interface AvatarOption {
  id: string
  /** Nome acessível em pt-BR. */
  name: string
}

interface CreatePartyRequest {
  // … campos atuais
  /** FEAT-34. Opcional; ausente = sem avatar. Precisa existir em GET /catalog/avatars. */
  avatarId?: string
}

interface PartyMember {
  // … campos atuais
  /** FEAT-34. `null` sem avatar (ajudantes de IA e saves antigos). */
  avatarId: string | null
}

/** FEAT-34. Uma parcela da composição de um modificador, na ordem em que o backend a aplica. */
interface ModifierComponent {
  /** Origem em pt-BR, pronta para exibir: ex. "Base da classe", "Espada curta", "Pico", "Fúria". */
  label: string
  /** `add`: soma `amount` (pode ser negativo). `multiply`: multiplica por `amount`. */
  operation: 'add' | 'multiply'
  amount: number
}

interface PlayerState {
  // … campos atuais
  /** FEAT-34. Para cada modificador, as parcelas que levam a `effectiveModifiers[m]`. Nunca vazio. */
  modifierBreakdown: Record<Modifier, ModifierComponent[]>
}

// PartyInvalidDetails: `field` ganha 'avatarId'; `reason` ganha 'unknownAvatar'. Ordem de `fields`: name, characterName, playerClass, avatarId, members.
```

Regras do formato (o frontend não calcula):
- O backend garante que aplicar as parcelas na ordem, com o arredondamento para baixo e o piso 0 do README 7.4 só no fim, dá `effectiveModifiers[m]`. O frontend mostra as parcelas como vêm e "Valor final" com `effectiveModifiers[m]`; não soma nem confere.
- `amount` vem com até 2 casas, nas duas operações (v1.35: `add` pode ter decimais por causa do refino, ex.: `3.15`). O frontend só formata: `add` → "+3" / "+3,15" / "−2"; `multiply` → "×1,10".
- Parcelas iguais a zero ou a ×1 são omitidas pelo backend, exceto a base, que sempre vem primeiro (mesmo 0).
- **Parcelas e rótulos (v1.35, BE)**, nesta ordem (a do README 7.4):
  1. Base: `"Base da classe"` (modificadores da classe ativa) ou `"Valor padrão"` (sem classe ativa); `add`.
  2. Uma por equipamento em uso que funciona, na ordem de `EquipmentSlot`, e depois a montaria: `label` = nome da carta; `add` = modificadores da carta + refino + efeitos passivos de valor fixo dela.
  3. Uma por habilidade passiva que funciona: `label` = nome da habilidade; `add`.
  4. Uma por status com bônus fixo, na ordem de `statuses`: `label` = nome da carta de origem; `add`.
  5. `"Pico"`: `multiply` = (100 + Pico) ÷ 100.
  6. `"Percentuais"`: `multiply` = max(0, 100 + soma de todos os percentuais) ÷ 100. Uma parcela só: o README 7.4 soma os percentuais num único fator, e parcelas separadas multiplicadas não dariam o mesmo valor.
- Galeria de avatares (v1.35, BE): o backend lê a lista de `CONTENT_DIR/avatars.json` (`AvatarOption[]`, na ordem do arquivo); sem o arquivo, `[]`. Não depende do laboratório nem das cartas publicadas; lista vazia é válida (a tela mostra "Novo jogo" sem o grupo "Avatar"). A mesma lista valida o `avatarId` do `POST /parties`.
- `avatarId` só aceita string ou ausência; `null` → `notString`.

#### Cenários de validação

Conteúdo `fixture` (com `avatars.json` de teste) e configuração padrão.

- Quando `GET /catalog/avatars`, então `200` com pelo menos 2 itens, em ordem, cada um `{ "id": string, "name": string }`, ids distintos. Conteúdo de teste e MSW: `[{ "id": "test-avatar-a", "name": "Avatar A" }, { "id": "test-avatar-b", "name": "Avatar B" }]`.
- Quando `POST /parties` com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior", "avatarId": "test-avatar-b" }`, então `201` com `members[0].avatarId: "test-avatar-b"`; um `GET /parties/:id` seguinte devolve o mesmo.
- Quando `POST /parties` sem `avatarId`, então `201` com `members[0].avatarId: null`. Ajudantes de IA (`aiHelperCount: 2`) vêm com `avatarId: null`.
- Quando `POST /parties` com `"avatarId": "nope"`, então `400` `PARTY_INVALID` com `details.fields = [{ "field": "avatarId", "reason": "unknownAvatar" }]`; com `"avatarId": 7` ou `null`, `reason: "notString"`; um `GET /parties` seguinte não muda.
- Dado o grupo recém-criado (Guerreiro, sem equipamento), então `modifierBreakdown.attack = [{ "label": "Base da classe", "operation": "add", "amount": 6 }, { "label": "Pico", "operation": "multiply", "amount": 1.1 }]` e `effectiveModifiers.attack: 6`; `modifierBreakdown.piercing = [{ "label": "Base da classe", "operation": "add", "amount": 0 }, { "label": "Pico", "operation": "multiply", "amount": 1.1 }]`; os 7 modificadores têm lista não vazia.
- Com a arma `B` da FEAT-10 equipada (`effectiveModifiers.attack: 9`), então `modifierBreakdown.attack = [{ "label": "Base da classe", "operation": "add", "amount": 6 }, { "label": "Lâmina do Crepúsculo", "operation": "add", "amount": 3 }, { "label": "Pico", "operation": "multiply", "amount": 1.1 }]`.
- Com o status de `T` da FEAT-11 ativo (+3 de Ataque), então `modifierBreakdown.attack` tem, antes do Pico, a parcela `{ "label": "Tônico de Força", "operation": "add", "amount": 3 }`; ao expirar, ela some.
- Com a Armadura do Guardião (`fixture.guardian-armor`, +10 de Defesa, passivo +20%) equipada, então `modifierBreakdown.defense = [{ "label": "Base da classe", "operation": "add", "amount": 5 }, { "label": "Armadura do Guardião", "operation": "add", "amount": 10 }, { "label": "Pico", "operation": "multiply", "amount": 1.1 }, { "label": "Percentuais", "operation": "multiply", "amount": 1.2 }]` e `effectiveModifiers.defense: 19`.
- Save gravado antes desta versão → aberto com `avatarId: null` e `modifierBreakdown` preenchido.


### FEAT-35 — Imagens do conteúdo — `validado`

Origem: SPEC-BACKEND v1.37 (REQ-206 a REQ-211, D-167 a D-172; T-144). README 27, II.4, II.6. Decisão do autor em 2026-12-01: servidor de imagens local (`nginx`) no compose do backend; o backend grava, o `nginx` serve. Nada muda nas regras do jogo.

**Altera:** FEAT-04 (`Card` ganha `artAssetId` e `imageUrl`), FEAT-31 (`CardInput`, `CollectionExport` v2, rotas novas em `/lab/content`), FEAT-34 (`AvatarOption` ganha `assetId` e `imageUrl`; a galeria passa a ser editada no laboratório). Conteúdo de antes desta versão é lido com `artAssetId: null` / `imageUrl: null`.

**Acesso:** as rotas `/lab/content/assets` e `/lab/content/avatars` seguem a FEAT-31: só existem com o laboratório ligado; desligado, `404` `NOT_FOUND`. `GET /catalog/avatars` e as imagens não dependem do laboratório.

**Imagens:** servidas fora do backend, pela `imageUrl` (padrão local `http://localhost:8080/assets/<id>`), com `Cache-Control: public, max-age=31536000, immutable` (o `id` é o hash do conteúdo, então o arquivo de um `id` nunca muda). O frontend usa `imageUrl` como vem e **nunca monta a URL** (§1.3); `null` → o frontend mostra o substituto dele.

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| POST | `/lab/content/assets` | `multipart/form-data`, campo `file` (PNG, JPEG ou WebP; até 2 MB) | `201` `Asset` | `400` `ASSET_INVALID`, `413` `ASSET_TOO_LARGE` |
| GET | `/lab/content/assets` | — | `200` `Asset[]` (ordem de `id`) | — |
| DELETE | `/lab/content/assets/:assetId` | — | `204` | `404` `ASSET_NOT_FOUND`, `409` `CONTENT_IN_USE`, `409` `CONTENT_REFERENCED` |
| GET | `/lab/content/avatars` | — | `200` `AvatarOption[]` (ordem da galeria) | — |
| POST | `/lab/content/avatars` | `AvatarInput` | `201` `AvatarOption` (entra no fim da galeria) | `400` `CONTENT_INVALID`, `409` `CONTENT_ID_TAKEN` |
| PUT | `/lab/content/avatars/:avatarId` | `AvatarInput` | `200` `AvatarOption` | `400` `CONTENT_INVALID`, `404` `AVATAR_NOT_FOUND`, `409` `CONTENT_ID_TAKEN`, `409` `CONTENT_IN_USE` |
| DELETE | `/lab/content/avatars/:avatarId` | — | `204` | `404` `AVATAR_NOT_FOUND`, `409` `CONTENT_IN_USE` |
| GET | `/catalog/avatars` | — | `200` `AvatarOption[]` (agora com `assetId` e `imageUrl`) | — |
| POST | `/lab/content/import` (FEAT-31) | `CollectionExport` v1 ou v2 | `201` `ImportResult` | os da FEAT-31 e (v1.40) `413` `IMPORT_TOO_LARGE` |

As rotas da FEAT-04 e da FEAT-31 que devolvem `Card` passam a trazer `artAssetId` e `imageUrl`; `GET .../export` e `POST /lab/content/import` usam o `CollectionExport` abaixo.

**Tamanho do import (v1.40, pedido do FE; v1.41, BE):** o corpo do `POST /lab/content/import` aceita até **50 MB** (cerca de 18 imagens de 2 MB em base64, mais as cartas). Acima disso, `413` no formato de §1.4 com `code: "IMPORT_TOO_LARGE"` e mensagem "O arquivo de importação passa de 50 MB.", sem gravar nada. As demais rotas JSON continuam com o limite atual do backend.

#### Tipos

```ts
/** FEAT-35. Uma imagem guardada pelo backend. */
interface Asset {
  /** SHA-256 do conteúdo em hexadecimal minúsculo + extensão ("….png", "….jpg", "….webp"). Mesmo arquivo → mesmo id. */
  id: string
  /** URL pública pronta (PUBLIC_ASSETS_URL + "/" + id). */
  url: string
  contentType: 'image/png' | 'image/jpeg' | 'image/webp'
  /** Tamanho em bytes. */
  bytes: number
  /** Dimensões em pixels, lidas do cabeçalho do arquivo. */
  width: number
  height: number
}

// Todas as variantes de Card (FEAT-04, FEAT-06, FEAT-18) ganham:
interface CardArt {
  /** FEAT-35. Id de um `Asset`, ou `null` sem arte. */
  artAssetId: string | null
  /** FEAT-35. URL pronta da arte, ou `null`. Só na resposta; o backend monta. */
  imageUrl: string | null
}

/** Substitui o da FEAT-31: `imageUrl` não é enviado; `artAssetId` é opcional (ausente = null). */
type CardInput = DistributiveOmit<Card, 'id' | 'collectionId' | 'artAssetId' | 'imageUrl'> & {
  slug: string
  artAssetId?: string | null
}

/** Substitui o da FEAT-34. */
interface AvatarOption {
  id: string
  /** Nome acessível em pt-BR. */
  name: string
  /** FEAT-35. `null` só em galeria legada sem `assetId`. */
  assetId: string | null
  /** FEAT-35. URL pronta, ou `null`. */
  imageUrl: string | null
}

/** FEAT-35. Corpo de POST e PUT /lab/content/avatars. */
interface AvatarInput {
  /** Letras minúsculas, números e hífens. No PUT, um `id` diferente do da rota renomeia (proibido se o avatar é usado por algum save). */
  id: string
  name: string
  /** Precisa existir em GET /lab/content/assets. */
  assetId: string
}

/** Substitui o da FEAT-31. O export sempre sai na versão 2; o import aceita 1 e 2. */
interface CollectionExport {
  formatVersion: 1 | 2
  collection: CollectionInput
  cards: EditorCard[]
  classes: EditorClass[]
  /** Versão 2: os assets citados pelas cartas do arquivo, em ordem de id, cada um uma vez. Ausente (versão 1) = []. */
  assets?: AssetFile[]
}

interface AssetFile {
  id: string
  contentType: 'image/png' | 'image/jpeg' | 'image/webp'
  /** Conteúdo do arquivo em base64 padrão (sem prefixo `data:`). */
  base64: string
}
```

Regras do formato (o frontend não calcula):
- O tipo do arquivo é conferido pelo conteúdo (*magic bytes*), não pela extensão nem pelo `Content-Type` da parte. SVG e qualquer outro tipo → `ASSET_INVALID`. Nada é convertido nem redimensionado.
- Ao salvar, publicar ou importar uma carta, `artAssetId` que não existe → `400` `CONTENT_INVALID` com path `artAssetId` (no import, `cards.N.card.artAssetId`), "Imagem não encontrada.".
- Excluir um asset: citado por algum save (avatar de membro, arte de carta em uso) → `409` `CONTENT_IN_USE` (vem antes, como na FEAT-31); citado por carta (qualquer situação) ou avatar da galeria → `409` `CONTENT_REFERENCED`.
- Import v2: cada `assets.N` precisa ter `id` igual ao SHA-256 do conteúdo + extensão do tipo, tipo aceito e até 2 MB; senão `CONTENT_INVALID` com path `assets.N`, "Imagem inválida ou corrompida.". Assets que já existem não são regravados. Toda carta do arquivo com `artAssetId` precisa ter o asset no arquivo ou já no servidor. Tudo ou nada: com erro, nada é gravado.
- `GET /catalog/avatars` e `GET /lab/content/avatars` devolvem a mesma lista (`CONTENT_DIR/avatars.json`).

Mensagens (`message` do §1.4): `ASSET_INVALID` "Envie uma imagem PNG, JPEG ou WebP."; `ASSET_TOO_LARGE` "A imagem passa de 2 MB."; `ASSET_NOT_FOUND` "Imagem não encontrada."; `AVATAR_NOT_FOUND` "Avatar não encontrado."; `IMPORT_TOO_LARGE` "O arquivo de importação passa de 50 MB."; `CONTENT_REFERENCED` nas rotas de assets "Esta imagem é usada por uma carta ou avatar e não pode ser apagada."; `CONTENT_IN_USE` como na FEAT-31. Textos novos de `fields[].message` no editor de avatares: `id` inválido "Use só letras minúsculas, números e hífens."; `name` vazio "Informe o nome."; `assetId` inexistente "Imagem não encontrada."; `id` repetido (`CONTENT_ID_TAKEN`) "Já existe um avatar com este identificador.".

#### Cenários de validação

Conteúdo `fixture` num `CONTENT_DIR` temporário (cópia de `test/fixtures/content`), laboratório ligado, `PUBLIC_ASSETS_URL=http://localhost:8080/assets`. Arquivos de teste em `test/fixtures/assets/`: `red-4x2.png` (PNG 4×2), `blue-1x1.webp` (WebP 1×1), `fake.png` (texto com extensão .png), `big.png` (PNG de 2 MB + 1 byte). Valores publicados com o `implementado (BE)` (v1.42), usados abaixo como `<red>` e `<blue>`:

| Arquivo | Tamanho | `id` (SHA-256 + extensão) |
|---|---|---|
| `red-4x2.png` (`<red>`) | 73 bytes | `b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png` |
| `blue-1x1.webp` (`<blue>`) | 34 bytes | `86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp` |
| `fake.png` | 22 bytes | recusado (`ASSET_INVALID`) |
| `big.png` | 2.097.153 bytes | recusado (`ASSET_TOO_LARGE`) |

URLs: API em `http://localhost:3333`; imagens em `http://localhost:8080/assets/<id>` (compose: serviço `assets`, nginx). Os arquivos estão em `test/fixtures/assets/` do backend. O `base64` de `red-4x2.png` no export é `iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAAEElEQVR4nGP4z8AARwzIHABvqgf5gNwAKAAAAABJRU5ErkJggg==`.

- Quando `POST /lab/content/assets` com `file` = `red-4x2.png`, então `201` com `{ "id": "<red>", "url": "http://localhost:8080/assets/<red>", "contentType": "image/png", "bytes": <tamanho do arquivo>, "width": 4, "height": 2 }`, `<red>` terminando em `.png`; repetir → `201` com o mesmo corpo; `GET /lab/content/assets` → `200` com 1 item.
- Quando `POST /lab/content/assets` com `fake.png`, ou sem o campo `file`, então `400` com `{ "error": { "code": "ASSET_INVALID", "message": "Envie uma imagem PNG, JPEG ou WebP." } }`; com `big.png` → `413` com `{ "error": { "code": "ASSET_TOO_LARGE", "message": "A imagem passa de 2 MB." } }`; `GET /lab/content/assets` não muda.
- Com o servidor de imagens no ar (compose), `curl -I http://localhost:8080/assets/<red>` → `200`, `Content-Type: image/png`, `Cache-Control: public, max-age=31536000, immutable`.
- Dado `<red>`, quando `PUT /lab/content/cards/fixture.blade-of-dusk` com o `CardInput` atual dela mais `"artAssetId": "<red>"`, então `200` com `card.artAssetId: "<red>"` e `card.imageUrl: "http://localhost:8080/assets/<red>"`; `GET /catalog/cards/fixture.blade-of-dusk` → os mesmos dois campos. Carta sem arte → `"artAssetId": null, "imageUrl": null`.
- Quando o mesmo `PUT` com `"artAssetId": "nope.png"`, então `400` `CONTENT_INVALID` com `details.fields = [{ "path": "artAssetId", "message": "Imagem não encontrada." }]`.
- Dado `fixture.blade-of-dusk` com `<red>` e nenhum save usando essa carta (com save, vale `CONTENT_IN_USE`, que vem antes; v1.43), quando `DELETE /lab/content/assets/<red>`, então `409` com `{ "error": { "code": "CONTENT_REFERENCED", "message": "Esta imagem é usada por uma carta ou avatar e não pode ser apagada." } }`; `DELETE /lab/content/assets/nope.png` → `404` com `{ "error": { "code": "ASSET_NOT_FOUND", "message": "Imagem não encontrada." } }`.
- Dado `<blue>` enviado e sem uso, quando `DELETE /lab/content/assets/<blue>`, então `204`; `GET /lab/content/assets` seguinte não o traz e a URL dele passa a dar `404` no servidor de imagens.
- Quando `GET /catalog/avatars` com o `avatars.json` de teste (legado, sem `assetId`), então `[{ "id": "test-avatar-a", "name": "Avatar A", "assetId": null, "imageUrl": null }, { "id": "test-avatar-b", "name": "Avatar B", "assetId": null, "imageUrl": null }]`.
- Quando `POST /lab/content/avatars` com `{ "id": "lia", "name": "Lia", "assetId": "<red>" }`, então `201` com `{ "id": "lia", "name": "Lia", "assetId": "<red>", "imageUrl": "http://localhost:8080/assets/<red>" }`; `GET /catalog/avatars` traz `lia` em terceiro; repetir → `409` `CONTENT_ID_TAKEN` com `fields = [{ "path": "id", "message": "Já existe um avatar com este identificador." }]`; com `{ "id": "lia-2", "name": " ", "assetId": "nope.png" }` → `400` `CONTENT_INVALID` com `fields = [{ "path": "name", "message": "Informe o nome." }, { "path": "assetId", "message": "Imagem não encontrada." }]`.
- Dado um grupo criado com `"avatarId": "lia"`, então `DELETE /lab/content/avatars/lia` → `409` `CONTENT_IN_USE`; `PUT /lab/content/avatars/lia` com `"id": "lia-nova"` → `409` `CONTENT_IN_USE`; com o mesmo `id` e `"name": "Lia Nova"` → `200`; `DELETE /lab/content/assets/<red>` → `409` `CONTENT_IN_USE`; `DELETE /lab/content/avatars/nope` → `404` com `{ "error": { "code": "AVATAR_NOT_FOUND", "message": "Avatar não encontrado." } }`.
- Dado `fixture.blade-of-dusk` com `<red>`, quando `GET /lab/content/collections/fixture/export`, então `200` com `formatVersion: 2` e `assets = [{ "id": "<red>", "contentType": "image/png", "base64": "<conteúdo de red-4x2.png em base64>" }]`.
- (v1.43) Ida e volta com uma coleção criada no editor (não a `fixture`: a `fixture.test-dimension` cita a `fixture.howling-wolves`, com desfechos só em texto, e a regra de publicação da FEAT-32 recusa reimportá-la; pendência do conteúdo de teste, fora da FEAT-35). Dada uma coleção nova com uma carta com `<red>`, quando `GET .../export`, então `formatVersion: 2` com `<red>` em `assets`; dado esse export, num `CONTENT_DIR` sem `<red>`, quando `POST /lab/content/import?replace=true`, então `201`, `<red>` aparece em `GET /lab/content/assets` e a carta volta com `imageUrl`; com `assets.0.base64` alterado → `400` `CONTENT_INVALID` com `fields` contendo `{ "path": "assets.0", "message": "Imagem inválida ou corrompida." }` e nada gravado (nem a coleção nem a imagem). Um export `formatVersion: 1` antigo continua sendo importado (`201`).
- (v1.40) Quando `POST /lab/content/import` com um corpo acima de 50 MB, então `413` com `{ "error": { "code": "IMPORT_TOO_LARGE", "message": "O arquivo de importação passa de 50 MB." } }`; `GET /lab/content/collections` e `GET /lab/content/assets` não mudam.
- Dado o laboratório desligado, quando `GET /lab/content/assets` ou `GET /lab/content/avatars`, então `404` `NOT_FOUND`.

### FEAT-36 — Mesa de coleções no editor — `validado`

Origem: SPEC-FRONTEND v1.58 (REQ-166, REQ-169, D-81). README 27, II.6. Decisão do autor em 2026-12-02: a tela de coleções do editor vira uma mesa com as cartas renderizadas, e o arranjo fica só no navegador (não trafega). Nada muda nas regras do jogo.

**Altera (contrato acordado):** FEAT-31, a rota `GET /lab/content/collections/:collectionId/cards`, que está `validado`. A resposta passa de `EditorCardSummary[]` para `EditorCard[]`, e a rota ganha filtros. O único consumidor é o editor do frontend, que muda junto (T-158). `EditorCardSummary` deixa de ser usado por essa rota.

**Acesso:** igual à FEAT-31 (só com o laboratório ligado; desligado, `404` `NOT_FOUND`).

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| GET | `/lab/content/collections/:collectionId/cards` | query opcionais da FEAT-31 (`type`, `status`, `q`) e mais: `rarity` (`Rarity`), `hasArt` (`true`/`false`), `zoneType` (`ZoneType`), `slot` (`EquipmentSlot`), `itemCategory` (`ItemCategory`), `enemyType` (`EnemyType`), `enemyCategory` (`EnemyCategory`), `classRestriction` (`PlayerClass`) | `200` `EditorCard[]` (ordem por `id`, como hoje) | `400` `CONTENT_INVALID`, `404` `COLLECTION_NOT_FOUND` |

**Como cada filtro casa:** os filtros se combinam com E. Uma carta que não tem o campo do filtro não entra no resultado (ex.: `rarity` exclui zonas e eventos).
- `rarity`: o `rarity` da carta é igual.
- `hasArt`: `true` → `artAssetId` não nulo; `false` → `artAssetId` nulo.
- `zoneType`: carta de zona com esse `zoneType`.
- `slot`: equipamento com esse `slot`.
- `itemCategory`: item com essa `itemCategory`.
- `enemyType`: evento de combate com pelo menos um inimigo cujo `enemyTypes` contém o valor.
- `enemyCategory`: evento de combate com pelo menos um inimigo com essa `enemyCategory`.
- `classRestriction`: carta cujo `classRestriction` contém a classe. A lista vazia, que quer dizer "sem restrição", **não** casa.

Os filtros de subtipo não exigem `type` (`?zoneType=forest` sozinho devolve só zonas). O frontend só os envia com o `type` correspondente (REQ-169). Valor fora da enumeração → `400` `CONTENT_INVALID` com `details.fields = [{ "path": "<nome do filtro>", "message": "Valor de filtro desconhecido." }]`, um item por filtro inválido, nesta ordem: `type`, `status`, `q`, `rarity`, `hasArt`, `zoneType`, `slot`, `itemCategory`, `enemyType`, `enemyCategory`, `classRestriction`. A mensagem do `type` (FEAT-31, "Tipo de carta desconhecido.") não muda. Filtro novo repetido (ex.: `?rarity=common&rarity=rare`) ou vazio (`?rarity=`) também recebe "Valor de filtro desconhecido."; "Informe a busca uma vez só." (FEAT-31) continua só para `q`. `enemyType` e `enemyCategory` olham só cartas `combatEvent`: os inimigos das etapas de missão (`zoneQuest`) e o chefe final da Carta de Dimensão não entram (v1.46, BE).

#### Tipos

```ts
/** FEAT-36. Query de GET /lab/content/collections/:collectionId/cards. */
interface EditorCardFilters {
  type?: CardType
  status?: ContentStatus
  q?: string
  rarity?: Rarity
  hasArt?: boolean
  zoneType?: ZoneType
  slot?: EquipmentSlot
  itemCategory?: ItemCategory
  enemyType?: EnemyType
  enemyCategory?: EnemyCategory
  classRestriction?: PlayerClass
}

// Resposta: EditorCard[] (FEAT-31: { status: ContentStatus; card: Card }, com artAssetId e imageUrl da FEAT-35).
```

#### Cenários de validação

Coleção criada no editor (não a `fixture`, v1.43): `mesa`, com quatro cartas (corpos no formato `CardInput` da FEAT-31, campos não citados com valores válidos quaisquer):
- `mesa.forca`: atributo, `rarity: "common"`, sem arte, rascunho;
- `mesa.espada`: equipamento, `rarity: "rare"`, `slot: "weapon"`, `classRestriction: ["warrior"]`, `artAssetId: "<red>"` (o de teste da FEAT-35), publicada;
- `mesa.manto`: equipamento, `rarity: "common"`, `slot: "cape"`, `classRestriction: []`, sem arte, rascunho;
- `mesa.lobos`: evento de combate com um inimigo `enemyTypes: ["beast"]`, `enemyCategory: "elite"`, sem arte, rascunho.

- Quando `GET /lab/content/collections/mesa/cards`, então `200` com 4 `EditorCard` na ordem `mesa.espada`, `mesa.forca`, `mesa.lobos`, `mesa.manto`, cada um com `status` e o `card` completo, igual ao de `GET /lab/content/cards/:cardId`. O de `mesa.espada` traz `artAssetId: "<red>"` e `imageUrl: "http://localhost:8080/assets/<red>"`.
- Com `?rarity=common` → `mesa.forca`, `mesa.manto`. Com `?rarity=common&type=equipment` → `mesa.manto`.
- Com `?hasArt=true` → `mesa.espada`. Com `?hasArt=false` → `mesa.forca`, `mesa.lobos`, `mesa.manto`.
- Com `?slot=weapon` → `mesa.espada`. Com `?zoneType=forest` → `[]`. Com `?itemCategory=tool` → `[]`.
- Com `?enemyType=beast` → `mesa.lobos`. Com `?enemyCategory=boss` → `[]`. Com `?enemyCategory=elite&status=draft` → `mesa.lobos`.
- Com `?classRestriction=warrior` → `mesa.espada`. Com `?classRestriction=mage` → `[]` (`mesa.manto`, sem restrição, não entra).
- Com `?status=published&q=espa` → `mesa.espada`.
- Com `?rarity=mythic&hasArt=talvez`, então `400` `CONTENT_INVALID` com `details.fields = [{ "path": "rarity", "message": "Valor de filtro desconhecido." }, { "path": "hasArt", "message": "Valor de filtro desconhecido." }]`.
- Quando `GET /lab/content/collections/nope/cards?rarity=common`, então `404` `COLLECTION_NOT_FOUND`.
- Dado o laboratório desligado, quando `GET /lab/content/collections/mesa/cards`, então `404` `NOT_FOUND`.

### FEAT-37 — Revisão do laboratório e do Editor — `validado`

Origem: SPEC-FRONTEND v1.69, REQ-177, REQ-180 e T-176. Acesso conforme FEAT-31 (`404 NOT_FOUND` com laboratório desligado).

#### Apelidos e descoberta de arte

A FEAT-35 oferece upload, ID, URL pronta e vínculo por `Card.artAssetId`. As listagens do editor incluem cartas publicadas e rascunhos por coleção, com nome ou título e vínculo. Proposta para toda a biblioteca:

- `Asset` ganha `nickname: string | null` nas respostas de listagem e upload. Imagens antigas começam com `null`. Reenviar os mesmos bytes devolve o asset existente, com seu apelido.
- `PATCH /lab/content/assets/:assetId` com `{ nickname: string | null }` → `200 Asset`. Aceita de 1 a 80 pontos de código Unicode após remover espaços nas pontas. `null` limpa o apelido. Campo ausente, vazio ou fora do limite → `400 CONTENT_INVALID` em `nickname`. Imagem inexistente → `404 ASSET_NOT_FOUND`. Apelidos podem repetir e persistem na biblioteca. O formato `AssetFile` permanece conforme FEAT-35.
- `GET /lab/content/assets?include=linkedCards` → `200`, em ordem de ID, acrescenta `linkedCards: { cardId: string; name: string }[]` em ordem de `cardId`. Inclui todas as cartas que referenciam a imagem, inclusive rascunhos. `name` vem de `Card.name` ou `Card.title`. Imagens sem vínculo trazem `[]`. A expansão é opcional. Parâmetro vazio, desconhecido ou repetido → `400 CONTENT_INVALID` em `include`.
- A busca pode filtrar no frontend por trecho de apelido, qualquer nome vinculado, ID ou URL, ignorando maiúsculas e acentos.
- Esclarecimento acordado: os apelidos pertencem à biblioteca. Importar um `AssetFile` com hash já cadastrado preserva o apelido existente. Uma imagem nova criada por importação começa com `nickname: null`. A listagem expandida reflete os vínculos atuais após criar, editar, excluir ou importar cartas.

#### Validação e importação em lote

O fluxo de uma coleção `POST /lab/content/import?replace=...` mantém `CollectionExport` v1/v2 e `ImportResult`. Para os lotes, propor `POST /lab/content/import/batch/validate` para prévia e `POST /lab/content/import/batch` para gravar. As duas rotas recebem o mesmo JSON e devolvem `200` com um resultado por posição, inclusive quando todas são recusadas.

```ts
type ContentImportBatch =
  | { formatVersion: 1; mode: 'cards'; collectionId: string; cards: CardInput[] }
  | { formatVersion: 1; mode: 'collections'; collections: CollectionExport[] }

type BatchItemResult = { index: number; id: string | null } & (
  | { status: 'accepted' | 'imported' }
  | {
      status: 'rejected'
      error: {
        code: 'CONTENT_INVALID' | 'CONTENT_ID_TAKEN' | 'CONTENT_WRITE_FAILED'
        message: string
        fields: { path: string; message: string }[]
      }
    }
)

type ContentImportBatchResult = { items: BatchItemResult[] }
```

- Limites propostos por pedido: 50 MiB de JSON (52.428.800 bytes, incluindo base64), 1 a 500 cartas no modo `cards` ou 1 a 20 coleções e até 500 cartas somadas no modo `collections`. Vale o limite por imagem da FEAT-35. Corpo acima do limite → `413 IMPORT_TOO_LARGE`. JSON, envelope, ID da coleção alvo ou contagem inválidos → `400 CONTENT_INVALID` com `details.fields`. Alvo bem formado e inexistente → `404 COLLECTION_NOT_FOUND`. Esses erros encerram o pedido inteiro sem escrita.
- No modo `cards`, cada `CardInput` entra como `draft`, com ID `<collectionId>.<slug>` e imagens existentes por `artAssetId`. No modo `collections`, cada coleção é uma unidade de aceitação, com o respectivo `CollectionExport` v1 ou v2, estados, classes e imagens conforme FEAT-35.
- Processar na ordem do arquivo. Cada item pode usar conteúdo existente ou aceito em posições anteriores. Uma coleção também resolve referências internas pelas regras do import vigente. Se a referência continuar ausente porque o outro item foi recusado ou vem depois, recusar o item dependente. ID existente ou já aceito no lote → `CONTENT_ID_TAKEN` por item, sem sobrescrita. A primeira ocorrência válida pode entrar. Deduplicar imagens pelo hash conforme a FEAT-35.
- Manter a ordem do arquivo na resposta. `index` começa em zero e `id` é o ID completo da carta ou o ID da coleção (`null` se indisponível). Valores inválidos dentro da lista são erros do item. Os caminhos em `fields` são absolutos, como `cards.2.slug`, `collections.0.collection.id` e `collections.1.cards.0.card.artAssetId`. Mensagens em pt-BR.
- A prévia devolve `accepted` ou `rejected`, simulando os aceites em memória sem escrever conteúdo, metadados ou imagens. A gravação recebe o lote integral após confirmação, revalida contra o estado vigente sob a fila de mutações de conteúdo e assets e devolve `imported` ou `rejected`. Alterações confirmadas de itens anteriores permanecem. Em falha de escrita recuperável, desfazer as alterações daquela unidade, inclusive imagens novas exclusivas dela, retornar `CONTENT_WRITE_FAILED` com `fields: []` e avaliar os itens seguintes no estado efetivo.

Esclarecimentos acordados:

- O limite de 500 cartas no modo `collections` soma as posições dos arrays `cards` de todos os itens, inclusive entradas inválidas e coleções que venham a ser recusadas. Uma coleção com `cards` ausente ou de outro tipo é recusada por posição e não contribui para a soma. Exceder o limite é erro do pedido inteiro. Os mesmos limites se aplicam à prévia e à gravação.
- Na ordem de arquivo, um item anterior só pode satisfazer uma referência quando atende aos requisitos dessa referência (inclusive estado de publicação quando já exigido pela regra vigente). Na prévia vale o estado simulado. Na gravação vale o estado efetivamente gravado. Uma colisão ou falha anterior não disponibiliza o conteúdo recusado, mas uma referência ainda pode resolver para conteúdo preexistente elegível.
- Um resultado por posição se refere à unidade do modo escolhido. No modo `collections`, erro numa carta, classe ou imagem recusa a coleção inteira; os caminhos absolutos apontam o conteúdo interno. O `id` é preenchido sempre que houver ID válido determinável, inclusive em recusas. Na gravação, reavaliar todas as posições pode aceitar um item antes recusado se o impedimento deixou de existir. A prévia é informativa, e o frontend avisa disso antes de confirmar e exibe o resultado efetivo.

Cenários da FEAT-37:

- Imagem legada vinculada a uma publicada e a um rascunho é encontrada pelo nome de qualquer uma. Apelido permanece após reiniciar e reenviar os mesmos bytes. Limpar com `null` preserva os vínculos.
- Lote de cartas com ID ocupado, carta válida e entrada inválida retorna `rejected`, `accepted`, `rejected` na prévia, sem escrita. Se outra operação ocupar o segundo ID antes da gravação, ambas as cartas são recusadas por `CONTENT_ID_TAKEN`.
- Lote com coleção existente e export v2 válido com imagem inédita recusa a primeira e aceita o segundo na prévia sem criar a imagem. Na gravação entra somente a segunda coleção com sua imagem. Se uma carta do export for inválida, recusar a coleção inteira e apontar o caminho da carta.
- Cenários adicionais: (1) importação de um hash conhecido preserva o apelido e atualiza os nomes vinculados; (2) lote de coleções com 501 posições de carta retorna `400 CONTENT_INVALID` em ambas as rotas, mesmo se parte dos itens for inválida; (3) uma referência só disponível numa posição futura é recusada, e um item anterior aceito na prévia que falhe ao gravar deixa de satisfazer a referência na gravação. Uma unidade independente posterior ainda é importada.

### 3.38 FEAT-38 — Cartas de atributo e edição de build — `validado`

Base: README §4.3, §4.4 e §24.3. A tabela resume os comportamentos. Os itens abaixo detalham os formatos e cenários acordados. Os formatos vigentes continuam nas seções já acordadas.

| Integração | Comportamento acordado |
|---|---|
| Catálogo e Editor | Fornecer uma distinção inequívoca entre básica padrão e básica exclusiva, inclusive em dados legados. A distinção continua disponível quando uma URL falha. Reutilizar `artAssetId` e `imageUrl` para a arte exclusiva e confirmar as validações de publicação para básicas exclusivas, sinérgicas e aprimoradas. |
| Build e início da partida | Expor básicas padrão para seleção ilimitada na montagem e edição da build, sem movimentação de estoque. Validar a posse por unidade de cartas colecionáveis e os tetos vigentes de sinérgicas e aprimoradas. O pré-pronto de novos saves usa apenas básicas padrão. Builds e saves existentes preservam composições e estoques. |
| Aquisição | Excluir básicas padrão da seleção de boosters. Incluir cartas de atributo exclusivas elegíveis conforme as regras do booster e contabilizar as cópias adquiridas nas fontes do jogo. |

**Acordo (v1.56).** O autor aprovou os formatos e cenários na v1.55, e o backend confirmou a seção nesta versão.

- **Catálogo, Editor e exportação.** Cartas `type: 'attribute'` usam `attributeArt: 'standard' | 'exclusive'` na entrada do Editor, nas respostas do catálogo e do Editor e na exportação. Só `basic` aceita `standard`, com `artAssetId: null` e `imageUrl: null` nas respostas. Exclusivas reutilizam `artAssetId` e `imageUrl`; URL ausente ou com falha mantém a classificação e exibe a arte genérica. Rascunhos exclusivos podem ficar sem vínculo. Publicá-los sem arte retorna `400 CONTENT_INVALID` em `details.fields`, no campo `artAssetId`, com “Vincule uma imagem para publicar esta carta de atributo exclusiva.” Um asset inexistente segue a validação vigente. Publicação válida e consulta retornam `200`.
- **Disponibilidade.** `player.buildAvailability` traz `adjustDeck` e `editBuild`, listas de `{ cardId, maxCopies }`. `maxCopies: null` representa uma básica padrão publicada com oferta ilimitada. Para colecionáveis, a disponibilidade conta a build atual uma vez, mais a pasta de TCG e a pasta extra da montaria para `adjustDeck`, ou mais `vault.slots` para `editBuild`. Para sinérgicas e aprimoradas, aplica-se o menor valor entre a posse acessível e `maxCopiesPerCard`. Os pedidos continuam usando `build: [{ cardId, copies }]`. Em lotes no cofre, cada operação considera o efeito das anteriores. Permanecem o mínimo da build e o recálculo de travas.
- **Cenário 7/8.** Preparar saves equivalentes com 7 unidades de `fixture.strength-exclusive` na pasta para `adjustDeck` e em `vault.slots` para `editBuild`. Com 30 Resistências padrão e 23 Forças padrão, pedir 7 exclusivas retorna `200`, `buildSize: 60`, move exatamente 7 unidades para a build e mantém a oferta da exclusiva em 7. Com 22 Forças padrão, pedir 8 exclusivas retorna `409 ACTION_NOT_ALLOWED`, `details: { reason: 'notOwned', cardId: 'fixture.strength-exclusive' }`, acrescido de `operationIndex: 0` no primeiro item do lote de cofre. Build, estoque, PA e `savedAt` permanecem iguais na recusa. Com 5 sinérgicas acessíveis e teto 4, a quinta retorna `copyLimitExceeded`.
- **Booster.** Filtrar básicas padrão antes do sorteio e contabilizar uma unidade por cópia efetivamente entregue, mesmo para IDs repetidos. Em `prepare` e `useVault`, testar uma coleção com básica padrão comum, básica exclusiva comum e sinérgica incomum com arte válida. Com sete sorteios comuns e o slot incomum garantido, esperar `200`, oito entradas em `lastBoosterOpening.cards`, sete exclusivas comuns e uma sinérgica, com os totais nos destinos. Sem elegíveis, retornar `409 ACTION_NOT_ALLOWED` com `reason: 'boosterEmpty'` e preservar o booster fechado.
- **Pré-pronto e decks guardados.** Para saves novos, o `starterDeck` aceita somente básicas padrão. Uma entrada incompatível ao publicar a classe retorna `400 CONTENT_INVALID` no campo `starterDeck.N.cardId`. O pré-pronto ocupa um slot de deck guardado como composição, sem gerar estoque. `saveDeck` aceita básicas padrão na lista sem consumir unidades. `unpackDeck` remove a composição guardada sem creditar básicas padrão. Cartas colecionáveis continuam movimentadas por unidade; troca ou edição da build com básicas padrão usa a oferta ilimitada sem movimentar unidades padrão do estoque.
- **Legado.** Para cartas sem `attributeArt`, básicas sem vínculo viram `standard`. Básicas com vínculo, sinérgicas e aprimoradas viram `exclusive`, com os mesmos IDs. Exclusivas legadas publicadas sem arte continuam consultáveis e utilizáveis, exibem a arte genérica e ficam fora de boosters até receberem um asset válido. Preservar builds, decks guardados, mão, descarte e registros de básicas padrão nas pastas e no cofre. A oferta ilimitada independe desses registros. Saves existentes não recebem o pré-pronto novamente.

### Complemento FEAT-11 / FEAT-37 — Restrições de pagamento — `validado`

Aditivo para o REQ-195 e a T-194 do frontend. Esta seção tem situação própria. As T-189 a T-193 do frontend podem seguir com o contrato vigente e MSW.

**Autoria.** Acrescentar à união `Activation`:

```ts
type PaymentCostKind = Cost['kind'] | 'attributes' | 'actionPoints'
type RestrictPayment = {
  kind: 'restrictPayment'
  costKinds: PaymentCostKind[]
  attributes: Attribute[]
}
```

As duas listas são obrigatórias e sem duplicatas. Pelo menos uma contém um valor. Qualquer correspondência basta para bloquear. Restrições de efeitos ativos acumulam-se por união. Editor, catálogo e exportação preservam a ativação. A validação e as prévias de importação usam os caminhos de campo vigentes. Nesta entrega, oferecer `whileInThisZone` em efeitos obrigatórios da própria zona sem gatilho ou custo e em fontes com ativação já executável que possam vincular a duração à zona da ativação. Combinações sem execução recebem erro no campo incompatível.

| Débito | Identificador |
|---|---|
| Requisito de evento ou missão pago por símbolos de atributo | `attributes` |
| Requisito de evento ou missão com `kind: 'discardFromHand'`, manual ou aleatório | `discardFromHand` |
| Ouro, Vigor, vida e Pico | `payGold`, `spendVigor`, `donateLife`, `reducePeak` |
| Pontos de ação | `actionPoints` |
| Consumo da própria carta, entrega de recursos e abandono de equipamento | `consumeSelf`, `offerResources`, `abandonEquipment` |
| Descarte por seleção, até um limite e integral | `discardFromHand`, `discardHandDownTo`, `discardWholeHand` |
| Manipulação de cartas como custo | `manipulateAttributeCards` |

A classificação vale para toda cobrança efetiva, inclusive Vigor embutido no combate, ouro de mentor e serviços e PA de missões e ações de zona. Todos os débitos de uma ação precisam ser permitidos. Mínimos sem débito, dano, descarte como consequência e transferências entre espaços próprios seguem as regras vigentes.

O identificador classifica o requisito. Os atributos das cartas entregues continuam sujeitos a `paymentRestrictions.attributes` em ambos os tipos de requisito.

**Cartas.** A API verifica todos os atributos das cartas usadas no pagamento, inclusive em custos sem filtro de atributo. Uma correspondência torna a cópia inteira inelegível. Seleções manuais e sorteios usam apenas candidatas permitidas. Um sorteio com candidatas insuficientes fica impagável. Um custo integral ou com ordem fixa fica impagável se incluir carta bloqueada. Partes de evento aceitas anteriormente seguem o ledger vigente.

**Duração.** `whileInThisZone` vincula o efeito à instância de zona da ativação e sobrevive à leitura do save. A saída concluída expira o efeito, inclusive em deslocamento forçado ou troca de dimensão. A cobrança da saída usa a zona de origem. Bloquear PA impede uma saída que cobre PA. Uma saída válida sem esse débito expira a restrição. Reentrar aplica a restrição novamente se a fonte voltar a ativá-la.

Na revisão de conteúdo, a autoria deve evitar um bloqueio de PA que só expire na saída se a zona carecer de uma saída garantida sem cobrança de PA. Uma travessia no mapa ou uma saída gratuita que dependa de sorte pode deixar o jogador preso indefinidamente. A garantia de saída é responsabilidade da autoria nesta proposta. O Editor e a importação validam a estrutura e as combinações executáveis já descritas.

**Elegibilidade.** Acrescentar `PlayerState.paymentRestrictions: { costKinds: PaymentCostKind[]; attributes: Attribute[] }`, com listas vazias quando livre. O backend aplica os bloqueios junto aos critérios vigentes. Eventos reutilizam `payable` e as listas elegíveis. Combate, habilidades e efeitos disparados reutilizam candidatos de `paymentCosts` e `canPay` quando previsto. Ações e opções inexequíveis saem das listas executáveis conforme cada contexto. Fugas indisponíveis usam `unavailableReason: 'paymentRestricted'` quando o bloqueio for o motivo.

`moveTargets` continua representando os destinos alcançáveis pelas travessias, com `moveRoutes` conforme a FEAT-18. Quando `actionPoints` bloqueia a cobrança na origem, omitir `move` de `availableActions`. Com zero PA, manter a recusa `noActionPoints`.

Em `activatableEffects[].handPayment`, manter `count` e `text` do pagamento inteiro e acrescentar `choices: { costIndex: number; count: number; text: string; eligibleCardIds: string[] }[]`. Cada escolha manual traz a instrução em pt-BR para aquele custo. `costIndex` é o índice a partir de zero em `effect.cost`, incluindo na contagem as entradas sem escolha manual. `eligibleCardIds` lista IDs de carta elegíveis para aquele custo. Em `payment.handCards`, cada ocorrência de um `cardId` exige uma cópia distinta e as escolhas seguem a ordem dos custos manuais. Eventos e combate mantêm `copyId` onde contratado. A API verifica a alocação conjunta e o saldo compartilhado. Um efeito sem alocação válida para todos os custos fica fora de `activatableEffects`, mesmo com candidatas suficientes em cada lista isolada.

Se o filtro torna um sorteio impagável, projetar a indisponibilidade pelos campos do contexto e reavaliar o POST antes de consumir RNG. Comparar com a mesma cobrança sem o bloqueio, respeitando a unidade de pagamento vigente. Em eventos e missões com descarte aleatório por partes, cada POST avalia a parte solicitada e preserva as partes aceitas.

**Recusa.** Preservar a precedência de forma, sessão e contexto. Reavaliar as restrições no POST, inclusive para opções omitidas da projeção pelo bloqueio. Se a intenção seria aceita sem a restrição, responder HTTP 409 `ACTION_NOT_ALLOWED`, com mensagem em pt-BR e `details: { reason: 'paymentRestricted', costKinds: PaymentCostKind[], attributes: Attribute[] }`. As listas identificam somente os bloqueios aplicáveis. Intenções que já falhariam recebem a recusa vigente. A recusa preserva o save, partes anteriores, recibos, `savedAt` e RNG.

| Dado | Quando | Então |
|---|---|---|
| Mão com Sanidade + Força e Força pura. Sanidade bloqueada. | Consultar o requisito de Força e enviar a cópia mista. | Apenas Força pura aparece na lista. A mista recebe 409 com `attributes: ['sanity']`. Força pura paga normalmente. |
| Ouro e Vigor bloqueados por um efeito. Sanidade e Destreza por outro. | Tentar pagar ouro do mentor, Vigor em combate e descartar uma carta com os dois atributos nos respectivos contextos. | A projeção reúne os quatro bloqueios. Cada operação recebe 409 com seus bloqueios aplicáveis. |
| Uma carta bloqueada entre candidatas suficientes para sorteio. | Pagar descarte aleatório e, num cenário independente, tentar pagar descarte integral da mão. | O sorteio usa apenas candidatas permitidas. O descarte integral recebe 409 sem consumir cartas nem RNG. |
| PA disponível, destino válido e `actionPoints` bloqueado na origem por `whileInThisZone`. | Consultar o estado e enviar `move` diretamente. Repetir com zero PA em cenário independente. | O destino segue em `moveTargets` e `move` sai de `availableActions`. Com PA, o POST retorna 409 `ACTION_NOT_ALLOWED` com `reason: 'paymentRestricted', costKinds: ['actionPoints'], attributes: []`, preservando zona, PA, efeito, save e RNG. Com zero PA, retorna `noActionPoints`. |
| Mesmo bloqueio de PA com um deslocamento válido que dispensa PA. | Concluir o deslocamento para outra zona. | A restrição vinculada à origem expira. Outros bloqueios ativos continuam valendo. |
| Efeito com descarte manual de uma carta com Força no índice 0, ouro pagável no 1 e descarte manual de uma carta com Destreza no 2. A mão tem duas cópias da carta mista `m` com Força e Destreza. | Consultar Preparar e enviar `payment.handCards: ['m', 'm']`. Repetir a consulta com apenas uma cópia de `m`. | Com duas cópias, as escolhas têm índices 0 e 2, `count: 1`, `eligibleCardIds: ['m']` e instruções em pt-BR para Força e Destreza, respectivamente. O POST usa duas cópias distintas. Com uma cópia, ambas as listas locais teriam candidata, mas o efeito fica fora de `activatableEffects`. |
| Descarte aleatório de duas cópias em um único pagamento. A mão tem duas candidatas, uma com Sanidade bloqueada. | Consultar a disponibilidade e enviar o mesmo POST que seria pagável sem o bloqueio. Em cenário independente, partir de uma única candidata mesmo sem o filtro. | No primeiro cenário, a projeção indica indisponibilidade e o POST retorna 409 `ACTION_NOT_ALLOWED` com `reason: 'paymentRestricted', costKinds: [], attributes: ['sanity']`, sem consumir RNG, cartas ou pagamentos anteriores. Se a quantidade já era insuficiente antes do filtro, vale a recusa vigente. |
| Evento ou missão com um requisito `discardFromHand` e outro por símbolos de Força. Há cópias elegíveis para ambos. Aplicar, em cenários independentes, apenas o bloqueio por tipo `discardFromHand` ou apenas `attributes`. | Consultar e tentar pagar ambos os requisitos em cada cenário. | Cada bloqueio torna indisponível apenas o requisito de seu tipo. O POST bloqueado recebe 409 `ACTION_NOT_ALLOWED` com `reason: 'paymentRestricted'`, o tipo correspondente em `costKinds` e `attributes: []`. O outro requisito continua pagável. |
| Bloqueio de Sanidade com `whileInThisZone` salvo durante a permanência. | Reabrir o save, sair da zona e consultar um requisito de Força. | A cópia mista continua inelegível após reabrir e volta a ser elegível após a saída se cumprir os demais critérios. |

### Aditivo FEAT-11 / FEAT-37 — `whileSourceActive` em efeitos de habilidade — `validado`

Decisão do autor de 2026-12-07 (devlog 245 do frontend, T-192). Em efeitos de habilidade, `whileSourceActive` deixa de ser aceita. Hoje a validação aceita essa duração, mas a execução não cria status nem aplica o modificador (devlog 184 do backend). A recusa vale para toda habilidade executável (equipamento, encantamento, montaria e inimigo), em qualquer forma:

- `abilities[].effects[].duration` com `kind: 'whileSourceActive'`;
- `abilities[].duration` de uma habilidade Contínua com `kind: 'whileSourceActive'`, porque essa duração substitui a dos efeitos.

Os efeitos passivos da própria carta (`effects[]` fora de `abilities`, sem gatilho e sem custo) continuam aceitando `whileSourceActive`. `whileAbilityActive` não muda: o Editor só a oferece no arranjo comprovado no devlog 184 do backend.

Na criação, edição, publicação e importação, o backend recusa a carta com `CONTENT_INVALID` e a mensagem «Variação de efeito desconhecida.», e indica o caminho da duração em `details.fields[].path`. Na prévia e na gravação da importação em lote, só a unidade afetada volta como `rejected`, com `CONTENT_INVALID` e o caminho em `error.fields[].path`, conforme o modo da FEAT-37. As unidades independentes seguem normalmente. O caminho segue o formato que a validação de habilidades já usa (T-162): `abilities.N.effects.N.duration` no efeito, `abilities.N.duration` na habilidade Contínua e `enemies.N.abilities.N.effects.N.duration` ou `enemies.N.abilities.N.duration` no inimigo. Na importação avulsa o caminho ganha o prefixo `cards.N.card.`; no lote, `cards.N.` (modo `cards`) ou `collections.N.cards.N.card.` (modo `collections`).

| Cenário | Resultado esperado |
| --- | --- |
| Arma com uma habilidade cujo efeito tem `whileSourceActive`, criada, editada, publicada e importada | `400 CONTENT_INVALID` com o caminho da duração do efeito |
| Habilidade Contínua com `duration.kind: 'whileSourceActive'` | `400 CONTENT_INVALID` com o caminho da duração da habilidade |
| Inimigo com uma habilidade cujo efeito tem `whileSourceActive` | `400 CONTENT_INVALID` com o caminho da duração na habilidade do inimigo |
| Lote com essa arma e uma carta válida independente | Na prévia e na gravação, só a arma volta `rejected`, com o caminho, e a outra carta é aceita |
| Passivo da carta (`effects[]`) com `whileSourceActive` | Aceito, sem mudança |

Inventário: `content/base/` e `test/fixtures/content/` não têm habilidade com essa duração, então não há migração de conteúdo. A implementação também confere as cartas e os rascunhos do banco.

### Aditivo FEAT-13 / FEAT-37 — Duração da habilidade Contínua — `validado`

Origem: devlog 274 do frontend (T-192, REQ-194). O editor precisa de um campo de duração para a Contínua, e o contrato só dizia «Contínua declara duração». Hoje a validação aceita quase qualquer `Duration`, mas o motor só mantém a habilidade ativa pelo tempo de `forOwnCombatTurns` e de `forCombatCycles`; com as demais, a habilidade termina em 1 ciclo e o status criado pelos efeitos pode durar outro tempo.

Regras (equipamento, encantamento, montaria e inimigo):

- `abilities[].duration` de uma Contínua aceita só `{ kind: 'forOwnCombatTurns'; turns }` e `{ kind: 'forCombatCycles'; cycles }`. Os efeitos da Contínua herdam essa duração (FEAT-13): o status termina quando a habilidade deixa de estar ativa.
- Qualquer outra variante, inclusive `immediate`, é recusada com `400 CONTENT_INVALID`, «Variação de efeito desconhecida.», em `abilities.N.duration` (inimigo: `enemies.N.abilities.N.duration`).
- `duration: null` na Contínua continua recusada, com «O campo é incompatível com a habilidade.».
- Habilidade que não é Contínua com `duration` diferente de `null` passa a ser recusada com «O campo é incompatível com a habilidade.» no mesmo caminho (antes era aceita e ignorada).
- Vale ao criar, editar, publicar e importar. Prefixos e lote como no aditivo de `whileSourceActive`: só a unidade afetada volta `rejected`.

| Cenário | Resultado esperado |
| --- | --- |
| Contínua de arma com `forOwnCombatTurns` 2 ou `forCombatCycles` 2 | Aceita. Em combate, o status dos efeitos dura 2 turnos próprios ou 2 ciclos e some junto com a habilidade ativa |
| Contínua de arma com `immediate` ou `untilEndOfRound` | `400 CONTENT_INVALID`, «Variação de efeito desconhecida.», `abilities.N.duration` |
| Contínua de inimigo com `immediate` | `400 CONTENT_INVALID` em `enemies.N.abilities.N.duration` |
| Contínua com `duration: null` | `400 CONTENT_INVALID`, «O campo é incompatível com a habilidade.» |
| Direcionada com `duration` não nula | `400 CONTENT_INVALID`, «O campo é incompatível com a habilidade.» |
| Lote com essa arma e uma carta válida | Prévia e gravação: só a arma `rejected` |

Para o editor: oferecer na Contínua só «Por N turnos seus» e «Por N ciclos de combate», com o número (inteiro ≥ 1); nas outras formas, gravar `duration: null`. Antes de implementar, o backend inventaria cartas, rascunhos e saves com outras durações e avisa se houver migração.

### FEAT-39 — Novo jogo em etapas e personalização do jogador — `validado`

Origem: revisão do autor de 2026-12-07 (spec FE REQ-209, REQ-212 a REQ-214, D-90; T-209 a T-212). README 4.3, 4.4, 8, 27 e 28.1. Decisões do autor em 2026-12-07: dados de apresentação das classes vêm do backend e são editados no Editor; afinidade em 4 níveis; a build do Novo jogo vai no `POST /parties`; avatares e fundos do mapa enviados pelo jogador ficam no backend e só o dono os usa, conferido a partir da FEAT-25 (até lá, há um único jogador local); a capa da coleção mais recente é o fundo padrão do mapa.

**Altera:** FEAT-04/06 (`ClassDefinition`, `ClassInput`, `CollectionSummary`), FEAT-31 (`CollectionInput`, `CollectionPatch`, `EditorCollectionSummary`, `EditorCollection`), FEAT-15 (`SpecializationDefinition`), FEAT-34/35 (`AvatarOption`, `CreatePartyRequest`, `PartyInvalidDetails`). Conteúdo e saves de antes desta versão são lidos com os campos novos em `null`, `{}` ou `[]`.

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| GET | `/catalog/classes` | — | `200` `ClassDefinition[]` (com os campos novos) | — |
| POST | `/catalog/classes/:playerClass/build-check` | `{ build: BuildEntry[] }` | `200` `BuildCheck` | `400` `BUILD_INVALID` (forma), `404` `CLASS_NOT_FOUND` |
| POST | `/parties` | `CreatePartyRequest` (com `build?`) | `201` `Party` | `400` `PARTY_INVALID` (motivos novos de `build`) |
| GET | `/catalog/avatars` | — | `200` `AvatarOption[]` (galeria e depois os enviados pelo jogador) | — |
| POST | `/player/avatars` | `multipart/form-data` com `file` | `201` `AvatarOption` (`origin: 'uploaded'`) | `400` `ASSET_INVALID`, `413` `ASSET_TOO_LARGE` |
| GET | `/player/map-backgrounds` | — | `200` `MapBackgroundOption[]` | — |
| POST | `/player/map-backgrounds` | `multipart/form-data` com `file` | `201` `MapBackgroundOption` | `400` `ASSET_INVALID`, `413` `ASSET_TOO_LARGE` |
| GET | `/player/preferences` | — | `200` `PlayerPreferences` | — |
| PUT | `/player/preferences` | `{ mapBackgroundId: string \| null }` | `200` `PlayerPreferences` | `400` `PREFERENCES_INVALID` (`unknownMapBackground`, `notString`) |

#### Tipos

```ts
type AttributeAffinity = 'essential' | 'high' | 'medium' | 'low'

interface ClassDefinition {
  // … campos atuais
  /** pt-BR. Como a classe joga (mecânica), 0–600 caracteres. `null` em conteúdo antigo. */
  description: string | null
  flavorText: string | null
  /** Os 9 atributos (README 4.1). Os de `essentialAttributes` são sempre `essential`, e só eles. Conteúdo antigo: essenciais `essential`, demais `low`. */
  attributeAffinity: Record<Attribute, AttributeAffinity>
  /** Arte da classe (FEAT-35). */
  artAssetId: string | null
  imageUrl: string | null
}

interface SpecializationDefinition {
  // … campos atuais (inclui additionalAttributes)
  description: string | null
  flavorText: string | null
}

/** v1.77 (BE): em `CollectionSummary` (catálogo), `EditorCollectionSummary` e `EditorCollection`. */
interface CollectionCover {
  /** Capa da coleção (imagem da FEAT-35). */
  coverAssetId: string | null
  coverImageUrl: string | null
}
// `CollectionInput` ganha `coverAssetId?: string | null` (ausente = null) e `CollectionPatch` ganha `coverAssetId?: string | null`.
// Asset inexistente → `400 CONTENT_INVALID` em `coverAssetId`, "Imagem não encontrada.". Imagem usada como capa ou arte de classe
// não pode ser apagada: `409 CONTENT_REFERENCED` (como a arte das cartas).

interface BuildEntry { cardId: string; copies: number }

/** Resposta pronta: o frontend não confere a trava nem o mínimo. */
interface BuildCheck {
  buildSize: number
  minDeckSize: number
  deckLockMet: boolean
  /** Mínimo de cópias por atributo exigido pela trava da classe, para exibir. */
  lockMinimums: Partial<Record<Attribute, number>>
  /** Vazio quando a build é aceita no POST /parties. Mensagens em pt-BR. */
  issues: { reason: 'deckTooSmall' | 'deckLockNotMet' | 'notStandardBasic' | 'unknownCard'; message: string; cardId?: string }[]
  /**
   * Básica padrão publicada de cada atributo, para os botões do Novo jogo (v1.77, BE). Atributo sem básica padrão publicada fica de fora.
   * Para cada atributo: a da coleção da classe; sem ela, a de menor `id`.
   */
  standardBasics: Partial<Record<Attribute, string>>
}

interface CreatePartyRequest {
  // … campos atuais
  /** FEAT-39. Opcional; ausente = `starterDeck` da classe. Só básicas padrão (FEAT-38). */
  build?: BuildEntry[]
}

interface AvatarOption {
  // … campos atuais (id, name, assetId, imageUrl)
  origin: 'gallery' | 'uploaded'
  /** Reservado para a FEAT-25; `null` até lá. */
  ownerId: string | null
}

interface MapBackgroundOption {
  id: string
  origin: 'collectionCover' | 'uploaded'
  /** pt-BR: nome da coleção ou "Imagem enviada". */
  name: string
  imageUrl: string
  ownerId: string | null
}

interface PlayerPreferences {
  /** `null` = padrão. */
  mapBackgroundId: string | null
  /** Pronta para exibir: a escolhida, ou a capa da coleção publicada mais recente com capa, ou `null` (o frontend usa o fundo próprio). */
  mapBackgroundUrl: string | null
}

// PartyInvalidDetails: `field` ganha 'build'; `reason` ganha 'deckTooSmall', 'deckLockNotMet', 'notStandardBasic', 'unknownCard'.
// Ordem de `fields`: name, characterName, playerClass, avatarId, build, members.

/** v1.77 (BE). `details` de BUILD_INVALID; os mesmos `field`/`reason` valem para a forma de `build` em PARTY_INVALID. */
interface BuildInvalidDetails {
  fields: {
    /** `null` só com `invalidBody`; indexado: "build", "build.2", "build.2.copies", "build.3.cardId". */
    field: string | null
    reason: 'invalidBody' | 'required' | 'notArray' | 'invalidItem' | 'notString' | 'notNonNegativeInteger' | 'duplicateCard' | 'unknownKey'
  }[]
}
/** v1.79 (BE). `details` de PREFERENCES_INVALID: o corpo tem um só campo, então não há lista. */
interface PreferencesInvalidDetails {
  field: "mapBackgroundId"
  reason: "unknownMapBackground" | "notString"
}
// Mensagens: `BUILD_INVALID` "Build inválida."; `PREFERENCES_INVALID` "Preferências inválidas.".
```

Regras do formato (o frontend não calcula):
- `build-check` e `POST /parties` usam a mesma validação; a ordem das `issues` é `unknownCard`, `notStandardBasic`, `deckTooSmall`, `deckLockNotMet`. Cópias inteiras ≥ 0; entradas com 0 são ignoradas.
- O Editor (FEAT-31) aceita os campos novos em `ClassInput`, nas especializações e em `CollectionInput` (`coverAssetId`), com as mensagens de validação vigentes; exportação e importação levam os campos.
- Upload: as mesmas regras de `ASSET_*` da FEAT-35 (PNG, JPEG ou WebP, até 2 MB). Um avatar enviado vale no `POST /parties` como os da galeria. Sem FEAT-25, todos os enviados são do jogador local.
- `GET /player/map-backgrounds` lista as capas das coleções publicadas (mais recente primeiro) e depois as imagens enviadas (ordem de envio).
- **Coleção mais recente (v1.77, BE):** a coleção cuja Carta de Dimensão publicada tem o maior `releaseOrder`. Coleção sem Carta de Dimensão publicada ou sem capa não entra nas capas nem no padrão do mapa.
- As rotas `/player/*` e `build-check` não dependem do laboratório.

#### Cenários de validação

- `GET /catalog/classes` com a fixture: `warrior` traz `attributeAffinity.strength: "essential"`, `attributeAffinity.endurance: "essential"`, os outros 8 em `high`, `medium` ou `low`, `description` e `flavorText` strings, e cada especialização com `description` e `flavorText`.
- `POST /catalog/classes/warrior/build-check` com `{ "build": [{ "cardId": "fixture.strength-basic", "copies": 30 }, { "cardId": "fixture.endurance-basic", "copies": 30 }] }` → `200` com `buildSize: 60`, `deckLockMet: true`, `issues: []`. Com 20 + 20 → `issues` com `deckTooSmall`. Com `fixture.strength-exclusive` → `notStandardBasic`.
- `POST /parties` com essa build de 60 → `201` e `attributeDeckCount` + mão = 60; com a de 40 → `400` `PARTY_INVALID` com `fields = [{ "field": "build", "reason": "deckTooSmall" }]` e nada criado. Sem `build`, igual a hoje.
- `POST /player/avatars` com um PNG válido → `201` `{ origin: "uploaded", ownerId: null, imageUrl: string }`; aparece no fim de `GET /catalog/avatars` e é aceito em `POST /parties`. Texto ou 3 MB → erros da FEAT-35.
- Sem preferência, `GET /player/preferences` → `{ mapBackgroundId: null, mapBackgroundUrl: <capa da coleção mais recente com capa> }`; sem capas, `mapBackgroundUrl: null`. `PUT` com o id de uma imagem enviada → `200` com a URL dela; com `"nope"` → `400` `PREFERENCES_INVALID`.
- (v1.77) `POST /catalog/classes/mage/build-check` sem a classe publicada → `404` `CLASS_NOT_FOUND`. Com `{ "build": 3 }` → `400` `BUILD_INVALID` com `details.fields = [{ "field": "build", "reason": "notArray" }]`; com `[{ "cardId": "fixture.strength-basic", "copies": -1 }]` → `[{ "field": "build.0.copies", "reason": "notNonNegativeInteger" }]`.
- (v1.77) Sem imagens enviadas, `GET /player/map-backgrounds` → só as capas (`origin: "collectionCover"`); com a fixture sem capa, `[]`.
- (v1.77) `standardBasics` de `warrior` na fixture traz `strength: "fixture.strength-basic"`, `endurance: "fixture.endurance-basic"` e `dexterity: "fixture.dexterity-basic"`; atributos sem básica padrão publicada ficam de fora.

### Aditivo FEAT-39 — Pontos fortes e fracos da classe — `validado`

Origem: spec FE REQ-285, D-157 (revisão do autor de 2026-12-21). A etapa Classe do Novo jogo mostra "Pontos fortes" e "Pontos fracos" escritos pelo autor no Editor. A introdução usa a `description` que já existe. Só textos de apresentação: nenhuma regra do jogo muda.

**Altera:** `ClassDefinition` (`GET /catalog/classes`), `ClassInput` e a leitura da classe no Editor (FEAT-31), exportação e importação de coleção. Aditivo: conteúdo de antes desta versão é lido com `[]`.

```ts
interface ClassDefinition {
  // … campos atuais (FEAT-39)
  /** pt-BR. Frases curtas, na ordem do autor. 0–6 itens, cada um com 1–160 caracteres. Conteúdo antigo: `[]`. */
  strengths: string[]
  /** Mesmo formato de `strengths`. */
  weaknesses: string[]
}
// `ClassInput` ganha `strengths?: string[]` e `weaknesses?: string[]` (ausente = `[]`).
// O frontend não envia itens em branco; o backend apara os espaços das pontas.
```

Validação no Editor (`400 CONTENT_INVALID`, `ContentInvalidDetails` da FEAT-31, `path` + `message` pt-BR):
- não é lista → `path` `strengths` (ou `weaknesses`), "Informe uma lista de textos.";
- mais de 6 itens → mesmo `path`, "Use no máximo 6 itens.";
- item que não é texto, vazio ou só espaços → `path` `strengths.2`, "Preencha o texto.";
- item acima de 160 caracteres → `path` `strengths.2`, "Use no máximo 160 caracteres.".

Esclarecimentos (v1.122, BE):
- o limite de 1–160 caracteres conta o texto já sem os espaços das pontas;
- com mais de 6 itens e um item inválido, vêm os dois problemas: primeiro o da lista (`strengths`), depois o do item (`strengths.N`);
- na importação, os caminhos levam o prefixo `classes.N.classDefinition.` (ex.: `classes.0.classDefinition.strengths.1`), como os demais campos da classe.

#### Cenários de validação

- `GET /catalog/classes` com a fixture: `warrior` traz `strengths: ["Aguenta a linha de frente.", "Dano alto corpo a corpo."]` e `weaknesses: ["Pouca defesa contra magia."]`; uma classe sem os campos gravados traz `[]` nos dois.
- `PUT` da classe no Editor com `strengths: ["  Resistente.  "]` e `weaknesses: []` → `200` com `strengths: ["Resistente."]`; um `GET /catalog/classes` seguinte (depois de publicar) traz o mesmo.
- `PUT` sem `strengths` nem `weaknesses` → `200` com os dois `[]`.
- `PUT` com `strengths: "forte"` → `400 CONTENT_INVALID` com `path: "strengths"`, "Informe uma lista de textos."; com `weaknesses: ["a", "   "]` → `path: "weaknesses.1"`, "Preencha o texto."; com 7 itens → `path: "strengths"`, "Use no máximo 6 itens."; com um item de 161 caracteres → `path: "strengths.0"`, "Use no máximo 160 caracteres.".
- Exportar uma coleção com uma classe que tem os campos e importá-la de novo → os dois campos chegam iguais; um arquivo exportado antes desta versão importa com `[]`.

### Aditivo FEAT-39 — Conteúdo padrão das classes — `validado`

Origem: spec FE REQ-289, D-160 (pedido do autor de 2026-12-21). No backend real, as 12 classes da coleção `base` têm `description: null` e `specializations: []`, e a etapa Classe do Novo jogo fica sem texto e sem especializações. **Sem mudança de formato:** só muda o conteúdo de fábrica da coleção `base`.

**Conteúdo:** [`CONTEUDO-CLASSES.md`](CONTEUDO-CLASSES.md) v1.0 (arquivo compartilhado novo) traz, para cada classe, a `description` e as 4 especializações do README 8.6 com `id`, `name`, `additionalAttributes`, `reinforcedAttributes` e `description`. `effects: []` e `flavorText: null` (os efeitos ficam para o design das cartas, README 8.8). `strengths`, `weaknesses` e o `flavorText` da classe não mudam.

Regras (do backend):
- Instalação nova: a coleção `base` já nasce com esse conteúdo publicado.
- Banco existente: preencher só o que está vazio (`description` `null`, `specializations` `[]`). Não sobrescrever textos ou especializações que o autor gravou no Editor. Saves e trilhas de missão que citam ids de especialização continuam válidos.
- A validação de sempre se aplica (FEAT-15/FEAT-31): ids distintos na classe, reforçados como subconjunto dos essenciais, até 2 adicionais, `description` dentro do limite do campo. Se algum texto passar do limite, o backend avisa (não corta).

#### Cenários de validação

- `GET /catalog/classes` numa instalação nova → as 12 classes de `base` com `description` string e 4 `specializations` cada; `warrior` traz `knight`, `barbarian`, `swordsman` e `gladiator`, e `barbarian` tem `additionalAttributes: ["spirit"]` e `reinforcedAttributes: ["strength", "endurance"]`.
- `rogue.specializations` com id `assassin` traz `additionalAttributes: ["intelligence", "luck"]`.
- Num banco em que o autor gravou `description` no Editor para `mage`, depois de subir a versão nova, a `description` de `mage` continua a do autor.

### Aditivo FEAT-39 — Grupo sem a trava cumprida — `validado`

SPEC-FRONTEND T-396. O README 8.2 já permite. A recusa atual contradiz a regra.

- `deckLockNotMet` sai de `BuildCheck.issues` e das recusas de `build` no `POST /parties`.
- `BuildCheck.deckLockMet` e `lockMinimums` continuam iguais.
- O grupo começa com a classe inativa: sem os efeitos, os modificadores base, a Técnica e as habilidades restritas a ela.

#### Cenários de validação

1. Guerreiro com 60 cartas e nenhuma Força nem Resistência: `build-check` → `issues: []`, `deckLockMet: false`.
2. `POST /parties` com essa build → `201`, `playerClasses[0].deckLockMet: false`, `boostableCards: []` em combate e Técnica com `available: false`.
3. Fechar e reabrir a sessão → igual.
4. Com 59 cartas → continua `deckTooSmall`.

### Aditivo FEAT-39 — Travas e textos diretos das classes — `validado`

README 8.2, 8.7 e 8.8; SPEC-FRONTEND T-413.

#### Formato

```ts
interface ClassDefinition {
  // … atuais …
  /** Trava da classe, com os valores da configuração em vigor. */
  lockMinimums: Partial<Record<Attribute, number>>
}
interface SpecializationDefinition {
  // … atuais …
  /** Trava completa: a da classe, o reforço e os adicionais, já somados. */
  lockMinimums: Partial<Record<Attribute, number>>
}
```

- **Onde sai (v1.184):** só em `GET /catalog/classes`, como `techniques`. `ClassInput`, a leitura da classe no Editor e a exportação não trazem o campo.
- **Configuração (v1.184):** é a atual do laboratório. Um grupo já criado mantém a trava da configuração com que começou, que pode ser outra.

#### Cenários de validação

1. Guerreiro → `{ strength: 10, endurance: 10 }`. Ladino → `{ dexterity: 18 }`.
2. Bárbaro → `{ strength: 14, endurance: 14, spirit: 6 }`.
3. Assassino → `{ dexterity: 22, intelligence: 6, luck: 6 }`.
4. Mudar no laboratório o mínimo de dois essenciais para 12 → Guerreiro com 12 e 12, e Bárbaro com 16 e 16.

#### Conteúdo

1. **Levantamento (v1.184):** nenhuma das 48 especializações funciona hoje. Todas têm `effects: []`, e o backend ainda não executa efeitos de especialização. Entre as classes, só o Artífice tem efeito próprio (Oficina do Artífice e +2 no D20 do refino). As demais têm os modificadores base, a trava, o Reforço e a Técnica. O Ferreiro Arcano (`arcane-smith`) já tem a regra do encantamento extra, mas o backend procura outro id; a `description` dele entra quando essa correção for entregue.
2. Especialização sem efeito em funcionamento fica com `description: null`. A tela mostra só o nome, a trava e os ícones. O texto do CONTEUDO-CLASSES fica guardado para quando o efeito existir.
3. **Banco existente:** trocar a `description` só quando ela for idêntica ao texto de fábrica anterior. Texto editado pelo autor fica como está.

**Cenário:** `mage` editada no Editor e `warrior` com o texto de fábrica → depois da atualização, só `warrior` muda.

**Textos:** [`CONTEUDO-CLASSES.md`](CONTEUDO-CLASSES.md) v1.2, aprovados pelo autor.

### FEAT-40 — Miniaturas de imagens — `validado`

Origem: spec FE REQ-217 (revisão do autor de 2026-12-07). Muitas artes por tela pesam no navegador; a ampliação precisa da original, as listas não.

**Altera:** FEAT-35 (`Asset`, `Card`, `AvatarOption`, `MapBackgroundOption`, capas).

- Em todo lugar onde há `imageUrl` (ou `coverImageUrl`), o backend manda também `thumbnailUrl` (ou `coverThumbnailUrl`): WebP com no máximo 384 px no lado maior, gerado no upload e servido pelo mesmo servidor de imagens com cache longo (o nome inclui o hash). `null` quando não há imagem.
- Imagens importadas (`AssetFile`, FEAT-35) também ganham a miniatura. O backend gera com a biblioteca `sharp` (autorizada pelo autor em 2026-12-07).
- Imagens existentes ganham a miniatura numa migração; enquanto ela não existir, `thumbnailUrl` repete `imageUrl`.
- Cenário: depois de `POST /lab/content/assets` com um PNG de 848×1264, a resposta traz `thumbnailUrl`; `GET` nela devolve `image/webp` com no máximo 384 px de altura e `Cache-Control` com `immutable`.

### Aditivo FEAT-06 / FEAT-31 — Lados das setas de conexão — `validado`

Origem: decisão do autor de 2026-12-09 (spec do frontend D-117 (1), T-228). Hoje o contrato só diz **quantas** setas a zona tem e, com 2, a **forma** (`arrowLayout`); o editor deixa o autor marcar os lados (Norte, Leste, Sul, Oeste) e a escolha se perde ao salvar. O autor quer que os lados escolhidos sejam gravados, e que a prévia e o editor os mostrem. O gerador do mapa continua girando a carta (README 3.5): os lados são só a orientação do desenho.

Mudanças:

- `ZoneCard.arrowSides: Direction[]` (tipo `Direction` da FEAT-06), obrigatório em toda zona, na resposta e no `CardInput` (que é o `Card`).
- Regras: sem repetição; na ordem `north`, `east`, `south`, `west`; `arrowSides.length === connectionArrows`; zona `urban` sempre com os quatro lados; mínimo 1.
- `arrowLayout` continua e é **derivado** dos lados: 2 lados opostos (`north`+`south` ou `east`+`west`) → `straight`; 2 lados vizinhos → `corner`; 1, 3 ou 4 lados → `null`. O frontend envia os dois; o backend recusa a combinação incoerente.
- Recusa (criar, editar, publicar, importar): `400 CONTENT_INVALID`, com o caminho em `details.fields[].path` (`arrowSides`, ou `cards.N.card.arrowSides` na importação, como nos outros aditivos) e a mensagem pronta em pt-BR do backend. Na prévia e na gravação em lote, só a unidade afetada volta `rejected`.
- **Migração do conteúdo existente** (sem `arrowSides` gravado), para a prévia não mudar: 1 seta → `['north']`; 2 `straight` → `['north', 'south']`; 2 `corner` → `['north', 'east']`; 3 → `['north', 'east', 'west']`; 4 → os quatro. É a orientação que o frontend usa hoje.
- Mensagens (v1.84, BE), todas em `arrowSides`: quantidade de lados diferente de `connectionArrows` → «Marque um lado para cada seta.»; lado desconhecido, repetido ou fora da ordem → «Use norte, leste, sul e oeste, sem repetir e nessa ordem.»; zona `urban` com menos de 4 lados → «Zona Urbana tem setas nos quatro lados.»; `arrowLayout` incoerente com os lados → «A forma das setas não combina com os lados marcados.».
- `CollectionExport` e a importação aceitam arquivos antigos sem `arrowSides` (preenchido pela migração acima) e exportam sempre com ele.

| Cenário | Resultado esperado |
| --- | --- |
| `GET /catalog/cards/fixture.stone-bend` | `200` com `connectionArrows: 2`, `arrowLayout: "corner"` e `arrowSides: ["north", "east"]` |
| `GET /catalog/cards/fixture.whispering-grove` | `arrowLayout: "straight"` e `arrowSides: ["north", "south"]` |
| `GET /catalog/cards/fixture.old-mine` | `connectionArrows: 1`, `arrowLayout: null` e `arrowSides: ["north"]` |
| `GET /catalog/cards/fixture.gray-harbor` | `arrowLayout: null` e `arrowSides: ["north", "east", "south", "west"]` |
| Criar zona com `connectionArrows: 2`, `arrowSides: ["east", "west"]`, `arrowLayout: "straight"` | `201`; a leitura devolve os mesmos lados |
| Criar zona com `connectionArrows: 2`, `arrowSides: ["east", "south"]`, `arrowLayout: "straight"` | `400 CONTENT_INVALID` em `arrowSides` (forma incoerente com os lados) |
| Criar zona com `connectionArrows: 3` e 2 lados | `400 CONTENT_INVALID` em `arrowSides` |
| Criar zona com lados repetidos ou fora de ordem | `400 CONTENT_INVALID` em `arrowSides` |
| Criar zona `urban` com menos de 4 lados | `400 CONTENT_INVALID` em `arrowSides` |
| Importar arquivo antigo (zona de 2 setas `corner`, sem `arrowSides`) | Aceita; a zona sai com `["north", "east"]` |

Para o editor: um botão por lado (já existe), gravando `arrowSides` na ordem fixa; a forma de 2 setas passa a ser só consequência dos lados. A prévia desenha as setas nos lados gravados.

### Aditivo FEAT-35 / FEAT-37 — Origem da arte — `validado`

Origem da proposta — SPEC-FRONTEND v2.21, REQ-241 / T-235, retomada do devlog FE 327.

- `POST /lab/content/assets` aceita duas partes de texto opcionais no multipart, `originAlias` e `originId`, além de `file`. Nos formulários de carta, classe e coleção, o frontend envia o par quando ambos os valores estiverem preenchidos. O alias é o nome ou título e o ID é o identificador da origem no formulário no momento do envio. A origem é um registro histórico e pode vir de um formulário ainda sem entidade salva.
- O backend aceita o par ausente ou as duas partes presentes uma vez cada, com valores não vazios após remover espaços nas pontas. Par incompleto, vazio ou repetido retorna `400 CONTENT_INVALID` com os caminhos das partes inválidas ou ausentes em `details.fields[].path`, sem gravar a imagem. A validação das partes vale também para pedidos com hash existente.
- `Asset` passa a devolver `originAlias: string | null` e `originId: string | null` no POST, nas duas listagens (com e sem `include=linkedCards`) e no PATCH de apelido. Imagens antigas e imagens criadas sem origem retornam ambos como `null`. `nickname` e `linkedCards` mantêm seus significados.
- A primeira criação bem-sucedida para o hash grava a imagem e a origem como uma unidade. Reenviar os mesmos bytes devolve `201` com o mesmo ID e a origem já gravada, inclusive se for nula. Selecionar ou vincular uma imagem existente, renomear a entidade de origem ou editar o apelido preserva o par histórico. `AssetFile` e `CollectionExport` mantêm o formato vigente. Importar um hash existente preserva a origem e importar um hash novo cria a imagem com origem nula.
- Em uploads válidos concorrentes do mesmo hash, vence a primeira criação concluída com sucesso. As duas respostas de sucesso devolvem `201`, o mesmo ID e o mesmo par persistido, inclusive quando o vencedor envia só `file`. A origem vem inteira de um único pedido. Um pedido que falha antes de concluir a criação deixa o hash disponível para outro pedido, sem publicar uma imagem com metadados parciais. Uploads de hashes distintos têm origens independentes.
- Nos seletores, o frontend exibe alias de origem, ID de origem e ID da imagem, nessa ordem, omitindo segmentos ausentes, e permite busca por qualquer um deles. Os critérios de busca existentes da FEAT-37 continuam disponíveis.

| Cenário para validação após o acordo | Resultado esperado |
| --- | --- |
| Enviar imagem inédita com o par de um formulário de carta, classe ou coleção antes de salvá-lo | `201` e as listagens devolvem o par enviado. O par persiste após reiniciar o backend. |
| Enviar somente `file` ou listar imagem anterior ao aditivo | Ambos os campos vêm como `null`. Reenviar os mesmos bytes com o par mantém os campos nulos. |
| Enviar par incompleto, vazio ou repetido com arquivo válido | `400 CONTENT_INVALID` com os caminhos pertinentes. Nenhum asset novo é gravado. |
| Vincular a imagem a outro conteúdo, editar seu apelido, reenviar com outro par e importar uma imagem de mesmo hash | A origem gravada no primeiro upload permanece em todas as leituras. O reenvio retorna o mesmo ID. |
| Enviar em paralelo bytes inéditos iguais com origens diferentes e repetir com um pedido sem origem | Dois `201`, um único asset na lista e um único par nas duas respostas e na leitura posterior. Em caso de falha antes da criação, o pedido bem-sucedido determina a origem. |

### FEAT-41 — Realinhar equipamento — `validado`

Regras: README 25.2 (refino sobre o modificador principal; principal negativo), 25.5 (a Oficina não realinha), 25.6 (Realinhar), 5.1 (anatomia: o principal) e Apêndice A (linha "Ferreiro"); Apêndice B AB1 e AB2 (B.27, 2026-12-17). Estende a FEAT-17 (`validado`) sem mudar o que ela já entrega.

**Fora desta FEAT:** efeitos e habilidades que mudam custo, teste ou permitem novo realinhamento (README 25, 25.6: continuam publicáveis e inertes, como na FEAT-17); variantes de carta com outra ordem de modificadores (são só conteúdo).

**Decisões que o frontend precisa saber:**
- **O principal passa a ser da cópia:** `EquipmentState.primaryModifierIndex` aponta para `EquipmentCard.modifiers` (padrão `0`, o primeiro da carta, como antes). `realigned` diz se a cópia já foi realinhada com sucesso (só uma vez por cópia).
- **Realinhar é uma operação nova do lote de Ir ao Ferreiro** (`realign`), nunca da Oficina. Vale a mecânica de lote da FEAT-17: validação inteira antes de rolar, supondo que as operações anteriores dão certo (ex.: `repair` e depois `realign` no mesmo lote), e `skipped` quando uma falha anterior torna a operação impossível.
- **Tudo chega pronto:** cada equipamento de `ServiceView.equipment` traz `realign` com materiais, ouro, limiar e os índices que podem ser escolhidos. O frontend não calcula custo, limiar nem quem é elegível. `effectiveModifiers` já usa o principal da cópia e a regra do principal negativo.
- **Estado da cópia:** o realinhamento acompanha a cópia em todos os movimentos. No cofre, cópia com `primaryModifierIndex` ≠ 0 ou `realigned: true` não é de estado padrão (ocupa slot próprio). A venda não muda.

**Mudanças em outras seções:**
- **FEAT-03 (`validado`):** `GameConfigValues` ganha `realignGold` e `realignThreshold`.
- **FEAT-17 (`validado`):** `EquipmentState` ganha `primaryModifierIndex` e `realigned`; `ServiceView.equipment[]` ganha `realign`; `BlacksmithOperation` e `BlacksmithOperationResult` ganham `realign`; motivos novos em `ActionNotAllowedDetails`. A fórmula do modificador principal passa a usar `primaryModifierIndex` e o valor absoluto (abaixo). Saves de antes desta versão leem `primaryModifierIndex: 0` e `realigned: false` em todo equipamento.
- **FEAT-04 (`validado`):** o comentário de `EquipmentCard.modifiers` passa a "O primeiro é o modificador principal padrão de cada cópia (FEAT-41)". Sem mudança de formato.

#### Endpoints

Nenhuma rota nova. `POST /parties/:partyId/actions` (FEAT-07) com `VisitBlacksmithAction` ou `ArtificerWorkshopAction` (FEAT-17) contendo a operação `realign`.

Ordem das conferências de `realign` (dentro da ordem da FEAT-17, depois do alvo `equipmentNotFound`): `realignNotAvailable` (na Oficina) → `equipmentBroken` → `notRealignable` (não refinável ou menos de 2 modificadores) → `refinementMaterialsMissing` → `alreadyRealigned` → `modifierIndexInvalid` (fora de `modifiers` ou igual ao principal atual) → `materialsMissing` → `notEnoughGold`. Forma, em `operations.N.modifierIndex`: ausente → 400 `required`; não inteiro ≥ 0 → 400 `notNonNegativeInteger`.

#### Tipos

```ts
interface GameConfigValues {
  // … chaves das FEATs 03 a 40 …
  // FEAT-41 (inteiras)
  realignGold: number
  realignThreshold: number
}

/** FEAT-17, alterado. Padrão: { refinement: 0, enchantments: [], repairMarks: 0, broken: false, primaryModifierIndex: 0, realigned: false }. */
interface EquipmentState {
  // … campos da FEAT-17 …
  /** FEAT-41. Índice em `EquipmentCard.modifiers` do modificador principal desta cópia. */
  primaryModifierIndex: number
  /** FEAT-41. `true` depois de um realinhamento bem-sucedido; a cópia não pode ser realinhada de novo. */
  realigned: boolean
}

interface ServiceView {
  equipment: {
    // … campos da FEAT-17 …
    /**
     * FEAT-41. `null` = não realinhável aqui: na Oficina, não refinável, menos de 2 modificadores,
     * sem materiais de refino definidos ou já realinhado. Quebrado **não** zera: o lote pode consertar antes
     * (o frontend lê `state.broken`; o backend confere a ordem).
     */
    realign: {
      materials: MaterialRequirement[] // 1 conjunto de `refinement.materials`
      gold: number
      threshold: number // 0 = sem rolagem
      /** Índices de `modifiers` que podem virar o principal: todos menos o atual, em ordem crescente. */
      modifierIndexes: number[]
    } | null
  }[]
}

type BlacksmithOperation =
  /* … as da FEAT-17 … */
  /** FEAT-41. Só em `visitBlacksmith`. */
  | { operation: 'realign'; target: EquipmentTarget; modifierIndex: number }

type BlacksmithOperationResult =
  /* … os da FEAT-17 … */
  | { operation: 'realign'; target: EquipmentTarget; cardId: string; modifierIndex: number; gold: number; roll: number | null; threshold: number; success: boolean; skipped: boolean }
// `roll`: o D20 (sem bônus do Artífice); `null` = sem rolagem. `skipped: true` → gold 0, success false, nada mudou.

interface ActionNotAllowedDetails {
  reason: /* … motivos existentes … */
    | 'realignNotAvailable' // FEAT-41: realign na Oficina
    | 'notRealignable'      // FEAT-41: não refinável ou menos de 2 modificadores
    | 'alreadyRealigned'    // FEAT-41: a cópia já foi realinhada
    | 'modifierIndexInvalid' // FEAT-41: índice fora de `modifiers` ou igual ao principal atual
  // reusados: equipmentBroken, refinementMaterialsMissing, materialsMissing, notEnoughGold
}
```

**Custos e testes:**
- Realinhar: 1 conjunto de `refinement.materials` + `realignGold`. Sucesso: D20 ≥ `realignThreshold` (sem bônus do Artífice; 0 = sem rolagem). Sucesso: `primaryModifierIndex` = `modifierIndex`, `realigned: true`, refino mantido. Falha: perde materiais e ouro; nada muda e pode tentar de novo.
- Modificador principal (substitui a linha da FEAT-17): o de `primaryModifierIndex`; + refino × `refineBonusPercent`% × |valor base|, com decimais, arredondado só no fim do pipeline de README 7.4. Valor base negativo: o bônus reduz a penalidade (ex.: −3 em +10 → −1,5).

**Laboratório:**

| Chave | Padrão | Limites |
|---|---:|---|
| `realignGold` | 50 | 0–1000000 |
| `realignThreshold` | 10 | 0–21 (0 = automático; 21 = impossível) |

#### Cenários de validação

Contra a `fixture` da FEAT-17. `B` = `fixture.blade-of-dusk` (arma, +3 Ataque, +1 Precisão, refinável com 1 `fixture.iron-ore`), `W` = `fixture.short-sword` (+2 Ataque, só 1 modificador), `O` = `fixture.iron-ore`. Seja `G` criado com `{ "name": "Os Teimosos", "characterName": "Lia", "playerClass": "warrior" }` com o laboratório em `{ "initialGold": 0, "realignThreshold": 0 }` (sem rolagem), posto em sessão, em Porto Cinzento com 3 PA; `M` o membro e `/grants` a doação (FEAT-10). Doações: `B`, `W`, 4 `O`, `gold: 300`; depois `prepare` equipa `B`.

| Cenário | Requisição e recorte esperado |
|---|---|
| Estado inicial | `equipmentStates.weapon` com `primaryModifierIndex: 0`, `realigned: false`. `blacksmith.blacksmith.equipment[0].realign = { "materials": [{ "cardId": O, "quantity": 1 }], "gold": 50, "threshold": 0, "modifierIndexes": [1] }`; a entrada de `W` (inventário) com `realign: null`. |
| Realinhar | `{ "type": "visitBlacksmith", "operations": [{ "operation": "refine", "target": { "location": "equipment", "slot": "weapon" } }, { "operation": "realign", "target": { "location": "equipment", "slot": "weapon" }, "modifierIndex": 1 }] }` → 200. `results[1] = { "operation": "realign", …, "cardId": B, "modifierIndex": 1, "gold": -50, "roll": null, "threshold": 0, "success": true, "skipped": false }`. Depois: `gold: 240`, 2 `O`, `equipmentStates.weapon` com `refinement: 1`, `primaryModifierIndex: 1`, `realigned: true`. |
| Recusas | Na vez seguinte: `[{ realign weapon, "modifierIndex": 0 }]` → 409 `{ "reason": "alreadyRealigned", "operationIndex": 0 }`; `realign` de `W` (`{ "location": "inventory", "inventorySlotIndex": <W> }`, `modifierIndex: 0`) → 409 `notRealignable`; `{ "type": "artificerWorkshop", … realign … }` → 409 `artificerInactive` (antes do motivo da operação, como na FEAT-17). GET mostra o mesmo `gold` e os mesmos PA. `blacksmith.blacksmith.equipment[0].realign: null`. |
| Índice inválido | Com um segundo `B` doado (inventário, estado padrão): `realign` dele com `modifierIndex: 0` → 409 `modifierIndexInvalid`; com `modifierIndex: 2` → 409 `modifierIndexInvalid`. |
| Falha | Grupo novo criado com o laboratório em `{ "initialGold": 0, "realignThreshold": 21 }` (o grupo usa a configuração de quando foi criado), com `B`, 2 `O` e `gold: 300` doados; `realign` de `B` (inventário) com `modifierIndex: 1` → 200, `success: false`, `roll` 1–20, −50 e 1 `O` a menos; o estado de `B` continua `primaryModifierIndex: 0`, `realigned: false`. |
| Formato | `[{ "operation": "realign", "target": { "location": "equipment", "slot": "weapon" } }]` → 400 `[{ "field": "operations.0.modifierIndex", "reason": "required" }]`; com `"modifierIndex": -1` → `notNonNegativeInteger`. |
| Laboratório | GET inclui `values.realignGold: 50`, `defaults.realignThreshold: 10`. PATCH `{ "realignThreshold": 22 }` → 400 `outOfRange`. |

Só nos e2e do backend: rolagens exatas com `fixedRng` e limiar padrão; `skipped` (realinhar depois de um refino que falhou e quebrou no mesmo lote); `repair` + `realign` no mesmo lote; principal negativo no `effectiveModifiers`; cópia realinhada no cofre (slot próprio) e na venda (preço igual); saves anteriores.

### FEAT-42 — Amplificar habilidades — `validado`

Regras: README 17.1 e 17.2 (regra 8, Amplificar), 13 (custos `discardFromHand`, `donateLife`, `payGold`), 6.5 (destino das cartas descartadas); Apêndice B AC1 e AC2 (B.28, 2026-12-17). Estende a FEAT-13 (`validado`), a FEAT-18 (habilidade da montaria) e o editor de conteúdo (FEAT-04, FEAT-37) sem mudar o que eles já entregam. Detalhes aprovados pelo autor em 2026-12-17 (ROADMAP §4, P-03 a P-06; README B.28, AC3 a AC6).

**Fora desta FEAT:** efeitos que olham a mão (AC2): já existem (`whileHandAttributeCount`, `whileHandDistinctAttributes`, `whileHandCount`, `whileAttributeInHand`, `untilHandCount`) e só entram como conteúdo. Conversão de cartas em Vigor (não existe, AC1). Amplificar em inimigos.

**Decisões que o frontend precisa saber:**
- **A habilidade declara o Amplificar** em `ExecutableAbility.amplify` (ou `null`). Ele traz o custo de **uma unidade**, o máximo de unidades e o ganho de cada unidade. O texto da face vem pronto em `amplify.text`.
- **O que dá para pagar vem pronto:** cada opção de habilidade (`CombatState.abilities`, `PlayerState.usableAbilities`) ganha `amplify` com o máximo, quantas unidades o jogador consegue pagar agora (`payableUnits`, já descontado o custo normal) e os custos de uma unidade com as cópias elegíveis. O frontend não calcula quantas unidades cabem.
- **O pedido diz quantas unidades:** `useAbility` (combate) e `prepare` `useAbility` ganham `amplify?: { units; payment? }`. Sem `amplify` ou com `units: 0`, nada muda em relação à FEAT-13. `amplify.payment.handCards` traz as cópias de **todas** as unidades juntas; nenhuma cópia pode se repetir entre `payment` (custo normal) e `amplify.payment`.
- **Ganho:** cada unidade soma `powerPerUnit` ao Poder e aplica `effectsPerUnit` uma vez (os efeitos de cada unidade seguem as regras normais de acúmulo do README 13; P-04). Reduções de custo (classe, efeitos) não atingem o custo do Amplificar (P-05). Canalizada: o Amplificar só é oferecido e pago no uso que completa as cargas (P-06); Contínua: na ativação.
- **Ajudantes de IA (P-03):** na primeira versão não amplificam; o backend envia sempre `units: 0` nas vezes deles.

**Mudanças em outras seções:**
- **FEAT-13 (`validado`):** `ExecutableAbility` ganha `amplify`; as opções de habilidade ganham `amplify`; `useAbility` ganha `amplify`; `CombatUpdate` `combatAbilityUsed` ganha `amplifiedUnits`; motivos novos em `ActionNotAllowedDetails`. Saves e catálogos antigos: `amplify` ausente = `null`.
- **FEAT-04 / FEAT-37 (`validado`):** o editor de conteúdo grava e devolve `amplify`; importação valida as restrições abaixo (`400 CONTENT_INVALID`).

#### Endpoints

Nenhuma rota nova. `POST /parties/:partyId/actions` com `useAbility` (FEAT-13) ou `prepare` `useAbility` com o campo `amplify`. Catálogo e editor com `ExecutableAbility.amplify`.

Ordem das conferências, depois das da FEAT-13 para o custo normal: `notAmplifiable` (`units` > 0 numa habilidade com `amplify: null`, ou Canalizada fora do uso final) → `amplifyUnitsExceeded` (`units` > `maxUnits`) → `notEnoughAmplifyCost` (`units` > `payableUnits`) → `paymentInvalid` (cópias que faltam, sobram, não atendem o custo ou repetem o custo normal). Nenhuma recusa cobra nada.

#### Tipos

```ts
/** README 17.2, regra 8. Só em habilidades de equipamento e de montaria. */
interface AbilityAmplify {
  /** Custo de UMA unidade: 1 a 3 itens, só `discardFromHand`, `donateLife` e `payGold` Em `donateLife` e `payGold`, `amount` é um número fixo ≥ 1 (fórmula de `Quantity` não é aceita). */
  unitCost: Cost[]
  /** Inteiro de 1 a 5. */
  maxUnits: number
  /** Inteiro ≥ 0, somado ao Poder por unidade. Exige `power` não nulo na habilidade quando > 0. */
  powerPerUnit: number
  /** Efeitos aplicados uma vez por unidade, com o mesmo vocabulário de `ExecutableAbility.effects`; cada um com `trigger: null` e `cost: []`. */
  effectsPerUnit: Effect[]
  /** pt-BR, pronto para a face. Ex.: "Amplificar (até 3×): descarte 1 carta de Força: +8 de Poder." */
  text: string
}
interface ExecutableAbility {
  // Campos da FEAT-13.
  /** `null` em Passiva e em toda habilidade de inimigo. Opcional na entrada (ausente = `null`, compatível com o conteúdo da FEAT-13); o backend sempre devolve o campo. */
  amplify?: AbilityAmplify | null
}

/** Projeção para quem vai usar a habilidade (CombatState.abilities e PlayerState.usableAbilities). */
interface AbilityAmplifyOption {
  maxUnits: number
  /** Quantas unidades cabem agora, depois do custo normal (0..maxUnits). */
  payableUnits: number
  /** Custos de UMA unidade, no formato da FEAT-13; `handCards.count` é por unidade. */
  unitPaymentCosts: CombatPaymentCost[]
  text: string
}
// CombatState.abilities e PlayerState.usableAbilities: (CombatOption & AbilitySource & { abilityId: string; amplify: AbilityAmplifyOption | null })[]

interface AbilityAmplifyRequest {
  /** Inteiro ≥ 0. */
  units: number
  /** Cópias de todas as unidades (`count` × `units`), quando o jogador escolhe. */
  payment?: EventPayment
}
// CombatAction `useAbility` e PrepareAction `useAbility` ganham `amplify?: AbilityAmplifyRequest`.
// CombatUpdate `combatAbilityUsed` ganha `amplifiedUnits: number` (0 sem Amplificar).
// ActionNotAllowedDetails.reason ganha 'notAmplifiable' | 'amplifyUnitsExceeded' | 'notEnoughAmplifyCost'.
```

**Validação do conteúdo (`400 CONTENT_INVALID`):** `amplify` não nulo em inimigo ou em Passiva; `unitCost` vazio, com mais de 3 itens ou com outro `kind`; `discardFromHand` com `random: true` é aceito; `maxUnits` fora de 1..5; `powerPerUnit` = 0 e `effectsPerUnit` vazio; `powerPerUnit` > 0 com `power: null`; `text` vazio; `donateLife`/`payGold` com `amount` que não é inteiro ≥ 1 (caminho `abilities.N.amplify.unitCost.M.amount`); efeito por unidade com `trigger` não nulo ou `cost` não vazio (caminho `abilities.N.amplify.effectsPerUnit.M.trigger` / `.cost`).

#### Cenários de validação

Conteúdo de teste novo na `fixture`: `A` = `fixture.rune-axe` (arma, +3 Ataque, habilidade `cleave`: Direcionada, 2 Vigor, Poder 5, recarga 0, em combate; `amplify`: `unitCost` = descartar 1 carta de Força, `maxUnits: 3`, `powerPerUnit: 4`, `effectsPerUnit: []`). `S` = `fixture.strength-basic`, `D` = `fixture.dexterity-basic`. Combate contra um inimigo de teste com vida suficiente para não morrer no primeiro golpe.

| Cenário | Requisição e recorte esperado |
|---|---|
| Catálogo | GET da carta `A` traz `abilities[0].amplify` igual ao acima, com `text` "Amplificar (até 3×): descarte 1 carta de Força: +4 de Poder.". |
| Opção | Em combate, mão com 2 `S` e 1 `D`, Vigor 10: `combat.abilities[0].amplify = { "maxUnits": 3, "payableUnits": 2, "unitPaymentCosts": [{ "costIndex": 0, "type": "handCards", "count": 1, "eligibleCopyIds": [<as 2 S>], ... }], ... }`. |
| Amplificado | `useAbility` com `"amplify": { "units": 2, "payment": { "handCards": [<2 S>] } }` → 200; Vigor 8; as 2 `S` na pilha de descarte de atributos; `combatAbilityUsed.amplifiedUnits: 2`; o dano usa Poder 13 (5 + 2×4). |
| Sem Amplificar | Mesmo estado, sem `amplify` → 200, `amplifiedUnits: 0`, mão intacta, dano com Poder 5. |
| Recusas | `units: 4` → 409 `amplifyUnitsExceeded`; `units: 3` → 409 `notEnoughAmplifyCost`; `units: 1` com a cópia de `D` → 409 `paymentInvalid`; `units: 1` com 2 cópias → 409 `paymentInvalid`; `units: 1` numa habilidade sem `amplify` → 409 `notAmplifiable`. Nada cobrado em nenhuma. |
| Formato | `"amplify": { "units": -1 }` → 400 `notNonNegativeInteger` em `amplify.units`. |
| Editor | Importar uma coleção com inimigo cuja habilidade tem `amplify` → 400 `CONTENT_INVALID`; com `maxUnits: 6` → 400. |

Só nos e2e do backend: `donateLife` e `payGold` por unidade; Área com Poder amplificado (metade por alvo); Canalizada e Contínua; habilidade da montaria; uso fora de combate; ajudante de IA com `units: 0`.

### FEAT-43 — Lista global de habilidades, slot de habilidade e especializações nas restrições — `validado`

Entrega T-210 e T-211 em `http://localhost:3333`, `GET /health` com `contractVersion: "1.114"`. Usar o preparador `test/prepare-feat-43.cjs content` para a fixture e `migration` para a cópia de conteúdo real. Relatório `content/ability-migration-report.json` com 198 habilidades, 17 arquivos alterados, 25 renomeações, nenhum legado e nenhum encantamento dividido.

Regras: README 17 (lista global), 17.3 (restrição de equipamento e especializações), 17.5, 25.3 (slot de habilidade), 5.1; Apêndice B AD1 a AD4 (B.29, 2026-12-19). Estende a FEAT-04, a FEAT-13, a FEAT-15 (especializações), a FEAT-17 (ferreiro), a FEAT-31/36/37 (editor) e a FEAT-42 sem mudar o que o jogador recebe nas telas da partida, a não ser os campos novos abaixo.

**Decisões que o frontend precisa saber:**
- **Lista global:** as habilidades deixam de ser escritas dentro das cartas. Elas vivem em `/lab/content/abilities`, fora das coleções, com id **único no jogo**, rascunho e publicação (como as cartas da FEAT-31). Equipamentos, blocos de inimigo e encantamentos do ferreiro guardam **só o id** (`abilityIds`, `abilityId`). Editar uma habilidade muda todas as cartas que a usam.
- **Leitura da partida e do catálogo não muda de forma:** `EquipmentCard.abilities`, os inimigos e `BlacksmithEnchantment` continuam trazendo a habilidade **resolvida** (`ExecutableAbility`), montada pelo backend a partir da lista. Só a **entrada** do editor troca o objeto pelo id.
- **Quem pode ter (`holder`):** `player`, `enemy` ou `both`. `enemy` é a pool exclusiva (README 17.5): nunca entra em equipamento nem em encantamento.
- **Restrição de equipamento (`equipmentRestriction`):** critérios `slots`, `tags`, `classes`, `specializations` e `rarities`. "E" entre critérios preenchidos, "ou" dentro de cada um; lista vazia não restringe. O critério de classe casa quando `classRestriction` ou `specializationRestriction` do equipamento contém ao menos um item listado. Vale ao salvar a carta (habilidade impressa) e no ferreiro (encantamento). Sem efeito em inimigos.
- **Especializações nas restrições:** `EquipmentCard` e `ExecutableAbility` ganham `specializationRestriction`. A restrição permite quem tem **alguma classe** de `classRestriction` **ou alguma especialização** de `specializationRestriction`; as duas vazias = sem restrição. Equipar: basta ter. Usar habilidade: precisa estar ativa (trava cumprida). O backend decide; o frontend só mostra.
- **Slot de habilidade:** `EnchantmentKind` ganha `'ability'`. Slot `effect` só aceita encantamento `effect`; slot `ability` só `ability`. Ouro e limiar do `ability` = os do `effect` (chaves do laboratório existentes). `enchantOptions` já vem filtrado pelo tipo e pela restrição de equipamento.
- **Compatibilidade no editor:** o dropdown pede a lista já filtrada pelo backend (`fit*`); o frontend não decide compatibilidade.

#### Endpoints

| Método | Caminho | Entrada | Sucesso | Erros |
|---|---|---|---|---|
| GET | `/lab/content/abilities` | query opcionais: `q` (nome ou id, sem diferenciar maiúsculas e acentos), `status` (`ContentStatus`), `form` (`AbilityForm`), `element` (`Element` ou `none`), `timing`, `holder` (`AbilityHolder`), `classId` (`PlayerClass`), `specialization` (`{classId}:{specializationId}`), `slot` (`EquipmentSlot`), `tag`, `rarity` (`Rarity`), `inUse` (`true`/`false`), `page` (≥ 1, padrão 1), `pageSize` (`25`, `50` ou `100`, padrão 25); compatibilidade: `fitHolder` (`player`/`enemy`), `fitSlot`, `fitTag` (repetível), `fitRarity`, `fitClass` (repetível), `fitSpecialization` (repetível) | `200` `AbilityPage` (ordem por `name`, depois `id`) | `400` `CONTENT_INVALID` |
| POST | `/lab/content/abilities` | `AbilityInput` | `201` `EditorAbility` (`draft`) | `400` `CONTENT_INVALID`, `409` `CONTENT_ID_TAKEN` |
| GET | `/lab/content/abilities/:abilityId` | — | `200` `EditorAbility` | `404` `ABILITY_NOT_FOUND` |
| PUT | `/lab/content/abilities/:abilityId` | `AbilityInput` (substitui inteira) | `200` `EditorAbility` | `400` `CONTENT_INVALID`, `404` `ABILITY_NOT_FOUND`, `409` `CONTENT_ID_TAKEN`, `409` `CONTENT_LOCKED` |
| POST | `/lab/content/abilities/:abilityId/publish` | — | `200` `EditorAbility` (`published`) | `400` `CONTENT_INVALID`, `404` `ABILITY_NOT_FOUND` |
| POST | `/lab/content/abilities/:abilityId/duplicate` | — | `201` `EditorAbility` (`draft`, id novo) | `404` `ABILITY_NOT_FOUND` |
| DELETE | `/lab/content/abilities/:abilityId` | — | `204` | `404` `ABILITY_NOT_FOUND`, `409` `CONTENT_IN_USE` (`details.usedBy`) |

Com qualquer `fit*` na query, só voltam habilidades que podem ser colocadas no equipamento descrito (`fitHolder: player`: `holder` ≠ `enemy` e restrição de equipamento cumprida) ou no inimigo (`fitHolder: enemy`: `holder` ≠ `player`). Os `fit*` combinam com os demais filtros.

`PUT` que tornaria inválida uma carta que já usa a habilidade (`holder`, `equipmentRestriction` ou Amplificar incompatível com inimigo) → `400 CONTENT_INVALID` com o campo e `details.usedBy` listando as cartas afetadas. Carta publicada só referencia habilidade publicada; rascunho pode referenciar rascunho (mesma regra de referências da FEAT-31). Publicar uma carta cujo `abilityIds` aponta para rascunho → `400 CONTENT_INVALID` em `abilityIds.N`.

**Uso da habilidade (v1.110, BE):** o `400` do `PUT` traz em `fields` o campo **da habilidade** (`holder`, `equipmentRestriction`, `amplify`) e `usedBy` só com as cartas afetadas. Renomear um rascunho que cartas usam → `400 CONTENT_INVALID` em `id`, com `usedBy`. No `409 CONTENT_IN_USE` de habilidade, a mensagem é "Esta habilidade é usada por cartas ou encantamentos e não pode ser apagada.". No `usedBy`, o encantamento do ferreiro leva `cardId` = zona e `name` = nome do encantamento; a lista sai ordenada por `cardId` e depois `enchantmentId`, e `usedByCount` conta as citações.

**Encantamento `ability` aplicado (v1.108, BE):** a cópia em `AppliedEnchantment.enchantment` guarda só o `abilityId`; a habilidade é lida da lista na hora, como nas cartas. Encantamentos `effect` aplicados antes da migração, com habilidades dentro, continuam funcionando como foram gravados.

**Exportar e importar:** `CollectionExport` ganha `abilities: LibraryAbility[]` com as habilidades referenciadas pela coleção (e pelos ferreiros dela). Na importação, habilidade com id existente e conteúdo igual é reaproveitada; com conteúdo diferente → `409 CONTENT_ID_TAKEN`, a menos que `replace=true`. Com `replace=true`, se a habilidade nova deixar inválida uma carta **fora** do arquivo importado → `400 CONTENT_INVALID` com `details.usedBy`, como no `PUT` (v1.108, BE).

#### Tipos

```ts
type AbilityHolder = 'player' | 'enemy' | 'both'

interface SpecializationRef {
  classId: PlayerClass
  specializationId: string
  /** Só na saída (pt-BR, da definição da classe). Ignorado na entrada. */
  name?: string
}

interface AbilityEquipmentRestriction {
  slots: EquipmentSlot[]
  tags: string[]
  classes: PlayerClass[]
  specializations: SpecializationRef[]
  rarities: Rarity[]
}

interface ExecutableAbility {
  // Campos da FEAT-13 e da FEAT-42. `id` passa a ser único no jogo.
  /** Vazio = sem restrição de especialização. Com `classRestriction`, permite quem tem alguma classe OU alguma especialização listada, ativa. */
  specializationRestriction: SpecializationRef[]
}

/** Habilidade da lista global. */
interface LibraryAbility extends ExecutableAbility {
  holder: AbilityHolder
  equipmentRestriction: AbilityEquipmentRestriction
}

type AbilityInput = LibraryAbility

interface EditorAbility {
  ability: LibraryAbility
  status: ContentStatus
  /** Cartas e encantamentos que usam a habilidade. */
  usedBy: { kind: 'card' | 'blacksmithEnchantment'; // 'card' inclui montaria, missão e Carta de Dimensão (chefe final)
   collectionId: string; cardId: string; name: string; enchantmentId?: string }[]
  updatedAt: string
}

interface EditorAbilitySummary {
  id: string; name: string; status: ContentStatus; holder: AbilityHolder
  form: AbilityForm; element: Element | null; timing: ExecutableAbility['timing']
  usedByCount: number
}

interface AbilityPage { items: EditorAbilitySummary[]; total: number; page: number; pageSize: 25 | 50 | 100 }

// EquipmentCard (catálogo e editor) ganha:
//   specializationRestriction: SpecializationRef[]   // vazio = só vale `classRestriction`
// CardInput de equipamento: `abilities` sai, entra `abilityIds: string[]` (ordem = ordem impressa, sem repetição).
// Bloco inimigo no CardInput: `abilities` sai, entra `abilityIds: string[]`; `preferredAbilityIds` continua.
// v1.108 (BE): o mesmo vale para `MountCard.abilities`, para os inimigos das etapas de missão (`stages.N.combat.enemies.N`) e para o chefe final (`completion.finalBoss.enemies.N`): entrada por `abilityIds`, saída resolvida. Montaria: `holder` ≠ `enemy`, sem conferir `equipmentRestriction`; inimigos de missão e chefe: `holder` ≠ `player`.
// A saída do editor (EditorCard) e do catálogo continua com `abilities: ExecutableAbility[]` resolvidas, na ordem de `abilityIds`, e passa a trazer `abilityIds`.

type EnchantmentKind = 'element' | 'effect' | 'ability'
type BlacksmithEnchantment =
  | { id: string; name: string; kind: 'element'; element: Element; bonusPercent: number; materials: MaterialRequirement[] }
  | { id: string; name: string; kind: 'effect'; effects: Effect[] /* ao menos 1 */; materials: MaterialRequirement[] }
  | { id: string; name: string; kind: 'ability'; abilityId: string; /** Só na saída, resolvida. */ ability?: ExecutableAbility; materials: MaterialRequirement[] }
```

**Validação do conteúdo (`400 CONTENT_INVALID`):** `abilityIds.N` inexistente, repetido, com `holder: enemy` (equipamento) ou `player` (inimigo), ou fora da `equipmentRestriction`; `abilityIds.N` de rascunho numa carta publicada; `blacksmith.enchantments.i.abilityId` com as mesmas regras de equipamento (`holder` ≠ `enemy`); encantamento `effect` com `effects` vazio; `specializationRestriction.N` com especialização inexistente na classe; `equipmentRestriction.specializations.N` idem; `equipmentRestriction.slots.N`/`rarities.N` fora dos valores; habilidade `holder: enemy` com `classRestriction`/`specializationRestriction` não vazios ou `amplify` não nulo. Mensagens pt-BR por campo, como na FEAT-31.

**Recusas na partida:** equipar sem a classe nem a especialização exigida usa o motivo de restrição de classe já existente; `enchant` em slot sem tipo compatível usa `enchantSlotUnavailable` (FEAT-17); habilidade fora da restrição de equipamento não aparece em `enchantOptions` e, se pedida, → `409 ACTION_NOT_ALLOWED` `enchantmentNotOffered`.

#### Migração dos dados existentes (backend)

Script único e idempotente no backend, rodado antes de publicar a FEAT, com relatório:
1. Vale para **todas** as coleções do diretório de conteúdo (v1.108, BE: a `base` não tem habilidades; o grosso está em `123-123-123`). Cada habilidade executável escrita em equipamentos, montarias, inimigos de eventos de combate, inimigos de etapas de missão (`stages.N.combat.enemies`), chefe final (`completion.finalBoss.enemies`) e encantamentos vira item da lista. Iguais (mesmo id e mesmo conteúdo) viram uma só. Mesmo id com conteúdo diferente: a segunda e seguintes ganham sufixo (`corte-flamejante-2`) e entram no relatório. `holder`: `player` se só aparece em equipamento/montaria/ferreiro, `enemy` se só em inimigo, `both` se nos dois. `equipmentRestriction` vazia; `specializationRestriction: []`. Status: `published` se alguma carta publicada a usa; senão `draft`.
2. (v1.108, BE) Habilidades legadas (só `name` e `text`) **não** são convertidas: o inventário de 2026-12-19 não achou nenhuma nos arquivos. Se aparecer alguma, fica onde está e entra no relatório para o autor reescrever.
3. Cartas passam a guardar `abilityIds` na ordem original; `preferredAbilityIds` acompanha os sufixos. Saves gravados antes da migração (`abilityStates`, combate em andamento) têm o id antigo trocado pelo novo **da mesma carta** na leitura, pela tabela de renomeações da migração.
4. Encantamentos `effect` do ferreiro: só habilidades → um encantamento `ability` por habilidade (o primeiro mantém o id; os demais com sufixo); efeitos e habilidades → o `effect` fica com os efeitos e cada habilidade vira um `ability` novo. Tudo no relatório.
5. Slots `effect` dos equipamentos continuam `effect` (o autor decide quais viram `ability`). Saves existentes mantêm os encantamentos já aplicados como estão; o tipo do slot só vale para novas aplicações.
6. `specializationRestriction: []` em todos os equipamentos e habilidades.

O relatório (pares id antigo → novo com a carta de cada um, legados encontrados e encantamentos divididos) é o "Traga de volta" do Aviso de backend.

#### Cenários de validação

Conteúdo de teste na `fixture` e, para migração, na `123-123-123` (consultar também `page=2` com `pageSize=100`). `H` = habilidade `fixture.flame-cut` (jogador, Direcionada), `E` = `fixture.shatter` (`holder: enemy`), `R` = `fixture.sword-only` (`equipmentRestriction.slots: ["weapon"]`, `tags: ["Espada"]`).

| Cenário | Requisição e recorte esperado |
|---|---|
| Lista paginada | `GET /lab/content/abilities?pageSize=25` → 200 com `total` ≥ 3, `page: 1`, `pageSize: 25`, itens em ordem de nome. `?pageSize=30` → 400 `CONTENT_INVALID` em `pageSize`. |
| Filtros | `?holder=enemy` → só `E`. `?inUse=false` → só habilidades com `usedByCount: 0`. `?q=flame` → `H`. |
| Compatível | `?fitHolder=player&fitSlot=weapon&fitTag=Espada` → contém `H` e `R`, não `E`. `?fitHolder=player&fitSlot=torso` → contém `H`, não `R` nem `E`. |
| Criar e publicar | POST `AbilityInput` novo → 201 `draft`. Carta publicada com esse id em `abilityIds` → 400 em `abilityIds.0`. Publicar a habilidade e repetir → 200; GET da carta no catálogo traz `abilities[0]` resolvida. |
| Edição viva | PUT em `H` com `power` novo → 200; GET de toda carta que usa `H` traz o `power` novo. PUT em `R` com `slots: ["torso"]` usado por uma espada → 400 com `details.usedBy`. |
| Remover | DELETE de `H` em uso → 409 `CONTENT_IN_USE` com `usedBy`; DELETE de uma sem uso → 204. |
| Pool de inimigo | Equipamento com `abilityIds: ["fixture.shatter"]` → 400 em `abilityIds.0`. |
| Especialização | Equipamento com `classRestriction: []` e `specializationRestriction: [{warrior, knight}]`: jogador Guerreiro sem especialização → recusa de restrição de classe ao equipar; com Cavaleiro (trava não cumprida) → equipa. Habilidade com `specializationRestriction: [{warrior, knight}]`: some de `usableAbilities` com a trava do Cavaleiro não cumprida e aparece com ela cumprida. |
| Slot de habilidade | Equipamento com `enchantment.slots: [{ kind: "ability", minRefinement: 0 }]` num ferreiro com um `effect` e um `ability` (`H`): `enchantOptions` só traz o `ability`. Encantar → 200 e a habilidade aparece no equipamento. Encantamento `ability` com `R` num equipamento sem a etiqueta Espada não aparece em `enchantOptions`. |
| Migração | Depois do script, `GET /lab/content/abilities?pageSize=100` lista as habilidades antes escritas em `123-123-123` (equipamentos, eventos de combate e chefe final); GET de um equipamento da `123-123-123` traz `abilityIds` e as mesmas `abilities` resolvidas de antes. Rodar o script de novo não muda nada. |

### Aditivo FEAT-43 — `whileAbilityActive` relativa à carta que usa a habilidade — `validado`

Decisão do autor de 2026-12-20 (SPEC-FRONTEND v2.86, REQ-279, D-153). Uma habilidade global não tem carta de origem, então o `cardId` obrigatório de `whileAbilityActive` não pode ser preenchido no editor. O tipo passa a ser:

```ts
| { kind: 'whileAbilityActive'; cardId: string | null }
```

- **`cardId: null`** quer dizer "a carta que usou a habilidade". No `useAbility` (e em toda execução de habilidade de jogador: equipamento, encantamento `ability` e montaria), o backend troca o `null` pelo id da carta que usou a habilidade. O status nasce com esse id resolvido, e o fim dele segue a regra de hoje (devlog 184 do backend): sai quando acaba a Contínua dessa carta; na primeira troca de turno, se não houver Contínua ativa; e no fim do combate.
- **Habilidade de inimigo** (`holder: 'enemy'`) com `cardId: null` é aceita. O backend usa o id da carta de origem do inimigo que usou a habilidade e mantém o controle individual da habilidade ativa.
- **`cardId` string** continua como hoje: só exige que a carta exista no catálogo (dados migrados e importados).
- **Leitura:** `GET /lab/content/abilities/:abilityId`, a exportação e as cartas com `abilities` resolvidas devolvem o `null` como foi gravado. No status já criado em `statuses`/`effectiveModifiers`, o `cardId` vem resolvido, nunca `null`.
- **Gravação:** POST/PUT de habilidade, publicação e importação (avulsa e em lote) aceitam `null`. Os outros valores inválidos continuam recusados como hoje.
- A recusa de `whileSourceActive` em habilidades (aditivo FEAT-11 / FEAT-37) não muda.

| Cenário | Resultado esperado |
| --- | --- |
| Habilidade global não Contínua, de jogador, com efeito `modifierFlat` +2 em `attack`, `buff` e `{ kind: 'whileAbilityActive', cardId: null }`, criada e publicada | POST 201, `/publish` 200, e o GET devolve `cardId: null` |
| Arma com a habilidade acima e uma Contínua de 2 turnos. Usar a Contínua, depois a habilidade, e trocar de turno até o fim da Contínua | Ataque base+2 com status `whileAbilityActive`, `cardId` = id da arma e `remaining: null`. Mantém-se no ciclo 2 e some quando a Contínua acaba |
| A mesma habilidade numa segunda arma, sem Contínua | O status nasce com o id da segunda arma e some na primeira troca de turno |
| A mesma habilidade com `cardId: 'nao-existe'` | 400 `CONTENT_INVALID` no caminho da duração |
| Importação de uma habilidade com `cardId: null` | Aceita; a exportação devolve `null` |

### Aditivo FEAT-05 — Saves paginados, filtrados e ordenados — `validado`

Pedido do autor de 2026-12-21 (SPEC-FRONTEND v2.89, REQ-281 a REQ-283, D-156). A tela inicial mostra os saves numa tabela paginada, com filtros e ordenação por coluna. O backend filtra, ordena e pagina; o frontend só envia a consulta e mostra a página na ordem recebida. Sem autenticação ainda (FEAT-25): a lista continua sendo a de todo o servidor.

**Mudança que quebra o formato:** `GET /parties` deixa de devolver `PartySummary[]` e passa a devolver **sempre** `PartyPage`, com ou sem query. Os dois lados trocam juntos. `PartySummary` não muda.

#### Endpoint

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| GET | `/parties` | query opcionais: `q`, `character`, `status`, `savedFrom`, `savedTo`, `sort`, `order`, `page`, `pageSize` | `200` `PartyPage` | `400` `PARTY_QUERY_INVALID` |

- **`q`**: o `name` do grupo **contém** o texto, sem diferenciar maiúsculas e acentos (`joao` acha "João"). O backend remove os espaços das pontas; vazio depois disso = sem filtro.
- **`character`**: algum dos `characterNames` contém o texto, com a mesma comparação de `q`.
- **`status`**: um `PartyStatus` (`idle`, `inSession`, `frozen`).
- **`savedFrom`** / **`savedTo`**: instantes ISO 8601 UTC (§1.3). Vale `savedFrom ≤ savedAt < savedTo` (`savedTo` **exclusivo**). O frontend já envia os limites do dia no fuso do jogador.
- **`sort`**: `savedAt` (padrão), `createdAt`, `name` ou `status`. **`order`**: `asc` ou `desc`; padrão `desc` para `savedAt` e `createdAt`, `asc` para `name` e `status`.
- Ordem de `status` em `asc`: `inSession`, `idle`, `frozen` (`desc` inverte). `name` compara sem diferenciar maiúsculas e acentos.
- **Desempate**, em qualquer ordem: `savedAt` mais recente, depois `id` crescente. Sem `sort`, a ordem é a de hoje (`savedAt` mais recente; empate `id` crescente).
- **`page`**: inteiro ≥ 1, padrão 1. **`pageSize`**: `10`, `25` ou `50`, padrão `10`. A FEAT-49 acrescenta tamanhos de `1` a `9` e cinco valores de `sort`.
- Página além do fim → `200` com `items: []` e o `total` real (o frontend pede a última página com itens).
- Parâmetro repetido (ex.: `?status=idle&status=frozen`): `400 PARTY_QUERY_INVALID` com `invalidValue` no campo; em `q` e `character`, que não têm motivo de erro, vale o primeiro valor (v1.118, BE).
- Parâmetro desconhecido é ignorado. Valor inválido (ex.: `status=x`, `page=0`, `pageSize=11`, data que não é ISO, `savedFrom` > `savedTo`, `sort` ou `order` fora da lista) → `400 PARTY_QUERY_INVALID`, mensagem "Filtro de jogos inválido.", `details.fields` com cada `{ field, reason }`.

#### Tipos

```ts
interface PartyPage {
  items: PartySummary[]
  /** Saves que passam nos filtros, em todas as páginas. */
  total: number
  page: number
  /** 10, 25 ou 50; com a FEAT-49, também de 1 a 9. */
  pageSize: number
}

/** `details` do erro PARTY_QUERY_INVALID. */
interface PartyQueryInvalidDetails {
  fields: {
    field: 'status' | 'savedFrom' | 'savedTo' | 'sort' | 'order' | 'page' | 'pageSize'
    reason: 'invalidValue' | 'invalidDate' | 'rangeInverted'
  }[]
}
```

`invalidValue`: fora da lista ou do intervalo. `invalidDate`: não é ISO 8601. `rangeInverted`: `savedFrom` > `savedTo` (vai em `savedTo`). Ordem de `fields`: a da tabela acima.

#### Cenários de validação

Partem de nenhum save. Criar, nesta ordem e com 1 s entre eles: A "Os Teimosos" (Lia), B "Ávidos" (João), C "os errantes" (Bia). Depois abrir a sessão de B.

| Cenário | Resultado esperado |
|---|---|
| `GET /parties` | `200` com `total: 3`, `page: 1`, `pageSize: 10` e os três itens em `savedAt` decrescente (compare com os `savedAt` devolvidos) |
| `?pageSize=10&page=2` | `200` com `items: []`, `total: 3`, `page: 2` |
| `?q=TEIM` | só A |
| `?q=avidos` | só B (sem acento) |
| `?character=joao` | só B |
| `?status=inSession` | só B, `total: 1` |
| `?sort=name` | B "Ávidos", C "os errantes", A "Os Teimosos" (sem maiúsculas e acentos) |
| `?sort=status` | B (`inSession`) primeiro; depois C e A (`idle`, desempate `savedAt` mais recente) |
| `?sort=createdAt&order=asc` | A, B, C |
| `?savedFrom=<createdAt de C>` | B e C |
| `?savedTo=<createdAt de C>` | só A (exclusivo) |
| `?pageSize=11` (era `7`, aceito com a FEAT-49) | `400` `PARTY_QUERY_INVALID` com `fields: [{ field: "pageSize", reason: "invalidValue" }]` |
| `?savedFrom=2026-12-02T00:00:00Z&savedTo=2026-12-01T00:00:00Z` | `400` `PARTY_QUERY_INVALID` com `fields: [{ field: "savedTo", reason: "rangeInverted" }]` |
| `?status=x&page=0` | `400` com `fields` `status` `invalidValue` e `page` `invalidValue`, nessa ordem |

### Aditivo FEAT-19 — Objetivos da coleção — `validado`

Origem: spec FE REQ-301, D-166 (T-321; decisões do autor em 2026-12-22). O popover "Objetivos" mostra as dimensões que o grupo já concluiu e os passos da dimensão atual, cada um "Concluído" ou "Atual", sem revelar o que vem depois. O backend decide a situação, o que falta e o que fica oculto (README 3.2); o frontend só mostra. Nenhuma regra do jogo muda.

**Altera:** `Party` ganha `objectives` (FEAT-19). Sem rota, ação nem código de erro novos.

```ts
interface Party {
  // … campos atuais
  /** Presente em toda resposta atual que devolve `Party`. Recibos históricos podem omiti-lo. */
  objectives: PartyObjectives
}

interface PartyObjectives {
  /** Dimensões que o grupo concluiu, da mais antiga para a mais recente. Começa `[]`. */
  completedDimensions: { dimensionCardId: string; name: string; completedAt: string }[]
  /** Dimensão em andamento; `null` no save congelado (e enquanto a sucessora não é preparada). */
  current: {
    dimensionCardId: string
    name: string
    /** Só os passos concluídos e o atual, em ordem. `[]` = dimensão sem conclusão cadastrada (`completion: null`). */
    steps: ObjectiveStep[]
  } | null
}

type ObjectiveStep =
  | {
      type: 'gatherItems'
      /** `completed` quando algum membro tem sozinho todo o requisito (README 3.2). */
      status: 'completed' | 'current'
      /** O requisito, na ordem da Carta de Dimensão. */
      items: { cardId: string; required: number }[]
      /** Todos os membros, na ordem de `members`; `items` na mesma ordem do requisito. */
      members: {
        memberId: string
        items: { cardId: string; quantity: number; missing: number }[]
      }[]
    }
  | {
      type: 'completeDimension'
      /** Só existe com `gatherItems` concluído; a conclusão leva a dimensão a `completedDimensions`. */
      status: 'current'
      zoneTitle: string
      finalBoss: { title: string; noEscape: boolean } | null
    }
```

Regras do formato:
- `quantity` é o que o membro tem agora em `completionItems`; `missing` = o que falta para aquele membro, nunca negativo. O frontend não faz a conta.
- A situação reflete o estado gravado. Os itens só mudam de dono por negociação (README 23); se ela desfizer o requisito, `gatherItems` volta a `current` e `completeDimension` some.
- `completeDimension` não depende de o membro estar na zona nem de ter PA: a ação continua vindo de `availableActions`.
- O histórico é gravado na conclusão (inclusive pelo chefe final), na mesma transação. Saves anteriores a este aditivo começam com o que o backend tiver gravado; no mínimo, a conclusão de `lastDimensionCompletion`. Nada é deduzido de `releaseOrder`. Conclusões anteriores à última só são recuperáveis quando constam de `lastDimensionCompletion` em respostas de recibos preservados do mesmo grupo. Combinar esses registros com o resumo do save, sem repetir a mesma conclusão (dimensão e data). O histórico legado pode ter lacunas.
- `name` é a cópia do nome no momento (da conclusão, nas concluídas).

#### Cenários de validação

Contra a `fixture` da FEAT-19 (`F` = `fixture.shard`, requisito 3; zona "Mina Velha"; sem chefe; `fixture-next` com a "Segunda Dimensão"). `G` = grupo solo em sessão; `M` = o membro.

| Cenário | Dado / Quando | Então |
|---|---|---|
| Início | `G` recém-criado; `GET /parties/G` | `objectives = { "completedDimensions": [], "current": { "dimensionCardId": "fixture.test-dimension", "name": "Dimensão de Teste", "steps": [{ "type": "gatherItems", "status": "current", "items": [{ "cardId": F, "required": 3 }], "members": [{ "memberId": M, "items": [{ "cardId": F, "quantity": 0, "missing": 3 }] }] }] } }` |
| Parcial | Doação de 1 `F` a `M` | 1 passo, `current`, `quantity: 1`, `missing: 2` |
| Requisito cumprido | Doação de mais 2 `F` | `steps[0].status: "completed"`, `missing: 0`; `steps[1] = { "type": "completeDimension", "status": "current", "zoneTitle": "Mina Velha", "finalBoss": null }` |
| Itens divididos | Dois membros, um com 2 `F` e o outro com 1 | Só `gatherItems`, `current`, com `missing` 1 e 2 |
| Com chefe | Dimensão editada com `finalBoss`; requisito cumprido | `steps[1].finalBoss = { "title": <título>, "noEscape": <valor> }`; antes do requisito cumprido, o chefe não aparece em `objectives` |
| Concluir com próxima | `fixture-next` publicada; `completeDimension` | `completedDimensions = [{ "dimensionCardId": "fixture.test-dimension", "name": "Dimensão de Teste", "completedAt": <igual ao de lastDimensionCompletion> }]`; `current` = a "Segunda Dimensão" |
| Concluir e congelar | `fixture-next` não publicada; `completeDimension` | `completedDimensions` com a concluída; `current: null`. Após publicar e abrir a sessão, `current` = a sucessora e o histórico igual |
| Sem conclusão | Dimensão com `completion: null` | `current.steps: []` |
| Grupo inexistente | `GET /parties/nope` | `404 PARTY_NOT_FOUND`, como hoje |

### FEAT-45 — Tolerância nas prioridades da IA de jogador — `validado`

README II.6, II.7, Apêndice A e B.30 (a). Extensão da FEAT-03. A chave obrigatória `aiPriorityTolerancePercent: number` em `GameConfigValues` representa um percentual inteiro. Em `LabConfigPatch` a chave é opcional. As rotas e os erros seguem a FEAT-03.

Com o laboratório ligado, as três rotas retornam `200 LabConfig` em caso de sucesso. Recorte da resposta nos padrões, com as demais chaves omitidas.

```json
{
  "values": { "aiPriorityTolerancePercent": 5 },
  "defaults": { "aiPriorityTolerancePercent": 5 },
  "limits": { "aiPriorityTolerancePercent": { "min": 0, "max": 50 } }
}
```

Cada campanha nova guarda o valor vigente na criação. A diferença absoluta entre notas de 0 a 1 até o percentual dividido por 100, inclusive, conta como empate. Campanhas sem a chave na configuração salva usam 0. Alterar ou restaurar a configuração do laboratório preserva as campanhas existentes.

#### Cenários de aceite

1. Em uma instalação limpa, `GET /lab/config` retorna o recorte acima.
2. Enviar `PATCH /lab/config` com `{"aiPriorityTolerancePercent":0}` e depois com `{"aiPriorityTolerancePercent":50}`. Cada resposta e o GET seguinte trazem o valor enviado em `values`. Padrões, limites e demais valores permanecem iguais.
3. Enviar separadamente 2,5 (JSON `2.5`), -1 e 51 para a mesma chave via PATCH. Cada resposta é `400 LAB_CONFIG_INVALID`. Em `error.details.fields`, o campo `field` é `aiPriorityTolerancePercent` e a razão `reason` é `notInteger` para 2,5 ou `outOfRange` para -1 e 51. O GET continua mostrando 50.
4. Após `POST /lab/config/reset`, a resposta e o GET seguinte voltam aos padrões, incluindo 5 para a tolerância.

### FEAT-46 — Critérios extras de alvo e de habilidade dos inimigos — `validado`

README 18.1, 19.6, II.6 e B.30 (b). Extensão da FEAT-03 (laboratório), da FEAT-13 (`EnemyCombatRules`) e do Editor (FEAT-31). Sem rota nem código de erro novo. O backend escolhe o alvo e a habilidade; o frontend só edita e exibe as listas.

```ts
type EnemyTargetPriority =
  | 'lowestDefense' | 'lowestHealth' | 'lastAttacker'
  | 'highestThreat' | 'knockoutChance' | 'healer'

// EnemyAbilityPriority ganha 'area' | 'finisher'.
// EnemyCombatRules ganha:
targetPriority?: EnemyTargetPriority[]
// GameConfigValues ganha (obrigatória na leitura, opcional em LabConfigPatch):
enemyTargetPriorities: Record<EnemyBehavior, EnemyTargetPriority[]>
// LabConfig.limits ganha:
enemyTargetPriorities: { minEntries: number }
```

Recorte de `GET /lab/config` nos padrões. `values` traz o mesmo que `defaults` numa instalação limpa.

```json
{
  "defaults": {
    "enemyTargetPriorities": {
      "aggressive": ["lowestDefense"],
      "defensive": ["lastAttacker", "lowestDefense"],
      "support": ["lowestDefense"],
      "hunter": ["lowestHealth"]
    }
  },
  "limits": { "enemyTargetPriorities": { "minEntries": 1 } }
}
```

**Laboratório.** O PATCH de `enemyTargetPriorities` envia os quatro perfis juntos, como em `enemyAbilityPriorities`. Os padrões de `enemyAbilityPriorities` não mudam. Cada campanha nova guarda as listas vigentes na criação. Campanhas sem a chave na configuração salva usam os padrões. Recusas `400 LAB_CONFIG_INVALID` em `details.fields`:

| Caso | `field` | `reason` |
|---|---|---|
| Valor que não é objeto | `enemyTargetPriorities` | `outOfRange` |
| Lista vazia, ausente, com critério repetido ou desconhecido | `enemyTargetPriorities.<perfil>` | `outOfRange` |
| Perfil desconhecido | `enemyTargetPriorities.<perfil>` | `unknownKey` |

**Carta.** `combatRules.targetPriority` é opcional. Presente, vale sobre a lista do perfil; ausente, continua ausente na leitura e na exportação. Vale em todo bloco inimigo que aceita `combatRules`. Recusas `400 CONTENT_INVALID` ao salvar, publicar e importar:

| Caso | `path` (exemplo) | `message` |
|---|---|---|
| Lista vazia | `enemies.0.combatRules.targetPriority` | "Não pode ficar vazio." |
| Critério repetido (aponta a repetição) | `enemies.0.combatRules.targetPriority.1` | "Valor repetido." |
| Critério desconhecido | `enemies.0.combatRules.targetPriority.0` | "Formato inválido." |

#### Cenários de aceite

1. Em uma instalação limpa, `GET /lab/config` retorna o recorte acima, com `values.enemyTargetPriorities` igual ao padrão.
2. `PATCH /lab/config` com `{"enemyTargetPriorities":{"aggressive":["knockoutChance","healer","lowestDefense"],"defensive":["lastAttacker","lowestDefense"],"support":["highestThreat"],"hunter":["lowestHealth"]}}` retorna `200`. A resposta e o GET seguinte trazem essas listas, na mesma ordem. As demais chaves não mudam.
3. Partindo do cenário 2, repetir o corpo trocando só `aggressive` por `[]`, depois por `["healer","healer"]` e depois por `["nope"]`. Cada resposta é `400 LAB_CONFIG_INVALID` com `{ "field": "enemyTargetPriorities.aggressive", "reason": "outOfRange" }`. O GET continua com as listas do cenário 2.
4. Repetir o corpo do cenário 2 com o perfil extra `"boss": ["healer"]`. A resposta é `400 LAB_CONFIG_INVALID` com `{ "field": "enemyTargetPriorities.boss", "reason": "unknownKey" }`.
5. `PATCH /lab/config` com `{"enemyAbilityPriorities":{"aggressive":["finisher","area","highestPower"],"defensive":["selfBuffOrContinuous","highestPower"],"support":["supportWoundedAlly","highestPower"],"hunter":["highestPower"]}}` retorna `200` com essas listas.
6. Após `POST /lab/config/reset`, a resposta e o GET seguinte voltam aos padrões das duas chaves.
7. No Editor, salvar uma carta `combatEvent` válida com `enemies.0.combatRules` igual a `{"targetPriority":["healer","lowestHealth"],"abilityPriority":["finisher","highestPower"]}`. A leitura e a exportação trazem os mesmos valores, na mesma ordem.
8. Salvar a mesma carta com `targetPriority` igual a `[]`, depois a `["healer","healer"]` e depois a `["nope"]`. Cada resposta é `400 CONTENT_INVALID` com o `path` e a mensagem da tabela. A carta salva não muda.

A escolha do alvo em combate (cada critério, listas combinadas e desempate) é coberta pelos testes do backend.

### FEAT-47 — Chefes com fases e ataque anunciado — `validado`

README 18.1, 19.6 e B.30 (c). Extensão da FEAT-13 (combate), da FEAT-43 (lista global de habilidades) e do Editor (FEAT-31). Sem rota nem código de erro novo. O backend decide fases, anúncios e cancelamentos; o frontend edita os campos da carta e exibe o estado.

```ts
interface EnemyPhase {
  /** Inteiro de 1 a 99. A fase começa com a vida abaixo deste percentual da vida máxima. */
  healthBelowPercent: number
  behavior?: EnemyBehavior
  abilityPriority?: EnemyAbilityPriority[]
  targetPriority?: EnemyTargetPriority[]
  /** Ids do `abilityIds` do próprio bloco. Ficam bloqueados até esta fase. */
  abilityIds?: string[]
  /** Somados aos valores impressos. Aceitam negativos. */
  modifiers?: Partial<Record<Modifier, number>>
}

// Enemy (catálogo, editor e CombatState.card) ganha:
phases?: EnemyPhase[]
// ExecutableAbility ganha (opcional na entrada, sempre presente na saída, padrão false):
telegraphed: boolean

// CombatState.enemies[] ganha (sempre presentes):
/** Quantas fases já começaram; 0 = nenhuma. A fase atual é `phases[phase - 1]`. */
phase: number
announcement: { abilityId: string; targetIds: string[] } | null

// CombatUpdate ganha:
  | { type: 'combatPhaseEntered'; actorId: string; phase: number }
  | { type: 'combatAbilityAnnounced'; actorId: string; abilityId: string; targetIds: string[] }
  | { type: 'combatAnnouncementCanceled'; actorId: string; abilityId: string;
      reason: 'silenced' | 'turnSkipped' | 'noTarget' | 'unavailable' }
```

**Carta.** `phases` vale em todo bloco inimigo: evento de combate, etapa de missão e chefe final. Ausente, continua ausente na leitura e na exportação. O bloco continua listando todas as habilidades em `abilityIds`, inclusive as bloqueadas. Uma fase só com `healthBelowPercent` é aceita.

**Estado.** `effectiveModifiers` já inclui os modificadores das fases. `targetIds` traz os jogadores de pé no anúncio, em Área; o próprio inimigo ou o aliado, em habilidade de suporte. Saves anteriores leem `phase: 0` e `announcement: null`.

**Transições.**
- `combatPhaseEntered` vem depois da transição que baixou a vida, uma por fase, em ordem.
- No turno do anúncio: `combatAbilityAnnounced` e depois o ataque básico. Não há `combatAbilityUsed`.
- Na execução: `combatAbilityUsed`, o dano da habilidade e depois o ataque básico. `announcement` volta a `null`.
- `combatAnnouncementCanceled` sai na hora em `silenced` e `turnSkipped`, e no turno da execução em `noTarget` e `unavailable` (recarga, usos ou custo). A derrota do inimigo limpa `announcement` sem transição própria.
- As três também chegam em `domainEvents` como `combatUpdated` (FEAT-21).

**Recusas `400 CONTENT_INVALID`** ao salvar, publicar e importar. Os caminhos de `phases` seguem o do bloco (ex.: `completion.finalBoss.enemies.0.phases`):

| Caso | `path` (exemplo) | `message` |
|---|---|---|
| `phases` vazia | `enemies.0.phases` | "Não pode ficar vazio." |
| Limite fora de 1 a 99 ou não inteiro | `enemies.0.phases.0.healthBelowPercent` | "Valor fora da faixa permitida." |
| Limite maior ou igual ao da fase anterior | `enemies.0.phases.1.healthBelowPercent` | "O limite precisa ser menor que o da fase anterior." |
| Habilidade que não está no bloco | `enemies.0.phases.0.abilityIds.0` | "A habilidade informada não existe neste bloco." |
| Habilidade repetida na mesma fase ou em outra (aponta a repetição) | `enemies.0.phases.1.abilityIds.0` | "Valor repetido." |
| `targetPriority` ou `abilityPriority` vazia | `enemies.0.phases.0.targetPriority` | "Não pode ficar vazio." |
| Critério repetido (aponta a repetição) | `enemies.0.phases.0.targetPriority.1` | "Valor repetido." |
| Critério ou comportamento desconhecido | `enemies.0.phases.0.behavior` | "Formato inválido." |
| Modificador não inteiro | `enemies.0.phases.0.modifiers.attack` | "Valor fora da faixa permitida." |
| `telegraphed: true` com `holder` diferente de `enemy`, ou em Passiva ou Canalizada (corpo da habilidade) | `telegraphed` | "Só habilidades exclusivas de inimigos, que não sejam Passivas nem Canalizadas, podem ser anunciadas." |

#### Cenários de aceite

Nos cenários de Editor, `B` é uma carta `combatEvent` válida cujo `enemies.0.abilityIds` é `["fixture.shatter"]`. Os de combate usam campanhas criadas pelo preparador do backend, com um chefe de 100 de vida; os ids e as ações exatas vêm com `implementado (BE)`.

Campanhas do preparador (`node test/prepare-feat-47.cjs campaigns`), já com o combate aberto. As ações `useAbility` são do Cajado de Ensaio (`equipmentSlot: "weapon"`) no chefe. O `turnId` de cada ação é o `combat.turn.id` da última resposta.

| Cenário | Campanha | Ações, em ordem |
|---|---|---|
| 4 | `limite-exato` | `useAbility fixture.t47-hit-30`; `useAbility fixture.t47-hit-1` |
| 5 | `duas-fases` | `useAbility fixture.t47-hit-75`; `useAbility fixture.t47-heal-50` |
| 6 | `anuncio` | `endCombatTurn` (anuncia); GET; `endCombatTurn` (executa) |
| 7 | `silencio` | `endCombatTurn`; `useAbility fixture.t47-silence` |
| 7 | `perde-turno` | `endCombatTurn`; `useAbility fixture.t47-stun` |
| 8 | `alvo-fugiu` (com um ajudante) | `escapeCombat` |

1. Salvar `B` com `enemies.0.phases` igual a `[{"healthBelowPercent":70,"behavior":"hunter","modifiers":{"attack":2,"defense":-1}},{"healthBelowPercent":30,"targetPriority":["knockoutChance","lowestHealth"],"abilityPriority":["finisher","highestPower"],"abilityIds":["fixture.shatter"]}]`. A leitura e a exportação trazem os mesmos valores, na mesma ordem. Uma carta sem `phases` continua sem a chave.
2. Salvar `B` com cada caso de `phases` da tabela. Cada resposta é `400 CONTENT_INVALID` com o `path` e a mensagem. A carta salva não muda.
3. Criar uma habilidade `holder: "enemy"`, Direcionada, com `telegraphed: true` → a leitura traz `true`. Sem a chave → `false`. Com `holder: "both"` e `telegraphed: true` → `400 CONTENT_INVALID` em `telegraphed`.
4. Chefe com limites 70 e 30, com 100 de vida: `phase: 0`. Exatamente 70 de vida → continua `0`. 69 → `phase: 1`, com um `combatPhaseEntered` depois do dano, e `effectiveModifiers` já somado.
5. Um só golpe leva o chefe de 100 para menos de 30, sem derrotá-lo: dois `combatPhaseEntered`, `phase: 1` e depois `phase: 2`. Uma cura acima de 70 mantém `phase: 2`.
6. Turno do chefe com habilidade anunciada: `combatAbilityAnnounced`, ataque básico, `announcement` preenchido e Vigor do chefe igual. No turno seguinte dele: `combatAbilityUsed` nos alvos anunciados, custo pago, ataque básico e `announcement: null`. Recarregar com GET entre os dois turnos conserva o anúncio.
7. Silenciar o chefe depois do anúncio: `combatAnnouncementCanceled` com `silenced` na mesma resposta, `announcement: null` e nenhum custo pago. Com efeito de perder o turno, o motivo é `turnSkipped`.
8. Em grupo, o único alvo anunciado cai ou foge antes da execução: `combatAnnouncementCanceled` com `noTarget`, sem trocar de alvo, e o ataque básico segue o perfil.

### Aditivo FEAT-04 / FEAT-13 / FEAT-31 — Um inimigo por bloco — `validado`

README 13.1, 14 e 18.1 (B.31 AE1 e AE2); SPEC-FRONTEND REQ-312. Um bloco de `enemies` é um inimigo.

**Formato.**

- `Enemy` perde `count`. Vale em `CombatEventCard.enemies`, `QuestCombat.enemies`, `finalBoss.enemies`, nas cartas gravadas nos saves, nas respostas do Editor e na exportação.
- `CombatState.enemies[]` e a variante `enemy` de `CombatParticipant` perdem `copyIndex`. `blockIndex` é a posição do bloco em `card.enemies` (começa em 0) e passa a identificar um único combatente.
- `name` do participante é o nome impresso no bloco, sem índice. O "#n" que distingue os iguais é do frontend (REQ-262).

**Entrada com `count` (conversão).** Vale para a importação de coleção, para criar e substituir carta no Editor e para todos os arquivos de conteúdo já gravados no backend, inclusive rascunhos:

- um bloco com `count: N` (inteiro de 1 a 99) vira N blocos iguais, sem `count`, consecutivos e na posição do original; os demais blocos mantêm a ordem;
- sem `count`, o bloco é um inimigo (deixa de ser obrigatório);
- `count` fora de 1 a 99 ou não inteiro → `400 CONTENT_INVALID` em `enemies.{n}.count` (ou no caminho equivalente de missão e chefe final);
- em qualquer erro do bloco, `{n}` é o índice do corpo enviado, antes da conversão.

**Saves existentes.** Continuam abrindo. As cartas gravadas neles passam pela mesma conversão. Num combate em andamento, cada combatente mantém `id`, vida, Vigor, estados e lugar na ordem; só `blockIndex` passa a apontar o bloco dele.

**Respostas já gravadas.** A repetição idempotente de uma ação anterior à mudança devolve a resposta como foi gravada, ainda com `count` e `copyIndex`. O frontend ignora os dois campos.

**Inimigos distintos.** Em `onEnemyDefeated` com `distinct: true`, blocos com os mesmos dados impressos contam como um só inimigo (README B.31 AE2).

**Sem mudança:** rotas, códigos de erro, glossário e as demais regras de combate (a ordem impressa dos iguais é a ordem dos blocos).

#### Cenários de validação

1. `GET /catalog/cards/fixture.howling-wolves` → `200`; `enemies` tem 2 blocos, ambos com `name: "Lobo Cinzento"` e `health: 6`, iguais entre si, sem a chave `count`.
2. No Editor, substituir uma carta `combatEvent` enviando os blocos A (`count: 3`) e B (sem `count`) → a leitura e a exportação trazem `[A, A, A, B]`, sem `count`.
3. Importar um arquivo de coleção com um bloco `count: 2` → `201`; a carta volta com 2 blocos iguais.
4. Substituir a carta com `enemies.0.count: 0` → `400` `CONTENT_INVALID` com `fields` apontando `enemies.0.count`; a carta não muda.
5. Iniciar o combate de `fixture.howling-wolves` → `combat.enemies` tem 2 itens com `id` distintos, `blockIndex` 0 e 1, sem `copyIndex`; `combatStarted.participants` traz os 2 com `name: "Lobo Cinzento"`.
6. Save anterior com esse combate em andamento e um lobo ferido → `GET /parties/:partyId` devolve `200`, a carta com 2 blocos e os combatentes com os mesmos `id` e vida, `blockIndex` 0 e 1.
7. Substituir a carta com `enemies.0.count: 100` → `400` `CONTENT_INVALID` com `fields` apontando `enemies.0.count`; a carta não muda.
8. Enviar os blocos A (`count: 3`) e B com `health: 0` → `400` `CONTENT_INVALID` com `fields` apontando `enemies.1.health` (não `enemies.3.health`); a carta não muda.

### FEAT-48 — Modo de jogo, continuar campanha e tempo da partida — `validado`

Origem: pedido do autor de 2026-12-26 (SPEC-FRONTEND v2.157, REQ-314 a REQ-319, D-177). Regras: README 28.1 e B.32 (AF1 e AF2). O frontend precisa de três coisas novas: a ordem das dimensões lançadas, mais dados em cada save da lista e o tempo da partida.

**Altera:** `PartySummary` (FEAT-05) ganha dois campos e `DimensionCompletionResult` (FEAT-19) ganha um. Tudo é aditivo.

**Fora desta FEAT:** campo de modo no save e filtro por modo. Todo save é de campanha, e o campo entra com o segundo modo (decisão do autor de 2026-12-26). Também ficam fora a data de lançamento das dimensões e a lista por dono, que depende da FEAT-25.

#### Endpoints

| Método | Rota | Pedido | Resposta | Erros |
|---|---|---|---|---|
| GET | `/catalog/dimensions` | — | `200` `CatalogDimension[]` | — |
| POST | `/parties/:partyId/play-time` | `PlayTimeRequest` | `204` | `400` `PLAY_TIME_INVALID`, `404` `PARTY_NOT_FOUND`, `409` `PARTY_SESSION_NOT_ACTIVE` |
| POST | `/parties/:partyId/dimension-completion/acknowledge` | — | `204` | `404` `PARTY_NOT_FOUND` |

#### Tipos

```ts
/** Uma por Carta de Dimensão `published`, em `releaseOrder` crescente. */
interface CatalogDimension {
  dimensionCardId: string
  name: string
  collectionId: string
  collectionName: string
  releaseOrder: number
  /** Arte da Carta de Dimensão (FEAT-35) e a miniatura (FEAT-40); `null` = sem arte. */
  imageUrl: string | null
  thumbnailUrl: string | null
}

interface PartySummary {
  // … campos atuais
  /**
   * Dimensão em andamento. `null` no save congelado e enquanto a sucessora não é
   * preparada, como em `PartyObjectives.current`.
   */
  currentDimension: {
    dimensionCardId: string
    name: string
    collectionId: string
    collectionName: string
    /** Rodada atual. */
    round: number
    /** Tempo da partida nesta dimensão. */
    playTimeSeconds: number
  } | null
  /** Tamanho de `PartyObjectives.completedDimensions`. */
  completedDimensionCount: number
}

interface PlayTimeRequest {
  /** `active`: a tela da partida está visível. `paused`: deixou de estar. */
  state: 'active' | 'paused'
}

interface DimensionCompletionResult {
  // … campos atuais
  /** Tempo da dimensão concluída. `null` = já visto e apagado, ou conclusão anterior a esta FEAT. */
  playTimeSeconds: number | null
}

/** `details` do erro PLAY_TIME_INVALID. */
interface PlayTimeInvalidDetails {
  fields: { field: 'state' | null; reason: 'invalidBody' | 'required' | 'invalidValue' }[]
}
```

#### Como o tempo é contado

O frontend envia `active` ao mostrar a partida e a cada 30 s enquanto ela está visível, e `paused` ao deixar de estar. O backend usa só o próprio relógio e guarda, por save, o tempo somado e o instante do último `active` (a marca).

- **`active`:** se há marca com até 60 s, soma o intervalo desde ela. A marca passa a ser agora. Sem marca, ou com marca mais antiga, nada é somado: o intervalo não é prova de tela aberta.
- **`paused`:** soma pela mesma regra e apaga a marca.
- **Encerrar sessão, concluir a dimensão e abrir a sessão** apagam a marca. Os dois primeiros somam antes o intervalo pendente, pela mesma regra.
- **Conclusão:** o total vai para `lastDimensionCompletion.playTimeSeconds` na mesma transação, e o tempo do save volta a 0. O tempo da próxima dimensão começa no primeiro `active` seguinte.
- **Duas telas do mesmo save** dividem a mesma marca, então o tempo nunca conta em dobro.
- **O que não muda:** os dois POSTs desta FEAT não alteram `savedAt` nem `revision`, não disparam vezes automáticas e são aceitos com avanço de IA pendente (sem `ACTION_ADVANCE_PENDING`).
- O valor sai em segundos inteiros, arredondado para baixo.
- **Saves anteriores** começam em 0. Conclusões já gravadas leem `null`.

#### Como o tempo é apagado

- `acknowledge` grava `playTimeSeconds: null` em `lastDimensionCompletion`. O resto do resumo continua como na FEAT-19.
- O valor também some dos **recibos** já gravados do grupo (FEAT-20 e FEAT-21), que guardam o `Party` inteiro. Reenviar a chave depois disso devolve o mesmo recibo com `playTimeSeconds: null`.
- É idempotente: repetir, ou chamar sem conclusão gravada, devolve `204`. Vale também em save `idle` ou `frozen`.
- Abandonar o save apaga o tempo junto com ele.

Mensagem: `PLAY_TIME_INVALID` "Aviso de tempo inválido.".

#### Esclarecimentos (v1.159, BE)

- **Ordem dos erros no `play-time`:** 404 → 400 → 409. JSON malformado dá `400` com `invalidBody` antes de tudo. Campo a mais é ignorado. Save `frozen` dá `409`, como o `idle`.
- **Limite:** um intervalo de exatamente 60 s conta. A soma guarda milissegundos; só a saída é arredondada. Se o relógio do servidor voltar, soma 0.
- **Abrir a sessão:** todo `POST …/session` aceito apaga a marca, mesmo com a sessão já aberta. Com duas telas, perde-se no máximo o intervalo desde o último aviso. Reenviar uma chave já concluída não mexe na marca.
- **Nova conclusão:** também apaga dos recibos o tempo da conclusão anterior, mesmo sem `acknowledge` (README B.32 AF2).
- **Recibos anteriores à FEAT-48:** voltam com `playTimeSeconds: null` quando têm conclusão. O campo nunca falta.
- **`currentDimension.name` e `collectionName`** são os nomes atuais do catálogo, como em `objectives.current`.
- **Cenário 3:** o `revision` é conferido em `GET /parties/:partyId`, porque a lista não traz esse campo.

#### Cenários de validação

Contra a `fixture` da FEAT-19 (`fixture-next` com a "Segunda Dimensão", `releaseOrder` 2). `G` = grupo solo criado e com a sessão aberta. Nos testes do backend, o relógio é controlado; na validação integrada, os tempos são reais, com tolerância de 2 s.

| # | Dado / Quando | Então |
|---|---|---|
| 1 | `fixture-next` publicada; `GET /catalog/dimensions` | `200` com duas entradas, nesta ordem: `fixture.test-dimension` ("Dimensão de Teste", `collectionId: "fixture"`, `collectionName: "Coleção de Teste"`, `releaseOrder: 1`) e `fixture-next.next-dimension` ("Segunda Dimensão", `releaseOrder: 2`). Com `fixture-next` em rascunho, só a primeira. |
| 2 | `G` recém-criado; `GET /parties` | Item de `G` com `completedDimensionCount: 0` e `currentDimension` = `{ "dimensionCardId": "fixture.test-dimension", "name": "Dimensão de Teste", "collectionId": "fixture", "collectionName": "Coleção de Teste", "round": 1, "playTimeSeconds": 0 }`. |
| 3 | `active`; 30 s depois, `active`; 10 s depois, `paused` | Três `204`. `GET /parties` mostra `playTimeSeconds: 40`, com `savedAt` e `revision` iguais aos de antes. |
| 4 | Depois do 3, 5 min sem avisos e um `active` | `playTimeSeconds` continua 40. |
| 5 | `active` e, 61 s depois, outro `active` | Nada é somado. |
| 6 | `active`; 20 s depois, `POST …/session/end` | Soma 20 s. Um `active` seguinte → `409` `PARTY_SESSION_NOT_ACTIVE`. |
| 7 | `{ "state": "x" }` | `400` `PLAY_TIME_INVALID` com `fields: [{ "field": "state", "reason": "invalidValue" }]`. Em `/parties/nope/play-time` com corpo válido → `404` `PARTY_NOT_FOUND`. |
| 8 | Com 40 s somados e sem marca, `completeDimension` com a sucessora publicada | `lastDimensionCompletion.playTimeSeconds: 40`, igual no GET. `GET /parties`: `completedDimensionCount: 1`, `currentDimension` = "Segunda Dimensão", `round: 1`, `playTimeSeconds: 0`. |
| 9 | Depois do 8, `acknowledge` duas vezes | Dois `204`. O GET devolve o mesmo resumo com `playTimeSeconds: null`. |
| 10 | Grupo com ajudantes de IA: concluir com `Idempotency-Key`, `acknowledge` e reenviar a mesma chave e corpo | O recibo volta igual, exceto `lastDimensionCompletion.playTimeSeconds: null`. |
| 11 | Concluir sem sucessora publicada | Save `frozen`, `currentDimension: null`, `completedDimensionCount: 1` e o tempo no resumo. `acknowledge` → `204` e `null`. |
| 12 | `/parties/nope/dimension-completion/acknowledge` | `404` `PARTY_NOT_FOUND`. |

### FEAT-49 — Ordenação e paginação da campanha — `validado`

Amplia a query de `GET /parties` (aditivo FEAT-05 de saves paginados). Resposta, filtros, padrões, desempate e erros não mudam. Sem endpoint, campo ou código de erro novo.

- **`pageSize`**: inteiro de `1` a `10`, `25` ou `50`; padrão `10`. Em `PartyPage`, `pageSize` devolve o valor usado.
- **`sort`** aceita mais cinco valores, com `order` padrão `asc`. A ordem é global: vale para todos os saves que passam nos filtros, antes da paginação.

| `sort` | Compara | Sem `currentDimension` |
|---|---|---|
| `dimension` | `currentDimension.collectionName` e, se igual, `currentDimension.name` | por último |
| `members` | `characterNames` unidos por `", "`, na ordem recebida | não se aplica |
| `round` | `currentDimension.round` | por último |
| `playTimeSeconds` | `currentDimension.playTimeSeconds` | por último |
| `completedDimensionCount` | `completedDimensionCount` | não se aplica |

- Textos comparam como `name` (sem diferenciar maiúsculas e acentos); números, em ordem numérica (2 antes de 10).
- `desc` inverte só os valores presentes: save com `currentDimension: null` fica por último nos dois sentidos.
- Desempate de sempre, que `desc` não inverte: `savedAt` mais recente, depois `id` crescente. Vale também entre os saves sem dimensão.
- A comparação usa os valores devolvidos em `PartySummary`. Tempos que diferem só em milissegundos empatam.

#### Cenários de validação

Seis saves. O filtro `q=ordem` deixa de fora o S6. O `id` de S4 vem antes do de S5.

| Save | `name` | `savedAt` | Coleção / dimensão | `characterNames` | `round` | `playTimeSeconds` | `completedDimensionCount` |
|---|---|---|---|---|---|---|---|
| S1 | Ordem 1 | 10:01 | Ártico / Vale | Bia, Zeca | 2 | 600 | 10 |
| S2 | Ordem 2 | 10:02 | Bosque / Abismo | Ávila | 10 | 90 | 2 |
| S3 | Ordem 3 | 10:03 | Ártico / Cume | bia, Ana | 2 | 90 | 0 |
| S4 | Ordem 4 | 10:04 | `null` (congelado) | Caio | — | — | 2 |
| S5 | Ordem 5 | 10:04 | `null` (congelado) | Caio | — | — | 2 |
| S6 | Outro | 10:05 | Bosque / Abismo | Davi | 1 | 0 | 0 |

Cada linha abaixo usa `?q=ordem&pageSize=2` com o `sort` e o `order` indicados: `page=1` traz os dois primeiros, `page=2` os dois seguintes e `page=3` o último, sempre com `total: 5` e `pageSize: 2`.

| `sort` | `order=asc` (igual sem `order`) | `order=desc` |
|---|---|---|
| `dimension` | S3, S1, S2, S4, S5 | S2, S1, S3, S4, S5 |
| `members` | S2, S3, S1, S4, S5 | S4, S5, S1, S3, S2 |
| `round` | S3, S1, S2, S4, S5 | S2, S3, S1, S4, S5 |
| `playTimeSeconds` | S3, S2, S1, S4, S5 | S1, S3, S2, S4, S5 |
| `completedDimensionCount` | S3, S4, S5, S2, S1 | S1, S4, S5, S2, S3 |

| Pedido | Resultado |
|---|---|
| `?pageSize=1` e `?pageSize=9` | `200` com o `pageSize` pedido e, no máximo, essa quantidade de itens |
| `?pageSize=0` e `?pageSize=11` | `400` `PARTY_QUERY_INVALID` com `fields: [{ field: "pageSize", reason: "invalidValue" }]` |
| `?sort=collection` | `400` `PARTY_QUERY_INVALID` com `fields: [{ field: "sort", reason: "invalidValue" }]` |
| `sort` por `savedAt`, `createdAt`, `name` e `status` | resultados do aditivo de saves paginados, sem mudança |

### FEAT-50 — Combate por turnos visíveis, informações ocultas e dicas — `validado`

README 13.3, 18.1, 19.1 e B.33 (AG1 a AG5); SPEC-FRONTEND REQ-338 a REQ-345 e D-183.

**Altera:** FEAT-13 (`CombatState`, `CombatUpdate`, padrão de `maxCombatCycles`), FEAT-11 (`Activation`), FEAT-19 (`DimensionCompletion`, `ObjectiveStep`) e FEAT-34 (`PartyMember.avatarId` dos ajudantes). Sem rota e sem código de erro novo. As seções citadas continuam `validado` no restante.

#### Tipos

```ts
/** `abilities` inclui os efeitos das habilidades. */
type EnemyInfo = 'modifiers' | 'abilities' | 'vigor' | 'phases'

// (a) Activation ganha. Só em efeitos que atuam em combate; `duration` precisa ser `immediate`.
  | { kind: 'revealEnemyInfo'; info: EnemyInfo[]; target: 'enemy' | 'allEnemies' } // `info`: 1 a 4, sem repetir

// (b) CombatState.enemies[] ganha (sempre presente; `[]` = nada revelado):
revealedInfo: EnemyInfo[]

// (c) CombatState ganha (sempre presente; `[]` fora do turno de um humano):
unavailableOptions: CombatUnavailableOption[]

type CombatUnavailableOption = {
  /** Oponente para o qual a opção está bloqueada; `null` = bloqueada para todos. */
  targetId: string | null
  /** Motivo em pt-BR, pronto para exibir. */
  reasonText: string
} & (
  | { type: 'attack' }
  | { type: 'ability'; abilityId: string; equipmentSlot: EquipmentSlot }
  | { type: 'ability'; abilityId: string; mountAbility: true }
  | { type: 'effect'; effectId: string; text: string; origin: CombatEffectOption['origin'] }
)

// (d) CombatUpdate: campos e variantes novos
  | { type: 'combatAbilityUsed'; /* … campos atuais … */ targetIds: string[] }
  | { type: 'combatEffectActivated'; /* … campos atuais … */ text: string; cardId: string | null; targetIds: string[] }
  | { type: 'combatHealthChanged'; actorId: string | null; targetId: string; amount: number; targetHealth: number }
  | { type: 'combatEnemyInfoRevealed'; actorId: string; targetIds: string[]; info: EnemyInfo[] }

// (e) DimensionCompletion.requirement[] ganha (opcional na entrada, sempre presente na saída):
hint: string | null // até 200 caracteres; texto vazio vira `null`
// ObjectiveStep `gatherItems`.items[] ganha:
hint: string | null
```

#### Regras do formato

- **Revelar.** `revealedInfo` é do combatente, vale para o grupo e dura até o fim do combate, seja qual for a origem. Revelar de novo o que já está revelado é permitido e não duplica. Um combate novo começa com `[]`. Saves com combate em andamento leem `[]`.
- **O que trafega.** `CombatState.card`, `enemies[].effectiveModifiers`, `vigor`, `phase` e as transições continuam completos. O frontend só mostra o que está em `revealedInfo`. Motivo: o nome da habilidade é necessário no momento do uso, e o catálogo já devolve a carta inteira. A alternativa da carta mascarada foi avaliada e descartada (v1.167). Os ajudantes de IA continuam decidindo com os dados completos.
- **Alvo de `revealEnemyInfo` (v1.167).** `enemy` vale em efeito ativado, que passa a pedir a escolha de um inimigo, e em habilidade contra oponente (`opponent` ou `allOpponents`), inclusive nos gatilhos dela: revela cada inimigo atingido. Nos outros casos (efeito com gatilho fora de habilidade, habilidade em si mesmo ou em aliado) só `allEnemies` é aceito. `allEnemies` revela todos os inimigos vivos e, sozinho, não pede escolha. Em habilidade contra oponente, os dois dependem de acertar, como os demais efeitos. Só habilidade com `holder: 'player'` pode revelar.
- **`unavailableOptions`.** Traz o que o ator humano do turno possui e poderia usar em combate, mas não agora: habilidades dos equipamentos em uso e da montaria, efeitos ativáveis de combate e o ataque padrão. Uma opção bloqueada só para um oponente aparece em `abilities`/`effects` para os demais e aqui com o `targetId` dele. Não repetir: uma entrada com `targetId: null` dispensa as outras da mesma opção. Passivas e opções exclusivas de fora do combate ficam de fora. Ordem: ataque, habilidades por slot, montaria, efeitos.
- **`reasonText`.** Um motivo por entrada, o primeiro que impede o uso. Exemplos: "Faltam 2 de Vigor.", "Em recarga: 1 ciclo.", "Já usada neste turno.", "Precisa de 2 cartas de Força na mão.", "Este inimigo já foi derrotado.", "A preparação deste turno já acabou.". Não pode citar informação oculta do inimigo.
- **Casos fixos (v1.167).** Depois do primeiro ataque do turno, toda habilidade e todo efeito entram com `targetId: null` e "A preparação deste turno já acabou.". `targetId` preenchido só ocorre com inimigo derrotado, em opções nas quais se escolhe um inimigo.
- **`combatHealthChanged`.** Toda mudança de vida que não é `combatDamageResolved`: cura (`amount` positivo) e perda por efeito ou custo (negativo). `amount` é o que mudou de fato. Mudança zero não gera transição. O dano refletido já está em `combatDamageResolved` e não gera outra. `defeatEnemy` gera a perda de toda a vida restante. A ressurreição gera logo depois de `combatParticipantRevived`. O custo em vida gera logo depois de `combatAbilityUsed` ou `combatEffectActivated`. `actorId: null` = sem autor (v1.167).
- **Saldo por efeito (v1.169).** `combatHealthChanged` sai uma vez por custo pago (total) e uma vez por efeito em cada alvo, com o saldo: cura 5 e perda 5 no mesmo efeito não geram transição. Só existe entre `combatStarted` e `combatEnded`. Dentro de um efeito, a ordem é dano, vida e revelação.
- **`combatDamageResolved.targetHealth` (v1.169).** É a vida logo após o golpe. Se o dano ativar um gatilho do inimigo que mude a vida dele, essa mudança vem depois, no próprio `combatHealthChanged`.
- **`combatEnemyInfoRevealed` (v1.169).** `info` é a lista da ativação, inclusive o que já estava revelado: revelar de novo emite a transição sem mudar o estado. `allEnemies` gera uma só, com todos os vivos em `targetIds`. `revealedInfo` segue a ordem de `EnemyInfo`.
- **`targetIds`.** Quem é alvo, na ordem de resolução; `[]` quando não há alvo. **Esclarecido na v1.169:** é informado antes de saber quem foi acertado, então inclui quem o golpe errar. Em si mesmo, traz o próprio ator; em efeito sem escolha que revela todos, os inimigos vivos; em anúncio executado, os anunciados ainda de pé; em carga de Canalizada que ainda não libera, `[]`. Recibos gravados antes desta versão podem omitir os campos novos.
- **Dica.** Escrita pelo autor ou pela IA de conteúdo conforme FEAT-51, indicando o tipo de zona ou um ponto de referência, sem citar o nome da zona, do evento ou do inimigo que entrega o item. O backend preenche as dicas da coleção em uso.
- **Avatar do ajudante.** Na criação do grupo, `avatarId` do ajudante é o avatar da galeria padrão que corresponde à classe sorteada, por uma tabela fixa do backend de `PlayerClass` para o id do avatar: `alchemist` → `alquimista`, `artificer` → `artifice`, `bard` → `bardo`, `cleric` → `clerigo`, `druid` → `druida`, `mage` → `mago`, `monk` → `monge`, `ranger` → `patrulheiro`, `rogue` → `ladino`, `sorcerer` → `feiticeira`, `warlock` → `bruxo`, `warrior` → `guerreiro`. Se esse id não existir na galeria, `null` (v1.167). Saves existentes não mudam.
- **Limite de ciclos.** O padrão de `maxCombatCycles` passa a 40 (faixa 1–100 mantida). Vale em `GET`, no reset e em grupos novos.

**Recusas `400 CONTENT_INVALID`** ao salvar, publicar e importar:

| Caso | `path` (exemplo) | `message` |
|---|---|---|
| `info` vazia | `effects.0.activation.0.info` | "Não pode ficar vazio." |
| `info` repetida (aponta a repetição) | `effects.0.activation.0.info.1` | "Valor repetido." |
| Valor desconhecido em `info` (aponta o valor) | `effects.0.activation.0.info.0` | "Formato inválido." |
| `target` desconhecido | `effects.0.activation.0.target` | "Formato inválido." |
| Duração diferente de `immediate` | `effects.0.duration` | "Revelar informação do inimigo sempre dura até o fim do combate." |
| `target: "enemy"` onde não há inimigo escolhido | `effects.0.activation.0.target` | "Sem inimigo escolhido, use todos os inimigos." |
| Habilidade que revela com `holder` diferente de `player` | `holder` | "O campo é incompatível com a habilidade." |
| Dica com mais de 200 caracteres | `completion.requirement.0.hint` | "Use no máximo 200 caracteres." |

#### Conteúdo pedido ao backend

Criar em rascunho, para revisão do autor, pelo menos uma carta para cada informação (modificadores, habilidades, Vigor, fases) e uma que revele mais de uma, variando entre item, efeito de equipamento e habilidade.

#### Cenários de validação

`J` = jogador; `E1` e `E2` = dois inimigos com Vigor, habilidade e fases.

1. Iniciar o combate → os dois com `revealedInfo: []`.
2. `J` ativa um efeito `{ info: ["modifiers"], target: "enemy" }` em `E1` → `E1.revealedInfo: ["modifiers"]`, `E2.revealedInfo: []`; `combatUpdates` traz `combatEffectActivated` com `text` e `targetIds: [E1]` e depois `combatEnemyInfoRevealed` com `info: ["modifiers"]`. GET devolve o mesmo estado.
3. `J` usa uma habilidade `{ info: ["abilities", "vigor"], target: "allEnemies" }` → as duas informações nos dois inimigos, e `E1` conserva `modifiers`.
4. `E1` usa uma habilidade → `combatAbilityUsed` com `targetIds: [J]`; `revealedInfo` não muda.
5. Terminar o combate e iniciar outro com a mesma carta → `revealedInfo: []`.
6. `J` com 1 de Vigor e uma habilidade que custa 3 → fora de `abilities` e em `unavailableOptions`, com `targetId: null` e `reasonText: "Faltam 2 de Vigor."`.
7. `E2` derrotado e `E1` vivo, `J` na preparação com um efeito em que se escolhe o inimigo → em `effects` com `targetIds: [E1]` e em `unavailableOptions` com `targetId: E2` e `reasonText: "Este inimigo já foi derrotado."`. Depois do primeiro ataque de `J` → o efeito aparece uma vez só, com `targetId: null` e "A preparação deste turno já acabou.".
8. `J` com 10 de vida, de 20, cura 15 → `combatHealthChanged` com `amount: 10` e `targetHealth: 20`.
9. Salvar a Carta de Dimensão com `hint: "Dizem que as raízes mais velhas guardam promessas."` → a leitura e a exportação trazem o texto, e `objectives.current.steps[0].items[0].hint` também. Sem a chave → `null`.
10. Com o conteúdo real (`CONTENT_DIR=content`), criar grupo com ajudantes → cada `avatarId` é o da tabela para a classe do ajudante e existe em `GET /catalog/avatars`. Com a galeria de teste (`test-avatar-a`, `test-avatar-b`) → `null`.
11. `GET /lab/config` sem alteração salva → `maxCombatCycles: 40`; grupo criado depois tem `combat.maxCycles: 40`; um grupo anterior mantém 20.
12. Cada linha da tabela de recusas → `400 CONTENT_INVALID` com o `path` e a mensagem; a carta não muda.

### FEAT-51 — Recuperar sem mexer nas cartas e dicas diretas — `validado`

README 12.2, 12.5, 3.2 e B.34 (AH3 e AH4); SPEC-FRONTEND REQ-360. **Altera** a FEAT-09 (`RecoverAction`). O formato de `hint` (FEAT-50) não muda, só a regra de escrita.

```ts
interface RecoverAction {
  type: 'recover'
  option: 'drawToHand' | 'shuffleHand' | 'shuffleDiscard' | 'none' // FEAT-51: 'none'
}
```

- **`none`:** gasta 1 ponto e restaura vida e Vigor como as outras opções. Mão, deck (inclusive a ordem) e descarte não mudam, e nenhum sorteio é feito. Aceito mesmo com vida e Vigor cheios.
- **Dica:** diz o tipo de zona ou perto de quê procurar, sem citar o nome da zona, do evento nem do inimigo. Substitui a regra "vaga" da FEAT-50.
- **Conteúdo a gravar** na Carta de Dimensão `123-123-123.o-reino-em-obras`, conferido com os decks de eventos e as missões que entregam cada item:

| Item | `hint` |
|---|---|
| `123-123-123.anel-da-arvore-mae` | "Procure em uma zona florestal, entre as árvores mais antigas." |
| `123-123-123.selo-real-amassado` | "Procure em uma zona fortificada, perto de muralhas e portões." |
| `123-123-123.placa-de-comando-original` | "Procure em uma zona subterrânea, perto de trilhos e minério." |

#### Cenários de validação

1. Com vida 7/22, Vigor 9/10, 3 cartas na mão e 2 pontos, `{ "type": "recover", "option": "none" }` → `200` com vida 10, Vigor 10, 1 ponto e `hand`, `attributeDeckCount` e `attributeDiscardPileCount` iguais aos de antes.
2. Com 0 pontos → `409` `noActionPoints`.
3. `option: "nap"` continua `400` `unknownOption`.
4. Num grupo em O Reino em Obras, `objectives.current.steps[0].items[].hint` traz os três textos acima.

### FEAT-52 — Reforço de ataque — `validado`

README 19.3 e B.34 (AH1 e AH5); SPEC-FRONTEND REQ-361. **Altera** a FEAT-13 (`CombatAction`, `CombatState`, `CombatUpdate`) e a FEAT-03 (`GameConfigValues`).

#### Endpoints

| Método | Rota | Corpo | Sucesso | Erros |
|---|---|---|---|---|
| POST | `/parties/:partyId/actions` | `combatAttack` com `boostCopyIds` | `200` | os da FEAT-13 e os abaixo |
| POST | `/parties/:partyId/combat/attack-boost-preview` | `AttackBoostPreviewRequest` | `200` `AttackBoostPreview` | os mesmos do ataque |

A prévia não muda estado, não faz sorteio e não usa chave de idempotência.

#### Tipos

```ts
type CombatAction =
  | { type: 'combatAttack'; combatId: string; turnId: string; targetId: string
      boostCopyIds?: string[] } // FEAT-52: cópias da mão, sem repetir. Ausente ou [] = sem Reforço
  // … demais sem mudança

interface CombatState {
  // … campos atuais …
  /** Cartas que o ator humano do turno pode descartar no Reforço, na ordem da mão. `[]` = nenhuma, ou não pode atacar. */
  boostableCards: { copyId: string; role: 'main' | 'secondary' }[]
}

interface AttackBoostPreviewRequest {
  combatId: string
  turnId: string
  boostCopyIds: string[] // 1 ou mais
}

interface AttackBoostPreview {
  bonusPercent: number // já com o teto
  capped: boolean
  /** Ataque efetivo sem e com o Reforço, prontos para exibir. */
  attack: number
  boostedAttack: number
  /** Partes do bônus, em ordem e com texto pt-BR pronto. */
  parts: { percent: number; text: string }[] // ex.: { percent: 40, text: "Trinca de Força" }
}

// CombatUpdate ganha, logo antes do combatDamageResolved do ataque:
  | { type: 'combatAttackBoosted'; /* campos comuns */ actorId: string; targetId: string
      cards: { copyId: string; cardId: string }[]; bonusPercent: number }

interface GameConfigValues {
  // … FEAT-52, inteiros, 0–1000 cada
  boostMainPercent: number               // 20
  boostSecondaryPercent: number          // 10
  boostExtraMainPercent: number          // 10 (da 6ª carta em diante)
  boostExtraSecondaryPercent: number     // 5
  boostQuantityPercent: number           // 5
  boostPairPercent: number               // 15
  boostTriplePercent: number             // 40
  boostQuadPercent: number               // 60
  boostQuintPercent: number              // 75 (5 ou mais)
  boostMixedPairPercent: number          // 15
  boostMaxPercent: number                // 300
}
```

**Recusas novas:** `400` `ACTION_INVALID` com `duplicateCard` em `boostCopyIds.N`; `409` `ACTION_NOT_ALLOWED` com `boostCardNotInHand` ou `boostCardNotEligible`. Recusa não gasta carta nem ataque. As cartas saem da mão antes da rolagem de acerto.

#### Cenários de validação

1. Guerreiro ativo, mão Força, Força, Resistência, Sabedoria, Sorte → `boostableCards` traz as quatro primeiras (três `main`, uma `secondary`), sem a Sorte.
2. Prévia só com Força → `bonusPercent: 20`. Duas Força → 60. Força + Resistência → 60. Três Força → 110. Cinco → 195. Dez → 245, `capped: false`.
3. Cinco Força + cinco Resistência → `bonusPercent: 300`, `capped: true`.
4. Ataque 6,6 antes do arredondamento e uma Sabedoria (+10%) → o ganho seria 0,66, então vale +1: `boostedAttack: 7`.
5. Atacar com duas Força → as duas vão para o descarte, sai `combatAttackBoosted` antes de `combatDamageResolved`, e nada é reposto no fim do combate. Se errar, as cartas também são gastas.
6. Com a Sorte em `boostCopyIds` → `409` `boostCardNotEligible`, sem gastar nada.
7. Com a trava não cumprida → `boostableCards: []`.
8. Ataque sem `boostCopyIds` → igual a hoje.

### FEAT-53 — Técnica de classe — `validado`

README 8.9 e B.34 (AH2 e AH5); SPEC-FRONTEND REQ-362. **Altera** a FEAT-04 (`ClassDefinition`), a FEAT-39 (`POST /parties`), a FEAT-11 (`PrepareAction`) e a FEAT-03.

```ts
/** GET /catalog/classes: uma entrada por atributo essencial, na ordem dele. */
interface ClassDefinition {
  // … campos atuais …
  techniques: { attribute: Attribute; name: string; text: string; discardCount: number; vigorPercent: number; usesPerTurn: number }[]
}

// POST /parties: opcional. Ausente = o primeiro atributo essencial da classe.
techniqueAttribute?: Attribute

interface PlayerState {
  // … campos atuais …
  /** Uma por classe primária do jogador, na ordem em que foram obtidas. */
  classTechniques: {
    playerClass: PlayerClass
    attribute: Attribute
    name: string
    text: string
    discardCount: number
    vigorCost: number // já calculado
    available: boolean
    /** Motivo pronto em pt-BR; `null` quando disponível. */
    unavailableReason: string | null
  }[]
}

type PrepareAction =
  // … operações atuais …
  | { type: 'prepare'; operation: 'useClassTechnique'; playerClass: PlayerClass; discardCopyIds: string[] }

interface GameConfigValues {
  techniqueDiscardCount: number  // 2 (1–10)
  techniqueVigorPercent: number  // 10 (0–100)
  techniqueUsesPerTurn: number   // 1 (0–10)
}
```

- **Durante o encontro** de um evento aleatório, a operação também é aceita, sem encerrar nem alterar o encontro.
- **Nomes:** "Técnica de {atributo}" (ex.: "Técnica de Força"). `text`: "Descarte 2 cartas da mão e pague 10% do Pico em Vigor: busque 1 carta básica de Força no deck e embaralhe-o.", com os valores da configuração.
- **Saves antigos** usam o primeiro atributo essencial.
- **Recusas:** `400` `ACTION_INVALID` (`duplicateCard`, `wrongCardCount`); `409` `ACTION_NOT_ALLOWED` com `techniqueUnavailable` ou `notInHand`; `POST /parties` com atributo que não é essencial → `400`, campo `techniqueAttribute`, motivo `notEssential`.
- **Esclarecimentos (v1.178):** `techniqueAttribute` que não é texto → motivo `notString`. `paymentRestricted` (complemento "Restrições de pagamento") quando só uma restrição impede o custo. Ordem: forma do corpo, sessão, `techniqueUnavailable`, `wrongCardCount`, `notInHand`, `paymentRestricted`. Em combate ou na vez de outro, a recusa também é `techniqueUnavailable`. A Técnica não muda `availableActions`: quem a libera é `classTechniques[].available`. O laboratório e a exportação de classes não trazem `techniques`.

#### Cenários de validação

1. `GET /catalog/classes` → Guerreiro com duas `techniques` (Força, Resistência); Ladino com uma (Destreza).
2. `POST /parties` com Guerreiro e `techniqueAttribute: "endurance"` → `classTechniques[0].attribute: "endurance"`; sem o campo → `"strength"`; com `"luck"` → `400` `notEssential`.
3. Pico 10, Vigor 10, mão de 7: usar com 2 cartas → mão com 6 (5 + a buscada), descarte +2, deck −1, Vigor 9, mesmos pontos de ação, `available: false`, motivo "Já usada nesta vez.".
4. Durante um encontro, depois de pagar parte do requisito, a Técnica funciona e as 2 cartas não são repostas no fim do evento.
5. Em combate, sem Vigor, com menos de 2 cartas, com a trava não cumprida ou sem básica no deck → `available: false` com o motivo, e a ação é recusada com `techniqueUnavailable`.
6. No começo da vez seguinte do jogador, volta a ficar disponível.

### FEAT-54 — Calibragem dos inimigos (só conteúdo) — `validado`

README 18.1, 28.1 e B.34 (AH6). **Sem mudança de formato, tela ou MSW.** A primeira dimensão usa apenas O Reino em Obras (`123-123-123`). A calibragem abrange os 128 inimigos das cartas de combate e o chefe final. A coleção da dimensão seguinte e as de teste permanecem intactas.

**Problema medido em O Reino em Obras** (128 inimigos): a Precisão impressa vai de 0 a 4, contra uma Esquiva de 16 a 28 dos jogadores com Pico 10, então o inimigo mediano acerta cerca de 9% dos ataques. E em 36% dos pares classe × combate comum, o ataque sem equipamento não passa da Defesa de algum inimigo.

**Valores de partida,** a partir do valor impresso hoje:

| Campo | Comum | Elite | Chefe e chefe final |
|---|---|---|---|
| Precisão | 12 + 5 × atual | 17 + 5 × atual | 35 + 5 × atual |
| Esquiva | 4 + 3 × atual | 6 + 3 × atual | 8 + 3 × atual |
| Defesa | 60% da atual, de 1 a 3 | sem mudança | sem mudança |
| Vida | 80% da atual | sem mudança | sem mudança |

- **De onde vêm:** a simulação inicial da coluna Comum com as 12 classes, Pico 10, sem equipamento, habilidades nem fuga, já com o Reforço, deu 55% de vitórias e 6 turnos medianos (antes, 59% e 17 turnos). O backend simulou também elites e chefes nas respectivas faixas de Pico (README 28.1) e manteve os valores propostos.
- **Só na primeira dimensão da campanha.** Se a dimensão for usada em outra posição, a faixa de Pico muda.
- **Sem aplicar duas vezes:** a migração precisa de um registro de que já rodou, porque as fórmulas partem do valor atual. Guarde uma cópia do conteúdo antes.
- **Saves:** combates em andamento mantêm os valores com que começaram.

#### Cenários de validação

1. Nenhum inimigo comum com Precisão abaixo de 12 ou Defesa acima de 3.
2. Com cada classe, Pico 10 e sem equipamento, o ataque básico fere todo inimigo comum.
3. Rodar o ajuste duas vezes dá o mesmo resultado que uma.

### FEAT-56 — Técnica de classe no combate — `validado`

README 8.9 e B.38 (AL1); SPEC-FRONTEND T-386. **Altera** a FEAT-53, a FEAT-13 (`CombatAction`) e a FEAT-03. **Ordem de entrega:** o frontend precisa aceitar a ausência de `usesPerTurn` antes de o backend atualizado entrar em uso.

#### Formato

```ts
type CombatAction =
  // … atuais …
  | { type: 'useClassTechnique'; combatId: string; turnId: string
      playerClass: PlayerClass; discardCopyIds: string[] }
```

- `classTechniques[]` não muda de forma. `available` e `unavailableReason` passam a valer por classe e também no combate.
- Fora do combate, continua a operação `useClassTechnique` do Preparar.
- **Disponibilidade (v1.184):** a Técnica não entra em `availableActions`, também no combate; quem a libera é `classTechniques[].available`. A operação do Preparar enviada durante o combate recebe `techniqueUnavailable`.
- **Esclarecimento (v1.185):** `available` só é `true` quando a Técnica seria aceita naquele momento. No turno de outro participante, durante outra decisão pendente e depois do primeiro ataque, é `false`, com o motivo em `unavailableReason`.
- Saem `techniqueUsesPerTurn` da configuração do laboratório e `usesPerTurn` de `ClassDefinition.techniques`: o limite é fixo. O frontend passa a aceitar a ausência antes da troca. Enviar a chave no `PATCH /lab/config` passa a dar `unknownKey`; laboratório e grupos já salvos com ela a ignoram e usam o limite de 1.
- Depois do uso, a resposta traz mão, Vigor e `boostableCards` atualizados. O turno e a fase de preparação continuam. `combatUpdates` vem vazio.
- **Recusas:** as da FEAT-53, precedidas por `staleCombat` e `staleCombatTurn` no solo. Em grupo com ajudantes, `combatId` ou `turnId` antigo recebe `combatDecisionExpired`, como nas outras ações de combate (FEAT-22). Depois do primeiro ataque, `techniqueUnavailable` com o motivo "A preparação deste turno já acabou.".
- **Saves antigos:** o contador atual não diz qual classe usou a Técnica. Se ele indicar uso, todas as classes ficam usadas até a próxima vez do jogador.

#### Cenários de validação

1. Duas classes ativas com o mesmo atributo: usar a primeira → ela fica com `available: false`, e a segunda continua `true`.
2. Usar no mapa e entrar em combate → a mesma classe continua indisponível no combate.
3. Turno do jogador, Pico 10, Vigor 10, mão de 7: usar → mão com 6, descarte +2, Vigor 9, mesmo `turnId`, e o ataque continua disponível.
4. Se a carta buscada servir para o Reforço, ela aparece em `boostableCards` na mesma resposta.
5. Depois do primeiro ataque → `409` `techniqueUnavailable`, sem gastar nada.
6. Mudar de ciclo não renova. Na próxima vez do jogador, volta a `true`.
7. Combate na vez de outro participante: vale o uso que restou desde a última vez do jogador.

### FEAT-57 — Cartas do descarte — `validado`

README 6.5; SPEC-FRONTEND T-394. **Altera** `PlayerState` (FEAT-09).

```ts
interface PlayerState {
  // … campos atuais …
  /** Da carta que entrou primeiro à que entrou por último. `null` nos demais membros. */
  attributeDiscardPile: { copyId: string; cardId: string }[] | null
}
```

- Só o jogador local recebe a lista. Ajudantes de IA recebem `null`. O conteúdo e a ordem do **deck** continuam sem trafegar.
- O tamanho da lista é sempre igual a `attributeDiscardPileCount`.
- Cartas descartadas juntas entram na ordem em que foram gastas.
- Cópias iguais aparecem uma vez por cópia, com `copyId` distinto.
- **`copyId` (v1.184):** o save guarda só o `cardId` das cartas descartadas, então o `copyId` é gerado na resposta. É único dentro da lista, não corresponde ao que a cópia tinha na mão e pode mudar de uma resposta para outra.
- Se o save não guarda a ordem de entrada, usar a ordem gravada, sem inventar outra.

#### Cenários de validação

1. Descartar Força e depois Destreza → a lista termina em Destreza.
2. Duas Forças iguais → duas entradas com `copyId` diferentes.
3. Recuperar com `shuffleDiscard` → lista `[]` e contagem 0.
4. Um efeito que tira uma carta do meio → as outras mantêm a ordem.
5. Encerrar e reabrir a sessão → mesma lista, na mesma ordem.

### Aditivo FEAT-57 — Busca de atributo no descarte — `validado`

Em aventura, Preparar com operação activate (FEAT-11) aceita consumível do inventário sem gatilho, custo único consumeSelf, duração imediata e ativação única searchAttribute com source discardPile, count 1 e shuffle false. A primeira carta compatível na ordem da pilha vai ao fim da mão. Não há escolha de cópia. Preservar a ordem restante e os IDs da mão. Sem correspondência, omitir a oferta e devolver 409 ACTION_NOT_ALLOWED com details.reason igual a attributeNotInDiscard, sem consumir o item.

Com [Força, Sorte, Destreza] e Migalha de Sorte, conferir [Força, Destreza] no carrossel e Sorte na mão. Uma segunda tentativa com outro exemplar e sem Sorte mantém o grupo intacto. Sete cartas não são limite. Se um efeito ativo limitar a mão e ela já estiver cheia, a carta volta ao fim do descarte e o item é gasto.

### FEAT-58 — Avisos de mercado, ferreiro e recuperação — `validado`

README 11.4 e B.35 (AI2); SPEC-FRONTEND T-405. **Altera** a FEAT-21 (`DomainEvent`). **Ordem de entrega:** o frontend precisa conhecer os três tipos antes de o backend enviá-los, porque um tipo desconhecido faz o cliente recusar a resposta inteira.

```ts
type DomainEvent = /* cabeçalho atual */ & (
  // … atuais …
  | { type: 'marketVisited'; payload: { zoneId: string } }
  | { type: 'blacksmithVisited'; payload: { zoneId: string } }
  | { type: 'recovered'; payload: { zoneId: string; healed: boolean } }
)
```

- Um acontecimento por ação concluída, na ordem em que ela ocorreu na vez. Ação recusada não gera nenhum.
- Sem compras, vendas, refinos, quantidades nem preços.
- `healed` diz se a vida aumentou.
- **O que os ajudantes fazem hoje (v1.184):** as três ações. No mercado, vendem tesouros ou compram um single de equipamento útil, uma operação por ida. No ferreiro, consertam ou refinam o que está em uso. Recuperar também é usado com a vida cheia, para comprar cartas ou restaurar Vigor.
- A Oficina do Artífice não gera `blacksmithVisited`.

**Textos na tela:** "{jogador} entrou no mercado", "{jogador} entrou no ferreiro" e "{jogador} recuperou vida". Com `healed: false`, o texto é "{jogador} usou Recuperar" (aprovado pelo autor).

#### Cenários de validação

1. Ajudante vende um tesouro numa ida ao mercado → um `marketVisited`.
2. Ajudante ferido usa Recuperar → `recovered` com `healed: true`. Com a vida cheia → `false`.
3. Reenviar o pedido com a mesma chave → os mesmos acontecimentos, com os mesmos `id`.

### FEAT-59 — Inimigos que impedem o Reforço — `validado`

README 13.3, 17.5, 19.3 e B.38 (AL2); SPEC-FRONTEND T-412. **Altera** a FEAT-52, a FEAT-11 (`Activation`) e a FEAT-43. **Ordem de entrega (v1.184):** o frontend precisa conhecer `forbidAttackBoost` antes de a habilidade entrar no conteúdo.

**Nome da habilidade:** "Presença Opressora". **Texto:** "Enquanto este inimigo estiver vivo, os ataques contra ele não podem receber Reforço."

#### Formato

```ts
// Activation ganha. Só em habilidade passiva com `holder: 'enemy'`.
  | { kind: 'forbidAttackBoost' }

interface CombatState {
  // … atuais …
  /** Alvos de `attackTargetIds` sem o efeito, mesmo que o jogador não tenha carta para o Reforço. */
  boostTargetIds: string[]
}

interface AttackBoostPreviewRequest {
  // … atuais …
  /** Ausente = como hoje. */
  targetId?: string
}
```

- **Forma do efeito (v1.184):** `trigger: null`, `cost: []`, `activation: [{ "kind": "forbidAttackBoost" }]`, `duration: { "kind": "infinite" }` e `mark: "buff"`, numa habilidade Passiva com `target: "self"`. `whileSourceActive` continua recusada em habilidades.
- **Esclarecimento (v1.185):** o efeito não aparece em `enemies[].statuses`, para não revelar a habilidade, e não sai com efeitos que removem buffs. Vale enquanto o inimigo estiver vivo.
- Recusa nova: `409` `ACTION_NOT_ALLOWED` com `boostForbidden`, no ataque e na prévia, sem gastar carta nem ataque.
- O efeito é oculto como as outras habilidades, até ser revelado (README 18.1). `unavailableOptions` **não** cita a restrição: descobri-la faz parte do desafio.
- Usar o efeito fora de uma habilidade passiva de inimigo → `400` `CONTENT_INVALID`.

#### Conteúdo

Só chefes e alguns inimigos da categoria Elite. **Nenhum Comum.** Lista aprovada pelo autor em 2026-12-29, com os valores da calibragem da FEAT-54. O backend simula os combates antes de gravar.

| Inimigo | Categoria | Carta |
|---|---|---|
| Rei das Catacumbas | Chefe (sem fuga) | Coroa no Escuro |
| Castelão de Mithril | Chefe | Cerco pelo Avesso |
| Esfinge Solar | Elite | Oásis de Vidro |
| Matriarca da Caldeira | Elite | A Montanha Troca de Pele |
| Medusa de Tempestade | Elite | Farol à Deriva |

#### Cenários de validação

1. `E1` com o efeito e `E2` sem → `boostTargetIds: [E2]`.
2. Atacar `E1` sem Reforço → `200`.
3. Atacar `E1` com `boostCopyIds` → `409` `boostForbidden`; mão, ataque e turno iguais.
4. Só `E1` vivo → `boostTargetIds: []`.
5. Revelar as habilidades de `E1` → `revealedInfo` traz `abilities`, e a carta mostra o efeito.
6. Pôr o efeito numa habilidade de jogador ou num equipamento → `400` `CONTENT_INVALID`.

### FEAT-60 — Efeitos das especializações: base e Guerreiro — `validado`

README 8.8, 5.1, 25.3 e B.39; SPEC-BACKEND REQ-344 a REQ-353. **Altera** a FEAT-11 (`Effect`, `Trigger`, `Activation`, `PlayerStatus`), a FEAT-13 (`CombatEffectOption.origin`) e o conteúdo da FEAT-39. Cobre os lotes 0 e 1; os próximos lotes entram como aditivos. **Ordem de entrega:** o frontend precisa aceitar os formatos novos antes de eles entrarem no conteúdo.

#### Formato

```ts
/** Ausente = sem limite. Só em efeito com gatilho. */
interface EffectLimit {
  uses: number // ≥ 1
  per: 'combatTurn' | 'combat'
}
interface Effect {
  // … atuais …
  limit?: EffectLimit
}

// Trigger ganha:
  /** Vida atual × 100 comparada com vida máxima × percent. */
  | { kind: 'whileHealthPercent'; percent: number; op: Comparison } // 1..100
  /** Algum equipamento em uso, funcionando, no slot e com a etiqueta. Pelo menos 1 filtro; "ou" dentro de cada um. */
  | { kind: 'whileEquipped'; slots: EquipmentSlot[]; tags: string[] }
  /** Ataque básico, acertando ou não. `tags`: etiquetas da arma em uso; vazio = qualquer ataque. */
  | { kind: 'onBasicAttack'; tags: string[]; firstOfTurn: boolean }
  | { kind: 'onCombatCycleEnd' }

// Activation ganha:
  /** Vale para o dono e os jogadores do mesmo combate. Entre auras, vale o maior por modificador. */
  | { kind: 'combatAuraFlat'; changes: { modifier: Modifier; amount: number }[] }
  /** Só em especialização. */
  | { kind: 'extraEnchantment'; count: number } // ≥ 1

// CombatEffectOption['origin'] e TriggeredEffectOrigin ganham:
  | { type: 'specialization'; classId: PlayerClass; specializationId: string; effectIndex: number }

interface PlayerStatus {
  // … atuais …
  /** `null` quando a origem é uma especialização. */
  sourceCardId: string | null
  /** Ausente quando a origem é uma carta. */
  sourceSpecialization?: { classId: PlayerClass; specializationId: string }
}
```

- **Quando vale:** só com `player.specializations[].deckLockMet: true`. O backend já manda os valores prontos em `effectiveModifiers`; a tela não soma nada.
- **Composição:** `modifierBreakdown` ganha uma parcela com o nome da especialização. A aura recebida de um aliado aparece com o nome da especialização dele.
- **Etiquetas** desses gatilhos são comparadas sem diferenciar maiúsculas.
- **Onde é aceito:** especialização, equipamento e montaria. Em outra fonte, ou em combinação que o motor não executa → `400` `CONTENT_INVALID`. Sem código de erro novo.
- **Efeitos automáticos** não abrem decisão, salvo quando dois ou mais resolvem ao mesmo tempo, como já é hoje em `triggeredEffectChoice`. No combate em grupo, `triggeredEffectChoice.memberId` é quem reagiu, mesmo fora da vez de campanha dele; a escolha de um ajudante é resolvida pelo backend.
- **Ferreiro Arcano:** nenhuma mudança no que a tela recebe do ferreiro.
- **Esclarecimentos (v1.196, BE):**
  1. **Gladiador:** um status só, que cresce. O `statusId` não muda, `activation[0].changes[0].amount` vai de 1 a 4 e `text` é o do efeito. Se um efeito remover o buff, sai o bônus inteiro. Os ciclos seguintes recomeçam em +1, só com os usos que restam dos 4 do combate.
  2. **Espadachim (compra) e Gladiador:** cada resolução gera `combatEffectActivated`, com `text` do efeito, `cardId: null`, `actorId` e `targetIds` do dono. Com o limite esgotado, nada é gerado.
  3. **Cavaleiro, Bárbaro e a Precisão do Espadachim:** só em `modifierBreakdown`. Não entram em `statuses`, não geram `combatEffectActivated` e não são removíveis.
  4. **Textos:** `CONTEUDO-CLASSES.md` v1.3 traz as quatro descrições da tabela abaixo.

#### Conteúdo

`GET /catalog/classes` passa a trazer `effects` e `description` nas quatro do Guerreiro, e `effects` no `arcane-smith`, que mantém o texto. As outras 43 seguem com `effects: []` e `description: null`. Texto ou efeito gravado no Editor não é sobrescrito.

| Especialização | `description` |
|---|---|
| `knight` | Em combate, você e seus aliados ganham +2 de Defesa. |
| `barbarian` | Com metade da vida ou menos, ganhe +3 de Ataque. Com um quarto ou menos, o bônus passa a ser +5. |
| `swordsman` | Com uma espada em uso, ganhe +10 de Precisão. No seu primeiro ataque de cada turno, compre 1 carta de atributo, até 2 por combate. |
| `gladiator` | Em combate, ganhe +1 de Ataque ao fim de cada ciclo, até +4. |

#### Telas a conferir no frontend

Escolha da classe no Novo jogo, escolha da provação, ficha do jogador, composição dos modificadores, status no combate e formulário de efeitos do Editor (tipos novos e `limit`).

#### Cenários de validação

Guerreiro com Pico 30, vida máxima 26, trava cumprida e nenhum outro modificador.

1. `GET /catalog/classes` → as quatro do Guerreiro com `description` igual à tabela e `effects` não vazio; `necromancer` com `effects: []` e `description: null`.
2. Cavaleiro: fora de combate, Defesa 6; em combate, 9, com a parcela "Cavaleiro" de +2. Em grupo, o aliado no mesmo combate recebe a parcela. Dois Cavaleiros → uma só, de +2.
3. Bárbaro: vida 14 → Ataque 7; 13 → 11; 6 → 14; curar para 14 → 7.
4. Espadachim com uma espada sem modificadores: Precisão 71. Um ataque básico por turno, em 3 turnos → 1 carta no 1º, 1 no 2º e nenhuma no 3º. Sem espada: Precisão 58 e nenhuma carta.
5. Gladiador: Ataque 7, 9, 10, 11 e 13 nos ciclos 1 a 5; 13 no 6. Combate seguinte começa em 7. O status traz `sourceCardId: null` e `sourceSpecialization`.
6. Trava não cumprida em qualquer das quatro → valores sem o efeito.
7. Ferreiro Arcano: mesmos resultados dos cenários do extra na FEAT-17.
8. Salvar no Editor um equipamento com `extraEnchantment`, ou um item com `combatAuraFlat` → `400` `CONTENT_INVALID`.

### Aditivo FEAT-60 — Lote 2: Necromante, Elementalista, Exorcista, Mestre das Sombras e Celestial — `validado`

README 8.8 e B.39 (AM8, AM9); SPEC-BACKEND REQ-354 a REQ-361. **Altera** `Trigger` (FEAT-11) e o conteúdo da FEAT-39. Sem rota, campo de resposta nem código de erro novo. **Ordem de entrega:** o frontend precisa aceitar os dois gatilhos novos antes de eles entrarem no conteúdo.

#### Formato

```ts
// Trigger ganha:
  /** Vale só nos ataques contra um alvo com algum desses tipos. */
  | { kind: 'whileTargetEnemyType'; enemyTypes: EnemyType[] } // 1..11
  /** Uma vez por uso, quando a habilidade do elemento tira vida de ao menos um inimigo. */
  | { kind: 'onElementAbilityDamage'; element: Element }
```

- **Onde é aceito:** especialização, equipamento e montaria. `whileTargetEnemyType` só com `modifierFlat` de `attack`, `accuracy` e `piercing`, duração `whileSourceActive` e sem custo. `onElementAbilityDamage` segue as combinações de `onBasicAttack` e aceita `limit`. Fora disso → `400` `CONTENT_INVALID`.
- **Já existentes, agora também como passivos** (`trigger: null`, `whileSourceActive`) nas mesmas três fontes: `fleeTargetModifier` e `elementalAdvantageOverride`.
- **Bônus por tipo do alvo:** não aparece em `effectiveModifiers`, `modifierBreakdown` nem `statuses`. O dano enviado já o inclui; a tela não soma nada.
- **Fuga:** `escape.threshold` já vem com o desconto, em combate e em evento.
- **Mestre das Sombras (Esquiva):** parcela em `modifierBreakdown`, como no Cavaleiro.
- **Necromante (Vigor) e Celestial (cura):** cada resolução gera `combatEffectActivated` com `cardId: null`.
- **Prévia do Reforço (v1.201):** com `targetId`, `attack` e `boostedAttack` já incluem o bônus por tipo daquele alvo. Sem `targetId`, não o incluem.

#### Conteúdo

`GET /catalog/classes` passa a trazer `effects` e `description` nestas cinco. CONTEUDO-CLASSES v1.4 traz os mesmos textos.

| Especialização | `description` |
|---|---|
| `necromancer` | Ao derrotar inimigos, restaure 5 de Vigor. Contra Mortos-vivos, ganhe +3 de Ataque. |
| `exorcist` | Contra Espíritos, Demônios e Mortos-vivos, ganhe +4 de Ataque. |
| `elementalist` | Sua vantagem elemental dá +50% de dano em vez de +25%. |
| `shadow-master` | Ganhe +8 de Esquiva. O valor para fugir diminui em 3. |
| `celestial` | Ao causar dano com uma habilidade Celestial, cure 3 de vida. |

#### Telas a conferir no frontend

Formulário de efeitos do Editor (dois gatilhos novos), escolha da classe e da provação, ficha do jogador, valor de fuga no combate e no evento, e aviso de efeito ativado.

#### Cenários de validação

Pico 30, vida máxima 26, trava cumprida e nenhum outro modificador.

1. `GET /catalog/classes` → as cinco com `description` igual à tabela e `effects` não vazio.
2. Necromante contra um Morto-vivo e uma Fera, os dois com Defesa 0, no mesmo combate: ataque básico que acerta causa 9 no Morto-vivo e 5 na Fera. O `attack` da ficha fica em 5.
3. Necromante com Vigor 20 derrota um inimigo → 25. Com 28 → 30. Uma Área que derrota três restaura 5.
4. Exorcista contra Espírito, Demônio ou Morto-vivo de Defesa 0: 10 de dano; contra outro tipo, 5.
5. Elementalista, com 20 de dano antes do elemento: 30 com vantagem, 20 neutro e 15 com desvantagem.
6. Mestre das Sombras: Esquiva 44, com a parcela dele, e `escape.threshold` 7 na fuga padrão, em combate e em evento.
7. Celestial com 20 de vida causa dano com habilidade Celestial → 23, mesmo com vários alvos. Se errar, ou com habilidade de outro elemento → 20.
8. Trava não cumprida em qualquer das cinco → valores sem o efeito.
9. Salvar no Editor um item com `whileTargetEnemyType` ou `onElementAbilityDamage` → `400` `CONTENT_INVALID`.

### Aditivo FEAT-60 — Lote 3: Menestrel, Caçador, Assassino, Asceta, Mestre Marcial, Demonologista e Ilusionista — `validado`

README 8.8 e B.39 (AM10 a AM12); SPEC-BACKEND REQ-362 a REQ-370. **Altera** `Trigger` e `Activation` (FEAT-11) e o conteúdo da FEAT-39. Sem rota, campo de resposta nem código de erro novo. **Ordem de entrega:** o frontend precisa aceitar os cinco formatos novos antes de eles entrarem no conteúdo.

#### Formato

```ts
// Trigger ganha:
  /** Vale só nos ataques contra um alvo com essa vida, medida antes do golpe. */
  | { kind: 'whileTargetHealthPercent'; percent: number; op: Comparison } // 1..100
  /** Vale só no primeiro ataque do dono no combate, contra um alvo que ainda não agiu. */
  | { kind: 'whileFirstStrike' }
  /** Nenhum equipamento nos slots listados. */
  | { kind: 'whileSlotEmpty'; slots: EquipmentSlot[] } // 1..8
  /** Uma vez por uso de habilidade ou efeito em combate cujo custo tirou vida do dono. */
  | { kind: 'onLifeCostPaid' }

// Activation ganha:
  /** Vale para todos os inimigos do combate. Entre auras iguais, vale a maior redução por modificador. */
  | { kind: 'enemyAuraFlat'; changes: { modifier: Modifier; amount: number }[] } // amount ≤ -1
```

- **Onde é aceito:** especialização, equipamento e montaria. Em outra fonte, ou em combinação que o motor não executa → `400` `CONTENT_INVALID`.
- **`whileTargetHealthPercent` e `whileFirstStrike`:** mesmas combinações de `whileTargetEnemyType` (só `modifierFlat` de `attack`, `accuracy` e `piercing`, `whileSourceActive`, sem custo). Como nele, o bônus não aparece em `effectiveModifiers`, `modifierBreakdown` nem `statuses`; o dano enviado e a prévia do Reforço com `targetId` já o incluem.
- **Primeiro ataque:** ataque básico ou habilidade com Poder, acertando ou não. **Agir** é atacar, inclusive no ataque livre da fuga, ou usar uma habilidade. Perder o turno não é agir.
- **`whileSlotEmpty`:** equipamento quebrado ou sem o Pico exigido ainda ocupa o slot.
- **`onLifeCostPaid`:** segue as combinações de `onBasicAttack` e aceita `limit`. O custo é `donateLife`, inclusive o do Amplificar. Resolve depois do uso: a própria habilidade não recebe o bônus, e o ataque seguinte recebe.
- **`enemyAuraFlat`:** só passivo (`trigger: null`, `whileSourceActive`, sem custo). O modificador do inimigo não fica abaixo de 0. Vale enquanto o dono estiver de pé no combate. `enemies[].effectiveModifiers` já vem com a redução, e nada aparece em `enemies[].statuses`.
- **Já existentes, agora também como passivos** nas mesmas três fontes: `whileHandCount` e `whileInventoryResourceCount`, com `modifierFlat`, `modifierPercent` e `combatAuraFlat`; e `extraAttack`, com `trigger: null`, `whileEquipped`, `whileSlotEmpty` ou `whileHealthPercent`. `distinct: false` conta todas as cópias do `inventory`; o inventário da montaria não conta. O conteúdo já gravado com essas condições em outras combinações continua aceito e sem ação.
- **`extraAttack` passivo:** o turno de combate já começa com `turn.attacksRemaining` maior. Depois do primeiro ataque, a preparação acaba, como hoje. O segundo ataque é opcional e aceita Reforço.
- **Demonologista:** um status só, que cresce, como no Gladiador, com `combatEffectActivated` a cada resolução.
- **Asceta e Menestrel:** parcelas em `modifierBreakdown`, uma por modificador, com o nome da especialização.

#### Conteúdo

`GET /catalog/classes` passa a trazer `effects` e `description` nestas sete. CONTEUDO-CLASSES v1.5 traz os mesmos textos. Três equipamentos já publicados com `whileHandCount` passam a funcionar como o texto deles diz: `calcas-de-lastro-variavel`, `capa-de-fila-preferencial` e `capuz-do-ultimo-eco`, da coleção `123-123-123`.

| Especialização | `description` |
|---|---|
| `minstrel` | Em combate, você e seus aliados ganham +1 de Ataque e +3 de Celeridade. |
| `hunter` | Contra Feras, ganhe +3 de Ataque. Contra inimigos com metade da vida ou menos, ganhe +2 de Ataque. |
| `assassin` | No seu primeiro ataque do combate, se o alvo ainda não agiu, ganhe +8 de Ataque. |
| `ascetic` | Com a mão vazia, ganhe +3 de Defesa. Com até 2 cartas no inventário, ganhe +6 de Esquiva. |
| `martial-master` | Sem arma em uso, faça 1 ataque básico a mais por turno. |
| `demonologist` | Em combate, ao pagar um custo com vida, ganhe +2 de Ataque até o fim do combate, até +6. |
| `illusionist` | Em combate, os inimigos perdem 4 de Precisão. O valor para fugir diminui em 3. |

#### Telas a conferir no frontend

Formulário de efeitos do Editor (quatro gatilhos e uma ativação novos), escolha da classe e da provação, ficha do jogador, `attacksRemaining` maior que 1 desde o início do turno, Reforço no segundo ataque, valor de fuga e aviso de efeito ativado.

#### Cenários de validação

Pico 30, trava cumprida e nenhum outro modificador.

1. `GET /catalog/classes` → as sete com `description` igual à tabela e `effects` não vazio.
2. Menestrel: fora de combate, Ataque 5 e Celeridade 14; em combate, 6 e 18, com a parcela dele nos dois. Em grupo, o aliado no mesmo combate recebe as parcelas. Dois Menestréis → uma só de cada.
3. Caçador contra alvos de Defesa 0: Fera acima da metade da vida, 10 de dano; outro tipo com metade ou menos, 9; Fera com metade ou menos, 13; outro tipo acima da metade, 6.
4. Assassino age antes do alvo, de Defesa 0: o primeiro ataque causa 16 e o seguinte, 6. Se o alvo agiu antes, 6. Se o primeiro errar, o seguinte causa 6.
5. Asceta: mão vazia, Defesa 6; com 1 carta, 2. Inventário com 2 cartas, Esquiva 41; com 3 cópias da mesma carta, 33.
6. Mestre Marcial sem arma: o turno começa com `attacksRemaining: 2`. Depois do primeiro ataque, 1, e `boostableCards` continua disponível. Encerrar o turno sem o segundo ataque é aceito. Com uma arma no slot, mesmo quebrada, começa com 1.
7. Demonologista: Ataque 6. Depois de cada uso pago com vida, 9, 11 e 14; o quarto não muda. Pagar com vida fora de combate não conta. O combate seguinte começa em 6.
8. Ilusionista: inimigo com Precisão 12 → 8 em `effectiveModifiers`; com 3 → 0. `escape.threshold` 7 na fuga padrão, em combate e em evento. Dois Ilusionistas → 8, não 4.
9. Trava não cumprida em qualquer das sete → valores sem o efeito.
10. Salvar no Editor um item com qualquer um dos cinco formatos novos → `400` `CONTENT_INVALID`.

### Aditivo FEAT-60 — Lote 4: Arqueiro, Punho Elemental, Dracônico, Trevoso, Invocador, Ocultista e Elemental — `validado`

README 8.8 e B.39 (AM13 a AM15); SPEC-BACKEND REQ-371 a REQ-379. **Altera** `Trigger` e `Activation` (FEAT-11), `CombatState.abilityStates` e `CombatState.effects` (FEAT-13), `Party` (FEAT-05) e o conteúdo da FEAT-39. Traz a **janela de escolha única**, usada também pelos próximos lotes. Sem rota nem código de erro novo. **Sem validação do frontend.** **Ordem de entrega:** o frontend precisa aceitar os formatos novos antes de eles entrarem no conteúdo.

#### Formato

```ts
// Trigger ganha:
  /** Vale só na habilidade usada que passa em todos os filtros. Lista vazia = qualquer. */
  | {
      kind: 'whileUsingAbility'
      forms: AbilityForm[] // a forma da habilidade ou a de liberação da Canalizada
      elements: Element[] // o elemento que ela tem ao resolver
      sourceTags: string[] // etiquetas do equipamento da habilidade, sem diferenciar maiúsculas
      maxHealthPercent: number | null // 1..100; vida atual ≤ esse % da vida máxima
    }

// Activation ganha:
  | { kind: 'abilityVigorCostModifier'; percent: number } // −15 = 15% a menos
  | { kind: 'channelChargeModifier'; amount: number } // −1 = 1 carga a menos; mínimo 1
  /** Status negativos que o dono aplica em inimigos. */
  | { kind: 'enemyDebuffBoost'; amount: number; cycles: number } // ≥ 0
  /** Só em especialização. Abre a janela de escolha com todos os elementos. */
  | { kind: 'chooseNextAbilityElement' }

// EffectLimit['per'] continua 'combatTurn' | 'combat'.

// CombatState.abilityStates[] ganha:
  /** Cargas que esta habilidade pede agora, já com os efeitos; `null` se não é Canalizada. */
  chargesRequired: number | null

// Party ganha:
  effectChoice: EffectChoice | null

interface EffectChoice {
  choiceId: string
  memberId: string
  origin: { type: 'specialization'; classId: PlayerClass; specializationId: string; effectIndex: number }
  text: string // o do efeito
  options: EffectChoiceOption[]
  /** Quantas opções enviar. */
  min: number
  max: number
  /** `true` = a ordem de `optionIds` conta. */
  ordered: boolean
  canDecline: boolean
}
type EffectChoiceOption = { optionId: string } & (
  | { type: 'element'; element: Element }
  // os próximos lotes acrescentam tipos
)

// PartyAction ganha:
  | { type: 'resolveEffectChoice'; choiceId: string; decision: 'choose'; optionIds: string[] }
  | { type: 'resolveEffectChoice'; choiceId: string; decision: 'decline' }
```

- **Janela de escolha:** enquanto `effectChoice` não é `null`, o jogador de `memberId` tem `availableActions: ['resolveEffectChoice']` e qualquer outra ação recebe `409 ACTION_NOT_ALLOWED` com `choicePending`. Os ajudantes de IA nunca a deixam aberta. Ela resiste a fechar e reabrir a sessão.
- **Recusas** (`409 ACTION_NOT_ALLOWED`): `choiceId` antigo → `staleEffectChoice`; opção desconhecida ou repetida, quantidade fora de `min` e `max`, ou recusar com `canDecline: false` → `effectChoiceInvalid`. Nada muda.
- **Efeito que o jogador ativa:** a especialização pode ter um efeito com `trigger: null`, `cost: []`, `limit` e duração diferente de `whileSourceActive`. Em combate ele aparece em `combat.effects`, com `origin.type: 'specialization'`, `paymentCosts: []` e `vigorCost: 0`, e é usado com `activateCombatEffect`. Com o limite esgotado, sai de `effects` e aparece em `unavailableOptions` com o motivo pronto.
- **`whileUsingAbility`:** especialização, equipamento e montaria, sem custo, com `whileSourceActive`. Ativações aceitas: `modifierFlat` de `attack`, `accuracy` e `piercing`, `abilityVigorCostModifier` e `channelChargeModifier`. O bônus não aparece em `effectiveModifiers`, `modifierBreakdown` nem `statuses`. O `vigorCost` e o texto do custo já vêm com o desconto.
- **`abilityVigorCostModifier`** só com `whileUsingAbility`. Os percentuais somam entre si e com `elementVigorCostModifier`; o resultado é arredondado para baixo. O custo do Amplificar não muda.
- **`channelChargeModifier`** também aceita `trigger: null`. A tela mostra as cargas de `chargesRequired`, e não as da carta.
- **`enemyDebuffBoost`:** só passivo (`trigger: null`, `whileSourceActive`, sem custo), nas mesmas três fontes. Cada redução fixa do status fica `amount` maior, e a duração contada em ciclos ou turnos de combate ganha `cycles`. O status em `enemies[].statuses` já vem com os valores finais; o `text` não muda.
- **`gainBaseHealth`** passa a valer como passivo, só em especialização. Soma na vida base antes do Pico: `maxHealth` já vem com ele, e `baseHealth` não muda.
- **Onde não é aceito** → `400 CONTENT_INVALID`, como nos outros lotes.

#### Conteúdo

Textos em CONTEUDO-CLASSES v1.6. A gravação fica para o fim dos lotes.

| Especialização | `description` |
|---|---|
| `archer` | Suas habilidades de Projétil ganham +4 de Ataque e custam 15% menos Vigor. |
| `elemental-fist` | Suas habilidades elementais de manoplas e garras ganham +5 de Ataque e custam 20% menos Vigor. |
| `draconic` | Ganhe +4 de vida base. Suas habilidades Dracônicas ganham +5 de Ataque e custam 20% menos Vigor. |
| `fiendish` | Com metade da vida ou menos, suas habilidades Obscuras ganham +6 de Ataque. |
| `summoner` | Suas habilidades Canalizadas pedem 1 carga a menos, no mínimo 1. |
| `occultist` | Os efeitos negativos que você aplica em inimigos reduzem 2 a mais e duram 1 ciclo a mais. |
| `elemental` | Uma vez por combate, escolha o elemento da sua próxima habilidade. |

#### Telas a conferir no frontend

Janela de escolha (nova), efeito da especialização na lista de efeitos do combate, cargas da habilidade Canalizada, custo em Vigor com desconto, vida máxima na ficha e formulário de efeitos do Editor (um gatilho e quatro ativações novos).

#### Cenários de validação

Pico 30, trava cumprida e nenhum outro modificador.

1. `GET /catalog/classes` → as sete com `description` igual à tabela e `effects` não vazio.
2. Arqueiro com habilidade de Projétil: o dano sobe pelo +4 de Ataque antes do Pico, e um custo de 20 de Vigor vira 17. Habilidade Direcionada → sem mudança.
3. Punho Elemental: habilidade com elemento de uma manopla ou garra → +5 de Ataque e 20 de Vigor viram 16. Sem elemento, ou de outra arma → sem mudança.
4. Dracônico: `maxHealth` 31 em vez de 26. Habilidade Dracônica → +5 de Ataque e −20% de Vigor.
5. Trevoso com vida máxima 26: com 13 de vida, habilidade Obscura com +6 de Ataque; com 14, sem mudança.
6. Invocador: habilidade que pede 3 cargas mostra `chargesRequired: 2` e libera no segundo uso. A que pede 1 continua em 1.
7. Ocultista aplica um status de −3 de Defesa por 2 ciclos → −5 por 3 ciclos.
8. Elemental: `activateCombatEffect` abre `effectChoice` com os 17 elementos, `min` e `max` 1 e `canDecline: true`. Escolher Fogo → a próxima habilidade é de Fogo, e a seguinte volta ao elemento dela. Recusar não gasta o uso. No mesmo combate, uma segunda vez → indisponível.
9. Com a janela aberta, atacar → `409` com `choicePending`. Reabrir a sessão → a mesma janela.
10. Trava não cumprida em qualquer das sete → valores sem o efeito.
11. Salvar no Editor um item com qualquer formato novo → `400 CONTENT_INVALID`.

### Aditivo FEAT-60 — Lote 5: Rastreador, Metamorfo, Xamã, Guardião, Trovador e Explorador — `validado`

README 8.8 e B.39 (AM16 e AM17); SPEC-BACKEND REQ-380 a REQ-386. **Altera** `Activation` e `Duration` (FEAT-11) e o conteúdo da FEAT-39. Três gatilhos que já existiam no formato passam a executar. Sem rota, campo de resposta nem código de erro novo. **Sem validação do frontend.** **Ordem de entrega:** o frontend precisa aceitar os três formatos novos antes de eles entrarem no conteúdo.

#### Formato

```ts
// Activation ganha:
  | { kind: 'restoreVigorInZone'; amount: number } // ≥ 1; para o dono e os jogadores na mesma zona
  | { kind: 'ignoreZoneEntryHarm' }

// Duration ganha:
  /** Acaba no fim do próximo combate do dono ou da vez dele, o que vier antes. */
  | { kind: 'untilCombatOrTurnEnd' }
```

- **`onEnterZoneFilter` com `whileInThisZone` e `cost: []`**, em especialização, equipamento em uso e montaria: vale enquanto o dono está numa zona que passa no filtro, reavaliado a cada consulta. Não depende de ter entrado com a fonte ativa. Ativações: `modifierFlat`, `modifierPercent` e `combatAuraFlat`. Aparece em `effectiveModifiers` e `modifierBreakdown`, e não em `statuses`. Os 16 equipamentos da `123-123-123` com esse formato passam a valer como está escrito neles.
- **`onEnterZoneFilter` com outra duração** e `cost: []`, nas mesmas fontes: resolve quando o dono termina um `move` numa zona que passa no filtro.
- **`onZoneActionUsed`** com `times: 1` e `cost: []`, nas mesmas fontes: resolve depois de um `move` ou `recover` aceito. Outras ações, `times` maior e `consecutive` continuam aceitos no conteúdo e sem ação.
- **`onEnterThisZone`** com `cost: []` em efeito de zona: resolve quando um jogador termina um `move` nela. `polarity: 'negative'` vira `mark: 'debuff'`.
- **Status repetido:** o mesmo efeito da mesma fonte renova o status, sem somar.
- **`restoreVigorInZone`** só com `onZoneActionUsed` ou `onEnterZoneFilter`. Nunca passa do Pico de cada um.
- **`ignoreZoneEntryHarm`** só passivo (`trigger: null`, `whileSourceActive`), nas mesmas três fontes. Ignora os efeitos `onEnterThisZone` com `polarity: 'negative'`.
- **Sem aviso próprio:** a resposta da ação já traz Vigor, vida, ouro e `statuses` depois dos efeitos.
- **Onde não é aceito** → `400 CONTENT_INVALID`, como nos outros lotes.

#### Conteúdo

Textos em CONTEUDO-CLASSES v1.7. A gravação fica para o fim dos lotes.

| Especialização | `description` |
|---|---|
| `tracker` | Depois de se mover, ganhe +10 de Precisão e +4 de Celeridade no primeiro combate da mesma vez. |
| `shapeshifter` | Ganhe um bônus conforme a zona: Florestal, Campestre ou Rural, +10 de Esquiva; Montanhosa, Subterrânea ou Fortificada, +3 de Defesa; Vulcânica, Desértica ou Industrial, +3 de Ataque; Costeira, Lacustre, Fluvial ou Pantanosa, +5 de Celeridade; Urbana, Habitada ou Religiosa, +20 de Precisão. |
| `shaman` | Ao entrar em zona Religiosa, Florestal ou Pantanosa, recupere 5 de Vigor. Suas habilidades Espirituais custam 20% menos Vigor. |
| `guardian` | Em combate fora de zona Urbana, Fortificada ou Industrial, você e seus aliados ganham +3 de Defesa. |
| `troubadour` | Ao Recuperar, você e os aliados na mesma zona restauram mais 4 de Vigor. |
| `explorer` | Ignore os efeitos negativos de entrar em uma zona. |

#### Telas a conferir no frontend

Ficha e composição dos modificadores ao mudar de zona, status do Rastreador com a duração nova, Vigor dos aliados depois de Recuperar e formulário de efeitos do Editor (duas ativações e uma duração novas).

#### Cenários de validação

Pico 30, trava cumprida e nenhum outro modificador.

1. `GET /catalog/classes` → as seis com `description` igual à tabela e `effects` não vazio.
2. Rastreador move → status com +10 de Precisão e +4 de Celeridade. Mover de novo → um status só. Fim do combate ou da vez → o status some.
3. Metamorfo em zona Urbana → +20 de Precisão antes do Pico; ao mover para uma Florestal, a Precisão volta e a Esquiva ganha +10. Vale dentro e fora de combate, com parcela em `modifierBreakdown`.
4. Xamã com 10 de Vigor entra em zona Florestal → 15. Zona Urbana → sem mudança. Habilidade Espiritual de 20 de Vigor → 16.
5. Guardião em combate numa zona Florestal → +3 de Defesa para ele e os aliados. Zona Urbana, ou fora de combate → sem mudança.
6. Trovador usa Recuperar → 4 de Vigor a mais para ele e para cada aliado na mesma zona, até o Pico. Aliado em outra zona → sem mudança.
7. Zona com efeito negativo de entrada: um jogador comum sofre o efeito; o Explorador, não. Efeito positivo vale para os dois.
8. Trava não cumprida em qualquer das seis → valores sem o efeito.
9. Salvar no Editor um item com um dos três formatos novos → `400 CONTENT_INVALID`.

### Aditivo FEAT-60 — Lote 6: Sacerdote, Farmacêutico, Bombardeiro, Naturalista, Construtor, Inventor, Engenhoqueiro e Ladrão — `validado`

README 8.8 e B.39 (AM18 a AM20); SPEC-BACKEND REQ-387 a REQ-396. **Altera** `Activation`, `Trigger` e `EffectLimit` (FEAT-11), `PlayerState`, a ação `prepare`/`activate` e o conteúdo da FEAT-39. Sem rota nem código de erro novo. **Sem validação do frontend.** **Ordem de entrega:** o frontend precisa aceitar os formatos novos antes de eles entrarem no conteúdo.

#### Formato

```ts
// Trigger ganha:
  | { kind: 'onCombatWon' }

// Activation ganha:
  | { kind: 'healingBonus'; percent: number }                     // ≥ 1
  | { kind: 'consumableBonus'; tags: string[]; percent: number; modifiers: boolean; allies: boolean }
  | { kind: 'damageConsumableBonus'; percent: number; allEnemies: boolean }
  | { kind: 'refinedEquipmentBonus'; modifier: Modifier; amount: number; slots: EquipmentSlot[]; max: number }
  | { kind: 'craftMaterialDiscount'; amount: number }             // só especialização
  | { kind: 'extraScavenge'; count: 1 }                           // só especialização, com limit
  | { kind: 'freeScavenge' }                                      // só especialização, com limit
  | { kind: 'marketPriceModifier'; buyPercent: number; sellPercent: number } // só especialização
  | { kind: 'rollGold'; minimum: number; amount: number }         // só com onCombatWon

// EffectLimit.per ganha 'turn' (a vez do jogador):
interface EffectLimit { uses: number; per: 'combatTurn' | 'combat' | 'turn' }
```

```ts
// prepare/activate: quem recebe o efeito. Ausente = quem usa.
interface PrepareActivate { /* … */ targetMemberId?: string }

interface ActivatableEffect { /* … */ allyTargetIds: string[] } // [] = só em si

interface PlayerState {
  /** O próximo Vasculhar desta vez não gasta ponto de ação. */
  freeScavenge: boolean
  lastScavenge: { /* … */ extra: { cardId: string; delivery: 'inventory' | 'mountInventory' | 'pending' | 'left' | 'none' | 'returned' } | null } | null
}

interface MarketView { /* … */ priceModifiers: { buyPercent: number; sellPercent: number } }

// CombatUpdate ganha:
  | { type: 'combatGoldRolled'; combatId: string; memberId: string; text: string; roll: number; minimum: number; gold: number }
```

- **`healingBonus`** soma ao `heal` de tudo que o dono causa (README B.39, AM19), em si ou em aliado.
- **`consumableBonus`** vale nos consumíveis com alguma das `tags`, sem diferenciar maiúsculas. Aumenta `heal` e `restoreVigor`; com `modifiers: true`, também os valores positivos de `modifierFlat`. Compra de cartas, resistência e remoção de debuffs não mudam.
- **Arredondamento:** `⌊valor × (100 + soma dos percentuais) / 100⌋`. O texto do efeito não muda; o que aconteceu vem na vida, no Vigor e nos avisos.
- **`allies: true`, fora de combate:** `allyTargetIds` lista os outros membros de pé na mesma zona, e `activate` aceita `targetMemberId` (um deles ou o próprio). Quem usa paga; o alvo recebe o efeito e o status. Alvo fora da lista → `409 ACTION_NOT_ALLOWED` com `reason: 'targetUnavailable'`. Num evento, só em si.
- **`allies: true`, em combate:** a opção em `combat.effects` traz em `targetIds` o próprio jogador e os aliados de pé do combate, e `activateCombatEffect` pede `targetId`. Sem aliado de pé, `targetIds: []`, como hoje.
- **`damageConsumableBonus`** aumenta `effectDamage` dos consumíveis. Com `allEnemies: true`, o efeito inteiro atinge todos os inimigos vivos: `targetIds: []` e sem `targetId` na ação.
- **`refinedEquipmentBonus`** soma `amount` por equipamento em uso que funciona, está num dos `slots` e tem refino 1 ou mais, até `max`. Parcela da especialização em `modifierBreakdown`.
- **`craftMaterialDiscount`** reduz cada material de `recipes[].materials` na oferta e no custo, com mínimo 1. Refinar e encantar não mudam.
- **`extraScavenge`**: README B.39, AM20. A carta segue as regras de espaço do Vasculhar. Sem espaço, abre a escolha de recompensa; se a carta procurada já abriu uma, volta ao fundo do deck (`delivery: 'returned'`).
- **`freeScavenge`**: `scavenge` entra em `availableActions` mesmo com 0 pontos.
- **`marketPriceModifier`** muda os preços prontos de `market`: compra `⌈preço × (100 + buyPercent) / 100⌉` (estoque, booster, vitrine, serviços e Estábulo) e venda `⌊preço × (100 + sellPercent) / 100⌋`.
- **`onCombatWon` + `rollGold`**: cada dono de pé rola o próprio D20 na vitória. `gold` é o que entrou na bolsa.

#### Conteúdo

Textos em CONTEUDO-CLASSES v1.8. A gravação fica para o fim dos lotes.

| Especialização | `description` |
|---|---|
| `priest` | Suas curas são 30% mais fortes. Recuperar não conta. |
| `pharmacist` | Suas Poções, Elixires, Unguentos, Infusões e Antídotos são 50% mais fortes e podem ser usados em um aliado na mesma zona. |
| `bomber` | Seus consumíveis de dano são 50% mais fortes e atingem todos os inimigos. |
| `naturalist` | Uma vez por vez, Vasculhar dá mais 1 carta. Seus consumíveis de Erva ou Planta curam e restauram 50% mais. |
| `builder` | Ganhe +1 de Defesa por armadura ou escudo refinado em uso, até +5. |
| `inventor` | Criar gasta 1 a menos de cada material, com mínimo de 1. |
| `gadgeteer` | Uma vez por vez, use Vasculhar sem gastar ponto de ação. |
| `thief` | Pague 15% menos no mercado. Ao vencer um combate, role um D20: com 15 ou mais, ganhe 10 de ouro. |

#### Telas a conferir no frontend

Escolha do aliado ao usar um consumível, dentro e fora de combate; bomba sem escolha de alvo; Vasculhar sem custo e carta extra no resultado; preços do mercado; materiais do Criar; aviso da rolagem do Ladrão; ficha do Construtor; formulário de efeitos do Editor.

#### Cenários de validação

Pico 30, trava cumprida e nenhum outro modificador.

1. `GET /catalog/classes` → as oito com `description` igual à tabela e `effects` não vazio.
2. Sacerdote com 10 de vida usa um consumível que cura 5 → 16. Recuperar → a mesma cura de quem não é Sacerdote.
3. Farmacêutico usa uma Poção que cura 5 num aliado da mesma zona com 10 de vida → 17. Aliado em outra zona → fora de `allyTargetIds` e `409` com `targetUnavailable`. Em combate, `targetIds` traz os dois.
4. Bombardeiro usa um consumível de 10 de dano contra dois inimigos sem elemento → 15 em cada um.
5. Naturalista vasculha → `lastScavenge.extra` com a carta do topo. De novo na mesma vez → `extra: null`. Erva que cura 3 → 4.
6. Construtor com armadura e escudo refinados → +2 de Defesa, com parcela em `modifierBreakdown`.
7. Inventor com uma receita de 3 e 2 materiais → pede e gasta 2 e 1. Material de quantidade 1 → continua 1.
8. Engenhoqueiro → `freeScavenge: true`; o primeiro Vasculhar da vez não muda `actionPoints`, o segundo gasta 1.
9. Ladrão no mercado → item de 14 custa 12; a venda não muda. Vitória → `combatGoldRolled`, com `gold: 10` se `roll` ≥ 15 e 0 se não.
10. Trava não cumprida em qualquer das oito → valores sem o efeito.
11. Salvar no Editor um item com um dos formatos novos → `400 CONTENT_INVALID`.

## 4. Códigos de erro

| Código | Quando acontece | FEAT |
|---|---|---|
| `ACTION_IDEMPOTENCY_CONFLICT` | Chave de ação já usada com outro corpo (409, proposta). | FEAT-20 |
| `ACTION_ADVANCE_PENDING` | Outra ação aguarda a conclusão do avanço da IA (409, proposta). | FEAT-20 |
| `NOT_FOUND` | Rota ou recurso inexistente. | FEAT-01 |
| `INTERNAL_ERROR` | Falha inesperada no servidor (5xx). | FEAT-01 |
| `LAB_CONFIG_INVALID` | Ajuste do laboratório inválido (400); `details.fields` diz cada chave e o motivo. | FEAT-03 |
| `CATALOG_QUERY_INVALID` | Filtro do catálogo inválido (400), ex.: `type` desconhecido. | FEAT-04 |
| `COLLECTION_NOT_FOUND` | Coleção inexistente no catálogo (404). | FEAT-04 |
| `CARD_NOT_FOUND` | Carta inexistente no catálogo (404). | FEAT-04 |
| `ABILITY_NOT_FOUND` | Habilidade inexistente na lista global (404). | FEAT-43 |
| `PARTY_INVALID` | Dados de criação do grupo inválidos (400); `details.fields` diz cada campo e o motivo. | FEAT-05 |
| `PARTY_NOT_FOUND` | Grupo (save) inexistente ou abandonado (404). | FEAT-05 |
| `PARTY_QUERY_INVALID` | Filtro, ordem ou paginação inválidos em `GET /parties` (400); `details.fields` diz cada parâmetro e o motivo. | FEAT-05 (aditivo de saves paginados) |
| `PARTY_SESSION_NOT_ACTIVE` | Encerrar sessão ou fazer uma ação (FEAT-07) num grupo sem sessão em andamento (409). | FEAT-05 |
| `CONTENT_INVALID` | Coleção, carta, filtro ou arquivo de importação inválido (400); `details.fields` traz o caminho e o texto pronto de cada problema. | FEAT-31 |
| `CONTENT_ID_TAKEN` | Identificador de coleção ou carta já usado (409); `details.fields` como em `CONTENT_INVALID`. | FEAT-31 |
| `CONTENT_IN_USE` | Excluir ou substituir conteúdo usado por algum save (409). | FEAT-31 |
| `CONTENT_LOCKED` | Mudar o identificador de uma carta publicada (409). | FEAT-31 |
| `DIMENSION_INVALID` | Não há Carta de Dimensão publicada, a composição da dimensão falhou (README 3.5) ou o gerador passou do limite de tentativas, ao criar um grupo (409: o conteúdo publicado no servidor não permite preparar a partida); `details` com `dimensionCardId` e `problems`. Erro de conteúdo, para o designer. | FEAT-06 |
| `CLASS_NOT_FOUND` | Classe inexistente no editor (404). | FEAT-06 |
| `CONTENT_REFERENCED` | Excluir ou renomear uma carta de atributo que está no deck pré-pronto de uma classe (409), ou (FEAT-32) uma carta citada no `rewardDecks` de uma Carta de Dimensão. | FEAT-06 |
| `ACTION_INVALID` | Intenção malformada (400): corpo, `type` ou campos inválidos, zona fora do mapa ou `Idempotency-Key` inválido nas rotas com chave; `details.fields` diz cada campo e o motivo. | FEAT-07, FEAT-20, FEAT-21 |
| `ACTION_NOT_ALLOWED` | Intenção bem formada recusada pela regra (409), ex.: zona sem travessia com a atual, sem pontos de ação (FEAT-08), build irregular ou pasta cheia (FEAT-09); `details.reason`. | FEAT-07 |
| `LAB_GRANT_INVALID` | Doação do laboratório malformada ou de carta que não se doa (400); `details.fields`. | FEAT-10 |
| `MEMBER_NOT_FOUND` | Membro inexistente no grupo (404). | FEAT-10 |
| `PARTY_FROZEN` | Save congelado: a dimensão foi concluída e a próxima ainda não foi lançada (409, ao abrir a sessão). | FEAT-19 |
| `AI_SIMULATION_INVALID` | Pedido de simulação do laboratório malformado (400); `details.fields` diz cada campo e o motivo. | FEAT-24 |
| `LAB_GRANT_NO_SPACE` | A doação não cabe no inventário ou na pasta (409); `details.reason`. Nada muda. | FEAT-10 |
| `ASSET_INVALID` | Upload sem arquivo ou de tipo não aceito (400; só PNG, JPEG e WebP). | FEAT-35 |
| `ASSET_TOO_LARGE` | Upload acima de 2 MB (413). | FEAT-35 |
| `ASSET_NOT_FOUND` | Imagem inexistente (404). | FEAT-35 |
| `AVATAR_NOT_FOUND` | Avatar inexistente no editor (404). | FEAT-35 |
| `IMPORT_TOO_LARGE` | Corpo do import acima de 50 MB (413). Nada é gravado. | FEAT-35 |
| `BUILD_INVALID` | Corpo de `build-check` malformado (400). | FEAT-39 |
| `PREFERENCES_INVALID` | Preferência com forma ou id inválido (400). | FEAT-39 |
| `PLAY_TIME_INVALID` | Aviso de tempo da partida malformado (400); `details.fields` diz o campo e o motivo. | FEAT-48 |

### Aditivo FEAT-13 / FEAT-20 — Nocaute encerra buffs temporários e desfechos opcionais no combate — `validado`

Decisão do autor de 2026-12-16 (README B.26, AA1 e AA2).

**Nocaute (README 20.2, item 4).** Todo nocaute do jogador, de qualquer origem (combate solo ou em grupo, `loseLife` de evento, zona ou missão, pagamento fatal), remove de `PlayerState.statuses` as entradas com `mark: 'buff'`. Isso acontece depois dos passos de `badOutcome` (quando houver) e antes da perda de Pico. Ficam as entradas com `mark: 'debuff'`, inclusive as criadas pela própria `badOutcome`. Passivos de equipamento em uso (`whileSourceActive`), efeitos de classe e de especialização, efeitos de zona e de dimensão e estados de regra não estão em `statuses` e não mudam. `effectiveModifiers` volta já recalculado. Nenhum campo novo: `lastKnockout` e `CombatResult` não mudam de forma. No combate em grupo, a remoção acontece no respawn de cada nocauteado, inclusive quando o grupo vence.

**Desfechos opcionais no combate (README 14.1).** Em `CombatEventCard`, `goodOutcome` e `badOutcome` continuam presentes. Um desfecho com `text: ""` e sem passos (`steps: []` ou sem a chave) significa **sem desfecho**: vencer só encerra o combate; o nocaute aplica só a regra de 20.2. O backend aceita essa forma ao criar, editar, publicar e importar cartas de combate. `text` vazio com passos (`steps` não vazio) continua `CONTENT_INVALID`, com o caminho `goodOutcome.text` ou `badOutcome.text`. `RandomEventCard` não muda: os dois desfechos continuam com `text` não vazio. O frontend não mostra o bloco de um desfecho vazio.

**Conteúdo.** As coisas ruins de evento de combate deixam de usar `removeBuffs`: nos desfechos com outros passos, o passo sai; nos desfechos só com ele, o desfecho fica vazio. `removeBuffs` continua válido nos demais lugares.

| Cenário | Resultado esperado |
| --- | --- |
| Jogador com um status `buff` (Tônico de Força, `forOwnTurns` 2) e um status `debuff`, nocauteado num combate cuja `badOutcome` aplica outro `debuff` | Depois do respawn, `statuses` tem só os dois debuffs; `effectiveModifiers` sem o +3 de Ataque |
| Jogador com a Armadura do Guardião em uso (passivo +20% de Defesa) e um status `buff`, nocauteado por `loseLife` de evento aleatório | O status `buff` sai; o +20% de Defesa continua em `effectiveModifiers` |
| Combate em grupo vencido com um membro nocauteado que tinha um `buff` | No respawn, o `buff` do nocauteado sai; os membros de pé mantêm os seus |
| Carta de combate com `badOutcome: { "text": "", "steps": [] }` criada, publicada e importada; jogador nocauteado nela | Aceita; nocaute sem passos de coisa ruim, com perda de buffs e de Pico normais |
| Carta de combate com `goodOutcome: { "text": "", "steps": [] }`; jogador vence | Aceita; combate encerra sem ouro, recompensa nem passos |
| Carta de combate com `badOutcome: { "text": "", "steps": [<passo válido>] }` | `400 CONTENT_INVALID` com `path` `badOutcome.text` |
| Evento aleatório com `badOutcome.text` vazio | `400 CONTENT_INVALID`, como hoje |

### Aditivo FEAT-11 — Efeitos ativáveis das cartas da mão — `validado`

Pedido do frontend para o REQ-297 e a T-315 (SPEC-FRONTEND D-163): destacar as cartas da mão que o jogador pode usar agora. Decisão do autor de 2026-12-22: nenhum campo nem intenção nova; a lista pronta `activatableEffects` passa a incluir os efeitos ativáveis das cartas de atributo **Aprimoradas** que estão em `hand` (README 4.3: cada carta diz o próprio gatilho). Pelo README 19.3, fora disso as cartas da mão só pagam custos e não aparecem na lista.

**Altera:** `ActivatableEffect.source` e a ordem de `PlayerState.activatableEffects`. Aditivo: estados sem cartas Aprimoradas ativáveis na mão não mudam.

```ts
interface ActivatableEffect {
  cardId: string
  effectIndex: number
  /** 'hand' (este aditivo): efeito de uma carta de atributo Aprimorada que está em `hand`. */
  source: 'inventory' | 'equipment' | 'hand'
  handPayment: { count: number; text: string } | null
}
```

- **Ordem:** inventário, equipamentos em uso (como hoje) e, por último, a mão, na ordem de `hand`. Uma entrada por par (`cardId`, `effectIndex`), mesmo com várias cópias da carta na mão.
- **O que o backend confere** é o mesmo dos outros itens (posse, Pico, efeito ativável e executado, custo que cabe). Quando o próprio custo pede cartas da mão, a cópia ativada não conta como pagamento disponível.
- **Quais efeitos (v1.130, BE):** os mesmos critérios da FEAT-11 (README 13, tabela): efeito sem gatilho e com custo, com custo, ativação e duração já executados. Efeito com gatilho (ex.: "ao ser paga", "enquanto estiver na mão") ou passivo (sem custo) nunca entra.
- **Intenção:** a existente, `{ "type": "prepare", "operation": "activate", "cardId", "effectIndex", "payment"? }`. Com a carta em `hand` e o par na lista, o backend ativa a partir da mão. **Destino (v1.130, decisão do autor de 2026-12-22):** ao ativar, uma cópia da carta sai da mão e vai à pilha de descarte de atributos (README 6.5), depois de pagos os custos. A cópia ativada não serve de pagamento de mão do próprio custo; outras cópias da mesma carta podem servir. Repetível enquanto houver cópias na mão. Restrições de pagamento (aditivo FEAT-11 / FEAT-37) valem só para as cartas usadas no pagamento, não para a cópia ativada. Nenhum motivo de recusa novo: fora da lista, as recusas de hoje (`notActivatable`, `notActivatableYet`, `effectNotFound`, `paymentInvalid` e `notOwned` quando a carta não está no inventário, no equipamento nem na mão).
- `prepare` entra em `availableActions` também quando a lista só tem itens da mão (regra de hoje, sem mudança).

| Cenário | Resultado esperado |
| --- | --- |
| Membro da vez com uma carta Aprimorada `H` na mão cujo efeito 0 é ativável e sem custo de mão; inventário e equipamento sem efeitos ativáveis | `activatableEffects = [{ "cardId": H, "effectIndex": 0, "source": "hand", "handPayment": null }]` e `prepare` em `availableActions` |
| O mesmo, com `P` ×2 doado no inventário (FEAT-11) | `activatableEffects` = o item de `P` (`source: "inventory"`) e depois o de `H` (`source: "hand"`) |
| Duas cópias de `H` na mão | Uma única entrada `{ H, 0, "hand" }` |
| `activate` `H` 0 (uma cópia de `H` na mão) | `200`: o efeito acontece; `H` sai da `hand`; `attributeDiscardPileCount` +1; `H` sai de `activatableEffects` |
| `H` com custo "descarte 1 carta qualquer" e uma única carta (`H`) na mão | `H` não aparece em `activatableEffects`; `activate` `H` 0 com `"payment": { "handCards": [H] }` → `409` `{ "reason": "paymentInvalid", "cardId": H }` |
| O mesmo, com duas cópias de `H` na mão | `H` aparece; `activate` com `handCards: [H]` → `200`, as duas cópias vão ao descarte (`attributeDiscardPileCount` +2) |
| Carta Básica (sem efeito) na mão | Não aparece em `activatableEffects` |
| `H` com efeito cujo gatilho não é ativável pelo jogador (ex.: "enquanto estiver na mão") | Não aparece; `activate` `H` 0 → `409` `{ "reason": "notActivatable" }` |
| Jogador que não é o membro da vez | `activatableEffects: []` (como hoje) |

## 5. Histórico

| Versão | Data | Lado | Mudança |
|---|---|---|---|
| 0.1 | 2026-11-13 | FE | Versão inicial: convenções (§1) e glossário (§2) propostos. Aguarda confirmação do backend. |
| 0.2 | 2026-11-13 | BE | §1 e §2 confirmados sem mudanças → `acordado` (FEAT-00 do backend). |
| 0.3 | 2026-11-14 | FE | FEAT-01 proposta: `GET /health` (`status` + `contractVersion`, §1.5) e código de erro `NOT_FOUND` (§4). |
| 0.4 | 2026-11-14 | FE | FEAT-01 `acordado` com as mudanças pedidas pelo BE: `INTERNAL_ERROR` para 5xx (§1.4/§4) e cenário do `/health` sem versão fixa. |
| 0.5 | 2026-11-14 | BE | FEAT-01 `implementado (BE)`: `GET /health`, `NOT_FOUND` e `INTERNAL_ERROR` entregues e cobertos por e2e. Sem mudança de formato. CORS libera a origem `http://localhost:5173` por padrão (configurável no backend). |
| 0.6 | 2026-11-14 | BE | FEAT-03 proposta: `GET`/`PATCH /lab/config`, `POST /lab/config/reset`, tipo `LabConfig`, glossário §2.6 e código `LAB_CONFIG_INVALID` (§4). |
| 0.7 | 2026-11-14 | FE | FEAT-03 `acordado` sem mudanças: padrões conferidos com o Apêndice A; erro no formato da §1.4; limites e padrões vêm prontos do backend, o frontend só os exibe e monta o texto a partir de `reason`. |
| 0.8 | 2026-11-14 | BE | FEAT-03 `implementado (BE)`: `GET`/`PATCH /lab/config` e `POST /lab/config/reset` entregues e cobertos por e2e, sem mudança de formato. Rotas existem só com `LAB_ENABLED=true` (ligado no Compose de dev); desligado, `404` `NOT_FOUND`. JSON malformado no `PATCH` → `LAB_CONFIG_INVALID` com `invalidBody`. Ajustes ficam salvos no banco. |
| 0.9 | 2026-11-14 | FE | FEAT-03 `validado`: os 6 cenários rodaram contra o backend real (`http://localhost:3333`) e passaram. Também passaram o JSON malformado (`invalidBody`), o `/health` com `0.8`, o CORS para `http://localhost:5173` e os e2e da área `lab` com o MSW desligado. Sem mudança de formato. |
| 0.10 | 2026-11-14 | BE | FEAT-04 proposta: `GET /catalog/collections`, `GET /catalog/collections/:collectionId/cards` (`?type=`), `GET /catalog/cards/:cardId`; tipos `CollectionSummary` e `Card` (6 variantes por `type`); textos de regra como `RuleText` até a FEAT-11; glossário §2.7; códigos `CATALOG_QUERY_INVALID`, `COLLECTION_NOT_FOUND`, `CARD_NOT_FOUND` (§4). |
| 0.11 | 2026-11-14 | FE | FEAT-04 `acordado` sem mudanças: os 6 `type` cobrem os tipos planejados no frontend (evento aleatório e de combate separados); textos de regra como `RuleText` batem com a decisão do frontend de só exibir texto pronto até a FEAT-11; ofertas de serviço das zonas ficam para as FEATs dos serviços. |
| 0.12 | 2026-11-14 | BE | FEAT-04 `implementado (BE)`: `GET /catalog/collections`, `GET /catalog/collections/:collectionId/cards` (`?type=`) e `GET /catalog/cards/:cardId` entregues e cobertos por e2e, sem mudança de formato. `?type=` vazio ou repetido também → `CATALOG_QUERY_INVALID`. A ordem das chaves no JSON da carta não é garantida (compare por campo). Catálogo lido de `CONTENT_DIR` no boot; os cenários usam a coleção `fixture` (`CONTENT_DIR=test/fixtures/content`). |
| 0.13 | 2026-11-14 | BE | FEAT-05 proposta: `POST`/`GET /parties`, `GET`/`DELETE /parties/:partyId`, `POST /parties/:partyId/session` e `/session/end`; tipos `CreatePartyRequest`, `Party`, `PartyMember`, `PartySummary`, `PartyStatus`; glossário §2.8; códigos `PARTY_INVALID`, `PARTY_NOT_FOUND`, `PARTY_SESSION_NOT_ACTIVE` (§4). Lista de saves global até a FEAT-25. |
| 0.14 | 2026-11-14 | FE | FEAT-05 `acordado` sem mudanças. O FE usa os limites de `CreatePartyRequest` (40 e 24 caracteres) como texto de UI dos erros `tooLong`. |
| 0.15 | 2026-11-14 | FE | FEAT-04 `validado`: os 7 cenários rodaram contra o backend real (`http://localhost:3333`, `CONTENT_DIR=test/fixtures/content`) e passaram; as 6 cartas reais passam no schema do frontend. Também passaram o CORS para `http://localhost:5173` e os e2e da área `lab` com o MSW desligado. As fixtures do MSW passaram a ser cópia exata das cartas do backend. Sem mudança de formato. |
| 0.16 | 2026-11-15 | BE | FEAT-05 `implementado (BE)`: `POST`/`GET /parties`, `GET`/`DELETE /parties/:partyId`, `POST /parties/:partyId/session` e `/session/end` entregues e cobertos por e2e (os 7 cenários), sem mudança de formato. Saves gravados no banco; ids são uuid (id que não é uuid → `404` `PARTY_NOT_FOUND`). JSON malformado no `POST /parties` → `PARTY_INVALID` com `invalidBody`. O cenário `minPlayers = 2` usa `PATCH /lab/config` (precisa de `LAB_ENABLED=true`). |
| 0.17 | 2026-11-15 | FE | FEAT-05 `validado`: os 7 cenários passaram com `curl` contra o backend real, e as telas `/`, `/novo` e `/grupo/:partyId` passaram com o MSW desligado (criar, erros por campo, `belowMinPlayers`, sessão, encerrar, continuar, abandonar, `404`). Sem mudança de formato. |
| 0.18 | 2026-11-15 | FE | FEAT-31 proposta (editor de conteúdo, README B.19 T1): rotas `/lab/content/*` (coleções, cartas, publicar, duplicar, validar como dimensão, exportar, importar); tipos `ContentStatus`, `CollectionInput`, `CollectionPatch`, `EditorCollectionSummary`, `EditorCollection`, `CardInput`, `EditorCard`, `EditorCardSummary`, `DimensionValidation`, `CollectionExport`, `ImportResult`, `ContentInvalidDetails`; glossário §2.9; códigos `CONTENT_INVALID`, `CONTENT_ID_TAKEN`, `CONTENT_IN_USE`, `CONTENT_LOCKED` (§4). Muda o comportamento do catálogo da FEAT-04 (só cartas `published`), sem mudar o formato. |
| 0.19 | 2026-11-15 | BE | FEAT-06 proposta: `GET /catalog/classes` (`ClassDefinition`); `POST /parties` com `playerClass` e o grupo já preparado (`Party.dimension`, `Party.turnOrder`, `PartyMember.player`); `DimensionCard`; `ZoneCard.arrowLayout`; 11 chaves novas em `GameConfigValues`; `PartyInvalidDetails` com `playerClass`/`unknownClass`; classes no editor (`/lab/content/.../classes`, `ClassInput`, `EditorClass`, `EditorClassSummary`; classes em `CollectionExport` e `ImportResult`); cenário de `CONTENT_IN_USE`; códigos `DIMENSION_INVALID`, `CLASS_NOT_FOUND`, `CONTENT_REFERENCED` (§4); glossário §2.10. Altera tipos e cenários das FEAT-03, 04 e 05 (`validado`) e da FEAT-31 (`proposto (FE)`). Mescla com a v0.18 do FE (FEAT-31), editada em paralelo. |
| 0.20 | 2026-11-15 | BE | FEAT-06 (`proposto (BE)`) com os dois pedidos do FE aceitos: (1) `CollectionExport.classes` e `ImportResult.classCount` definidos uma vez só, na seção FEAT-31 (a FEAT-06 só os preenche); (2) `DIMENSION_INVALID` responde `409` em vez de `500` (conflito com o conteúdo publicado, não falha do servidor; `422` recusado porque o corpo do pedido está correto). |
| 0.21 | 2026-11-15 | FE | FEAT-06 `acordado` sem mudanças além das da v0.20. O FE vai alinhar as seções `validado` afetadas (FEAT-03, 04, 05) e a FEAT-31 em tarefas próprias, planejadas com `/mudar-spec`. FEAT-31 continua `proposto (FE)`, aguardando o backend. |
| 0.22 | 2026-11-15 | BE | FEAT-31 `acordado` sem mudanças de formato. Esclarecimentos: até a FEAT-06, o export traz `classes: []` e o import `classCount: 0` (os cenários os omitem; compare por campo); o `id` de coleção e o `slug` seguem `kebab-case` (sem hífen no início, no fim ou repetido), com a mesma mensagem do cenário; os cenários da FEAT-31 valem para a `fixture` de 6 cartas, e a seção FEAT-06 diz como mudam depois dela. |
| 0.23 | 2026-11-16 | BE | FEAT-31 `implementado (BE)` (SPEC-BACKEND T-19 a T-21): e2e de cada cenário em `src/infra/http/controllers/*/index.controller.e2e-spec.ts` e conferidos com `curl` contra o backend real. Sem mudança de formato: textos exatos de REQ-47 no cenário de `validate-dimension`; textos fixos novos de `fields[].message` (JSON malformado, `status` desconhecido, parâmetro repetido, `replace` inválido); citação "spec D-38" corrigida para "spec D-49". |
| 0.24 | 2026-11-16 | FE | FEAT-31 `validado` sem mudança de formato: 17 de 18 cenários com chamadas HTTP contra o backend real (29 conferências; o de laboratório desligado não foi rodado, pede reiniciar o backend) e as telas do editor (validar, exportar, importar, coleções e cartas) com o MSW desligado. |
| 0.25 | 2026-11-17 | BE | FEAT-06 `implementado (BE)` (SPEC-BACKEND T-14 a T-18): sem mudança de formato; textos de `problems` e do motivo `starterDeckCardNotPublished` incluídos; esclarecido `CONTENT_REFERENCED` na exclusão e no import com `replace` da coleção (carta referenciada por classe de outra coleção). |
| 0.26 | 2026-11-17 | FE | FEAT-06 `validado` sem mudança de formato: 26 conferências dos 12 cenários com chamadas HTTP contra o backend real (`http://localhost:3333`, `fixture`); só "apagar `fixture.stone-bend` → `204`" ficou de fora, porque um save anterior do autor usa o mapa (o `409` seria o correto). Telas "Novo jogo", grupo preparado e classes do editor com o MSW desligado. As fixtures do MSW passaram a ser cópia exata do conteúdo de teste do backend. |
| 0.27 | 2026-11-17 | BE | FEAT-07 proposta: `POST /parties/:partyId/actions` (rota única de ações) com `PartyAction` = `MoveAction`; `PlayerState.moveTargets` (altera a FEAT-06); `ActionInvalidDetails`, `ActionNotAllowedDetails`; códigos `ACTION_INVALID` (400) e `ACTION_NOT_ALLOWED` (409) (§4); `PARTY_SESSION_NOT_ACTIVE` vale também para ações; glossário §2.11. Até a FEAT-08, mover não gasta ponto de ação. |
| 0.28 | 2026-11-17 | FE | FEAT-07 `acordado` sem mudanças: os destinos vêm prontos em `moveTargets` (o frontend não calcula travessias); a rota única de ações e a união `PartyAction` cobrem as próximas intenções. O FE alinha `PlayerState` (schema e fixtures do MSW) na tarefa da FEAT-07. |
| 0.29 | 2026-11-17 | BE | FEAT-07 `implementado (BE)`: `POST /parties/:partyId/actions` e `PlayerState.moveTargets` implementados; cenários cobertos pelos e2e de `take-party-action`. Sem mudança de tipos ou textos. |
| 0.30 | 2026-11-17 | FE | FEAT-07 `validado` sem mudança de formato: os 7 cenários com chamadas HTTP contra o backend real (`http://localhost:3333`, `contractVersion` 0.29) e a tela do grupo (mapa, Movimentar ida e volta, zona sem travessia sem botão, sessão encerrada) com o MSW desligado. O backend estava com o conteúdo `base`, não a `fixture`: os cenários com `fixture.gray-harbor` rodaram com a cidade inicial real (`base.harbor-town`); as invariantes são as mesmas. |
| 0.31 | 2026-11-17 | BE | FEAT-08 proposta: `Party.turn` (`PartyTurn`: `round`, `memberId`, `actionPoints`) e `PlayerState.availableActions` (alteram FEAT-05/06); `PartyAction` ganha `EndTurnAction` (`{ type: "endTurn" }`) na rota de ações; `move` gasta 1 ponto de ação; `ActionNotAllowedDetails.reason` ganha `noActionPoints` (altera FEAT-07, cuja nota "Até a FEAT-08" sai); glossário §2.12. Saves anteriores continuam (lidos na rodada 1). Sem rota nem código de erro novos. |
| 0.32 | 2026-11-17 | FE | FEAT-08 `acordado` sem mudanças: pontos restantes, vez e ações disponíveis chegam prontos (`turn`, `availableActions`); o frontend só exibe e envia `endTurn`. O FE alinha schemas e fixtures do MSW (`Party.turn`, `availableActions`) nas tarefas da FEAT-08. |
| 0.33 | 2026-11-17 | BE | FEAT-08 `implementado (BE)`: `Party.turn`, `PlayerState.availableActions`, `endTurn` e `noActionPoints` implementados; os 8 cenários cobertos pelos e2e de `take-party-action` (REQ-54 a REQ-59) e `create-party`. Saves anteriores são lidos na rodada 1 e regravados no formato novo. Sem mudança de tipos ou textos. |
| 0.34 | 2026-11-17 | FE | FEAT-08 `validado` sem mudança de formato: os 8 cenários com chamadas HTTP contra o backend real (`http://localhost:3333`, `contractVersion` 0.33) e a tela do grupo (pontos 3→0, aviso sem pontos e botão Movimentar ausente, Encerrar a vez → rodada 2 com 3 pontos) com o MSW desligado. Backend com o conteúdo `base`: `H` = `base.harbor-town`, `A` = `base.misty-forest`; as invariantes são as mesmas. |
| 0.35 | 2026-11-17 | BE | FEAT-09 proposta (`proposto (BE)`): `PlayerState.build`, `buildSize`, `tcgFolder`, `tcgFolderCapacity` (altera FEAT-06); `PartyAction` ganha `RecoverAction` e `AdjustDeckAction` (build nova inteira); `availableActions` ganha `recover`/`adjustDeck`; motivos novos em `ActionInvalidDetails` (`unknownOption`, `notArray`, `invalidItem`, `notPositiveInteger`, `duplicateCard`) e `ActionNotAllowedDetails` (`notOwned`, `copyLimitExceeded`, `buildBelowMinimum`, `tcgFolderFull`, campo `cardId`); 5 chaves novas em `GameConfigValues` (altera FEAT-03); limite de cópias ao publicar classe (altera FEAT-06/31); glossário §2.13. Sem rota nem código de erro novos. |
| 0.36 | 2026-11-17 | FE | FEAT-09 `acordado` sem mudanças: build, pasta, opções do Recuperar, ações disponíveis e os motivos de recusa chegam prontos; o frontend só exibe e envia a build inteira (não confere cópias, trava nem capacidade). O FE alinha os schemas (`PlayerState`, `availableActions`, `GameConfigValues`, motivos de erro) e as fixtures do MSW nas tarefas da FEAT-09. |
| 0.37 | 2026-11-17 | BE | FEAT-09 `implementado (BE)`: `PlayerState.build`, `buildSize`, `tcgFolder`, `tcgFolderCapacity`, `recover`, `adjustDeck`, os motivos novos e as 5 chaves de `GameConfigValues` implementados; os cenários cobertos pelos e2e de `take-party-action` (`index.deck.controller.e2e-spec.ts`, REQ-60 a REQ-68), `create-party` e `get-lab-config`. Saves anteriores são lidos com a pasta vazia e as chaves novas nos padrões, e regravados no formato novo. Sem mudança de tipos ou textos. |
| 0.38 | 2026-11-17 | FE | FEAT-09 `validado`: os 10 cenários (15 conferências) passaram contra o backend real (`http://localhost:3333`, conteúdo `base`: a build pré-pronta do guerreiro tem 9 cartas somando 60, então `S` 29/31 virou Força − 1/+ 1 e o `notOwned` de carta a mais virou Resistência + 1; invariantes iguais). A tela do grupo com o MSW desligado passou: Recuperar, "Ajustar deck" com as 9 linhas, `buildBelowMinimum`, `notOwned`, `200` "Build salva: 60 cartas." e, com 0 pontos, sem Recuperar nem "Ajustar deck". Sem mudança de formato. |
| 0.39 | 2026-11-17 | BE | FEAT-10 proposta (`proposto (BE)`): `PlayerState.inventory` (`InventorySlot`), `inventoryCapacity`, `equipment`, `purseCapacity`, `effectiveModifiers` (altera FEAT-06); `PartyAction` ganha `PrepareAction` (`equip`/`unequip`, gratuita); `availableActions` ganha `prepare` (ordem nova); motivos novos em `ActionInvalidDetails` (`unknownOperation`, `unknownSlot`) e `ActionNotAllowedDetails` (`notInInventory`, `notEquipment`, `peakRequirementNotMet`, `classRestricted`, `shieldBlocked`, `inventoryFull`, `slotEmpty`); `inventoryCapacity` e `purseCapacity` em `GameConfigValues` (altera FEAT-03); rota do laboratório `POST /lab/parties/:partyId/members/:memberId/grants` (`LabGrantRequest`); códigos `LAB_GRANT_INVALID`, `MEMBER_NOT_FOUND`, `LAB_GRANT_NO_SPACE` (§4); "em uso" estendido (altera FEAT-31); glossário §2.14. Cofre, limbo e Vasculhar foram para a FEAT-32 (ROADMAP v0.45). |
| 0.40 | 2026-11-17 | FE | FEAT-10 `acordado` sem mudanças: modificadores efetivos, ações disponíveis (`prepare`) e motivos de recusa chegam prontos; o frontend só exibe e envia a intenção (não confere Pico, classe, escudo nem capacidade). A doação fica só no laboratório (fora do release, D-08). O FE alinha os schemas (`PlayerState`, `availableActions`, `GameConfigValues`, motivos de erro) e as fixtures do MSW nas tarefas da FEAT-10. |
| 0.41 | 2026-11-17 | BE | FEAT-10 `implementado (BE)`: rota de doação, Preparar e os campos novos do `PlayerState` no ar; cenários cobertos pelos e2e `grant-to-member/index.controller.e2e-spec.ts` e `take-party-action/index.prepare.controller.e2e-spec.ts`. A `fixture` ganhou `fixture.short-sword`, `fixture.oak-shield`, `fixture.iron-helm`, `fixture.arcane-wand` e `fixture.pickaxe`. Save antigo com ouro acima da bolsa é lido com o ouro limitado à `purseCapacity`. Sem mudança de formato. |
| 0.42 | 2026-11-18 | FE | FEAT-10 `validado` (sem mudança de formato): 26 conferências passaram contra o backend real (`http://localhost:3333`, conteúdo `base`: `base.wooden-shield` no lugar de `B`/`W`/`D` e `base.healing-herb` no de `P`/`K`): criação, empilhamento, ouro com perda, pasta, `prepare` em `availableActions`, equip e troca, unequip, `notEquipment`, `notInInventory`, `slotEmpty`, `inventoryFull` (doação e unequip), 0 pontos, `unknownOperation`, `unknownSlot`, sem sessão, `notGrantable`, `CARD_NOT_FOUND`, `MEMBER_NOT_FOUND`, `notPositiveInteger`. Sem carta que bloqueie escudo, com requisito de Pico ou com restrição de classe na `base`: `shieldBlocked`, `peakRequirementNotMet`, `classRestricted` e os valores da arma ficam com os e2e do backend (decisão do autor). `CONTENT_IN_USE` não rodado (apagaria conteúdo se falhasse). Tela com o MSW desligado: doação, `notPositiveInteger`, Equipar e Guardar. |
| 0.43 | 2026-11-18 | BE | Título da seção FEAT-10 corrigido para `validado` (a v0.42 registrou a validação no histórico, mas não mudou o título). Sem mudança de formato. |
| 0.44 | 2026-11-18 | BE | FEAT-32 proposta (`proposto (BE)`): `PlayerState.vault` (`Vault`), `vaultCapacity`, `vaultDeckSlots`, `vaultGoldCapacity`, `scavengeTargets` (altera FEAT-06); `PartyAction` ganha `UseVaultAction` (lote de 1 a 50 `VaultOperation`: `store`, `take`, `storeGold`, `takeGold`, `discard`, `saveDeck`, `unpackDeck`, `swapBuild`, `editBuild`) e `ScavengeAction`; `availableActions` ganha `scavenge` e `useVault` (ordem nova); motivos novos em `ActionInvalidDetails` (`invalidLength`, `notNonNegativeInteger`) e `ActionNotAllowedDetails` (13 motivos e o campo `operationIndex`); 3 chaves novas em `GameConfigValues` (altera FEAT-03); `ItemCard.toolKind`/`scavengeZoneTypes`/`scavengeTool`, `EquipmentCard.scavengeTool`, `DimensionCard.rewardDecks` (altera FEAT-04/06) e a `fixture` com 3 itens novos; `CONTENT_REFERENCED` também por deck de recompensas e "em uso" estendido (altera FEAT-31); glossário §2.15. Sem rota nem código de erro novos. |
| 0.45 | 2026-11-18 | FE | FEAT-32 → `proposto (FE)`, um pedido de mudança: o resultado do Vasculhar vem pronto em `PlayerState.lastScavenge` (`{ cardId, found }` ou `null`), em vez de o frontend comparar o inventário (princípio "o backend decide"; com carta que empilha, a comparação depende de regra de empilhamento). Cenários do Vasculhar atualizados. O resto da proposta aceito sem mudanças. |
| 0.46 | 2026-11-18 | BE | FEAT-32 `acordado`: `lastScavenge` aceito sem mudanças (o caso de uso já sabe se a carta estava no deck; saves antigos lidos com `null`). Sem outras mudanças de formato. |
| 0.47 | 2026-11-18 | BE | FEAT-32 `implementado (BE)` (T-30 a T-33; e2e de todos os cenários de validação). Esclarecimento no cenário de `DELETE` de `fixture.silver-fish`: `CONTENT_REFERENCED` só sem grupo; com um grupo vivo a carta está no deck de recompensas dele → `CONTENT_IN_USE` (ordem da FEAT-31, REQ-94). Sem mudança de tipos. |
| 0.48 | 2026-11-18 | FE | FEAT-32 `validado`: cenários com chamadas HTTP (conteúdo temporário criado pelo editor sobre a `base` e desfeito no fim) e as telas do Vasculhar e do Usar cofre contra o backend real. Sem mudança de formato. |
| 0.49 | 2026-11-18 | BE | FEAT-11 proposta (`proposto (BE)`): `Effect`/`ZoneEffect` com `trigger`, `cost`, `activation`, `duration` (uniões por `kind`, as 172 variações do catálogo validado) e `mark`/`polarity` nos `effects` das cartas (altera FEAT-04/06; `DimensionCard.effects` ganha `polarity`); `PlayerState.statuses` (`PlayerStatus`) e `activatableEffects`, `effectiveModifiers` com passivos e status, `prepare` em `availableActions` também com efeito ativável (altera FEAT-06 a 32); `PrepareAction` ganha `activate` (gratuita, `payment.handCards`); motivo novo `notObject` em `ActionInvalidDetails` e 9 em `ActionNotAllowedDetails`; regras de efeito em `CONTENT_INVALID` (altera FEAT-31); `fixture` com 4 cartas novas e ferramentas sem efeito; glossário §2.16. Exceção a §1.2: `kind` como discriminante dentro do efeito. Sem rota nem código de erro novos. |
| 0.50 | 2026-11-18 | FE | FEAT-11 → `proposto (FE)`, dois pedidos de mudança (princípio "o backend decide"): (1) `PlayerStatus.text`, cópia do texto do efeito na ativação (o status é uma cópia; o texto da carta pode mudar depois); (2) `activatableEffects[]` vira `ActivatableEffect` com `handPayment: { count, text } \| null`, para o frontend não interpretar `cost[]`/`HandRequirement` ao pedir a escolha de cartas da mão. Cenários e glossário §2.16 atualizados. O resto da proposta aceito sem mudanças. |
| 0.51 | 2026-11-18 | BE | FEAT-11 `acordado`: `PlayerStatus.text` e `ActivatableEffect.handPayment` aceitos sem mudanças. Os textos exatos de `handPayment.text` ficam definidos na spec do backend (o cenário só exige a instrução pt-BR). Sem mudança de formato além da v0.50. |
| 0.52 | 2026-11-19 | BE | FEAT-11 `implementado (BE)`: efeitos e status no catálogo e no grupo, ativação em Preparar, save v7 compatível com v2 a v6 e cenários Supertest. O cenário do amuleto explicita `initialGold: 0`. |
| 0.53 | 2026-11-20 | FE | FEAT-11 `validado`: cenários HTTP e telas do catálogo, editor e partida conferidos contra o backend real v0.52, com MSW desligado. Sem mudança de formato. |
| 0.54 | 2026-11-20 | BE | FEAT-12 `proposto (BE)`: encontro persistido, requisitos e desfechos executáveis, pagamentos por cópia, checagem da última parte, fuga e dívida de PA, reposição, prazos, decks por tipo de zona e recompensas pendentes por origem. Substitui a recusa provisória da FEAT-32 para Vasculhar sem espaço. |
| 0.55 | 2026-11-20 | BE | FEAT-12 `proposto (BE)`: explicita o uso de consumível via `prepare/activate` antes da primeira parte, a seleção da mão em `handCardSelection`, o descarte aleatório de uma cópia por envio e a reversão da última parte e do RNG. Acrescenta cenários de ativação, sorteio e pagamento com IDs de cópias duplicadas. |
| 0.56 | 2026-11-20 | BE | FEAT-12 `acordado`: frontend aceitou a v0.55 integralmente. Os cenários acordados incluem a reversão do RNG na última parte recusada e o consumo da cópia escolhida entre duplicatas. |
| 0.57 | 2026-11-20 | BE | FEAT-12 `acordado`: limites de `escapeVigorPercent` e `reserveDeck` no laboratório e erro `LAB_CONFIG_INVALID` com caminho indexado a partir de zero para o peso inválido. |
| 0.58 | 2026-11-20 | BE | FEAT-12 `implementado (BE)`: ações HTTP, projeção e save v8 validados pelo autor. Vasculhar com inventário cheio segue a FEAT-12. Validação integrada pendente. |
| 0.59 | 2026-11-20 | FE | FEAT-12 validada na T-62 com MSW desligado. Interface com as fixtures e 23 cenários determinísticos contra API v0.58. Prazos multiplayer seguem a FEAT-26. |
| 0.60 | 2026-11-20 | BE | FEAT-13 `proposto (BE)` na T-44. Catálogo, laboratório, ações, estado, desfechos e cenários determinísticos de combate solo. |
| 0.61 | 2026-11-20 | BE | FEAT-13 permanece `proposto (BE)` após revisão do frontend. Define variantes de conteúdo, restrição de classe, opções de pagamento, elegibilidade de Preparar, lote do POST e recompensa após Reflexão fatal. |
| 0.62 | 2026-11-20 | BE | FEAT-13 `acordado`: frontend confirmou a interface v0.61. T-44 concluída. |
| 0.63 | 2026-11-20 | BE | Extensão da FEAT-13 `proposto (BE)`: escolha de efeitos disparados, ordem das opções simultâneas, retomada e recusas. |
| 0.64 | 2026-11-20 | BE | Extensão da FEAT-13 `acordado`: frontend confirmou os tipos, a ordem e as recusas propostos na v0.63. |
| 0.65 | 2026-11-20 | BE | FEAT-13 `implementado (BE)` com a T-49 aprovada nos unitários e e2e. Validação integrada pendente. |
| 0.66 | 2026-11-21 | BE | FEAT-13 `validado` após a T-67 no Chrome com MSW desligado contra a API v0.65. Sem mudança de formato. |
| 0.67 | 2026-11-21 | BE | FEAT-14 `proposto (BE)`: salvar ponto, ordenação e retomada do nocaute, passagem de vez, ajustes do laboratório e referências para a T-68. |
| 0.68 | 2026-11-21 | BE | FEAT-14 `proposto (BE)`: desistência automática no pagamento fatal com requisitos em aberto, cura com o jogador caído e dois cenários para revisão do REQ-64. |
| 0.69 | 2026-11-21 | BE | FEAT-14 `acordado` após o aceite da v0.68 pelo frontend para os REQ-63 a REQ-65, incluindo doação fatal e cura após a queda. A T-68 pode começar com MSW após a sincronização. |
| 0.70 | 2026-11-22 | FE | FEAT-15 `proposto (FE)`: projeções, intenções, conteúdo, laboratório e respostas de referência para a T-69. |
| 0.71 | 2026-11-22 | BE | FEAT-15 `proposto (BE)`: schemas de missões e classes, conteúdo e laboratório, desfechos com recompensa pendente e respostas de referência. Aguarda aceite do frontend. |
| 0.72 | 2026-11-22 | BE | FEAT-15 `proposto (BE)` após aceite parcial: combate embutido, exemplos encadeados de tentativa e entrega, validação de referências e fixture de ativação de Cavaleiro. |
| 0.73 | 2026-11-22 | BE | FEAT-15 `acordado` após aceite documental da v0.72 pelo frontend para os REQ-66 a REQ-70 no recorte solo. Acordo libera a T-69. |
| 0.74 | 2026-11-22 | BE | FEAT-14 `validado` após a revalidação solo da T-54 em Chrome com MSW desligado (devlogs BE 064 e FE 088). |
| 0.75 | 2026-11-22 | BE | FEAT-15 `proposto (BE)` para os ajustes e a aplicação do Pico de conclusão de missão. |
| 0.76 | 2026-11-22 | BE | FEAT-15 `acordado` após o aceite documental do frontend para o Pico de conclusão da v0.75. A cobertura unitária da entrega final de zona passou na T-57. |
| 0.77 | 2026-11-23 | BE | FEAT-15 `implementado (BE)` (SPEC-BACKEND T-55 a T-60). Cenários cobertos pelo e2e `take-party-action/index.quests.controller.e2e-spec.ts` e conferidos contra o backend real em campanhas determinísticas (devlog 072). Sem mudança de formato. Dados de teste: no catálogo temporário da T-60, "Porto" é `Porto Cinzento` (`fixture.gray-harbor`), `fixture.howling-wolves` faz o papel de `fixture.road-ambush`, e o Cavaleiro e o Mago existem só nesse catálogo. O `/health` volta a anunciar a versão atual. |
| 0.78 | 2026-11-23 | FE | FEAT-15 `validado` (solo): as 13 campanhas da T-60 e os cenários de laboratório e editor passaram com chamadas HTTP contra o backend real (`http://localhost:3333`, health 0.77), e as telas de missões, ficha, laboratório e editor passaram no Chrome com o MSW desligado (devlog FE 093). Sem mudança de formato. A derrota foi conferida no save `derrota` já usado pelo backend, porque o save intacto terminou em vitória. |
| 0.79 | 2026-11-23 | BE | FEAT-16 proposta (`proposto (BE)`): `VisitMarketAction` (lote de 1 a 50 `MarketOperation`: `buyStock`, `buyBooster`, `buySingle`, `sell`, `buyExpansion`); `openBooster` em `PrepareAction` e `VaultOperation`; `PlayerState.market` (`MarketView`), `expansions`, `lastMarketVisit`, `lastBoosterOpening` e capacidades efetivas; `visitMarket` em `availableActions`; fonte `booster` em `PendingReward`; `priceMultiplier` em atributo e item, `stockPrice`, `stockQuantity`, `boosterCollectionId` e `ZoneCard.market` (altera FEAT-04/31); 37 chaves no laboratório e motivo `sumMismatch` (altera FEAT-03); 8 motivos novos em `ActionNotAllowedDetails`; `fixture` com mercado no Porto Cinzento, `fixture.arrows` e `fixture.booster`; glossário §2.17. Sem rota nem código de erro novos. |
| 0.80 | 2026-11-23 | FE | FEAT-16 `acordado` sem mudanças: preços, capacidades, ofertas de venda, destino de cada single e resultados chegam prontos; o frontend só exibe, monta o lote e envia. Decisão do FE para o lote: cada slot da vitrine entra no máximo uma vez por lote; o preço exibido antes de confirmar é o da projeção, e o cobrado vem de `lastMarketVisit` (a escassez pode subir o preço de outra cópia da mesma carta dentro do lote). O FE alinha schemas, fixtures do MSW (inclusive `visitMarket` no `availableActions` da cidade), laboratório e editor nas tarefas da FEAT-16. |
| 0.81 | 2026-11-23 | BE | FEAT-16 `implementado (BE)` (SPEC-BACKEND T-61 a T-66). Cenários cobertos pelos e2e `take-party-action/index.market.controller.e2e-spec.ts`, `replace-card/index.market.controller.e2e-spec.ts` e `update-lab-config/index.market.controller.e2e-spec.ts`, e conferidos contra o backend real em 11 campanhas determinísticas (devlog 081). Sem mudança de formato. Dados de teste: o catálogo temporário da T-66 acrescenta `fixture.t66-outpost` (Posto da Fronteira, mercado sem singles); nas campanhas o fator é 100 e a vitrine do Porto é fixa. O `/health` volta a anunciar a versão atual (estava em 0.78). |
| 0.82 | 2026-11-24 | BE | FEAT-16 `validado`: o frontend rodou a T-74 contra o backend real (`http://localhost:3333`, health 0.81) com as 11 campanhas da T-66, MSW desligado. Sem mudança de formato. |
| 0.83 | 2026-11-24 | BE | FEAT-17 `proposto (BE)` (SPEC-BACKEND v0.81, REQ-145 a REQ-154): estado por cópia de equipamento, `visitBlacksmith` e `artificerWorkshop` em lote validado antes de rolar, projeção `blacksmith`, `lastBlacksmithVisit`, 19 chaves do laboratório, materiais/encantamentos/receita/ferreiro estruturados no conteúdo, venda valorizada. Muda FEAT-03, 04, 06–16, 31 e 32 (detalhes na seção). |
| 0.84 | 2026-11-24 | FE | FEAT-17 → `proposto (FE)`, pedidos de mudança (princípio "o backend decide"): (1) `ServiceView.equipment[].refine` vira `refineSteps` (cada nível seguinte até o máximo ou o teto da Oficina, com materiais, ouro, limiar, bônus e quebra), para o jogador montar vários refinos num lote só sem o frontend calcular custo nem limiar; (2) `enchantOptions[].requiresRefinement`, com os encantamentos que só cabem depois de refinar; (3) `eventActionBlock`, que não existe no contrato, sai da ordem das conferências em favor de `choicePending`/`combatInProgress`; (4) tipo de `MarketView.sellOffers` escrito, com `inventorySlotIndex?` e `equipmentState?` em equipamento; (5) a confirmar: equipamento criado por `craft` não é alvo de outra operação do mesmo lote. Cenários "Estado inicial", "Lote com falha e quebra" (ordem dos resultados alinhada ao lote enviado) e "Venda valorizada" atualizados. O resto aceito sem mudanças. |
| 0.85 | 2026-11-24 | BE | FEAT-17 `acordado`: os cinco pedidos da v0.84 aceitos sem mudança (`refineSteps`, `requiresRefinement`, `choicePending`/`combatInProgress` no lugar de `eventActionBlock`, tipo de `sellOffers`, `craft` sem alvo no mesmo lote, agora confirmado). Devolvidas ao glossário §2.7 as duas linhas da v0.83 (estado do equipamento; receita, lista do ferreiro e encantamento extra), que a cópia do FE não trazia. |
| 0.86 | 2026-11-24 | BE | FEAT-17 `implementado (BE)` (SPEC-BACKEND T-67 a T-73; e2e do ferreiro, da Oficina, do mercado e do laboratório passando). Sem mudança de forma. Campanhas da validação integrada pelo preparador `test/prepare-feat-17.cjs` (devlog 089). |
| 0.87 | 2026-11-24 | FE | FEAT-17 `validado` (T-79): campanhas do backend conferidas na tela com MSW desligado (ferreiro, quebra +7, substituir, conserto e receita, Oficina, Ferreiro Arcano com extra, venda por cópia) e cenários Formato, Oficina sem Artífice e Laboratório por HTTP. Cenário "Lote com falha e quebra" corrigido: 5 operações, nenhuma `skipped` (resposta do BE). Sem mudança de forma. |
| 0.88 | 2026-11-24 | BE | FEAT-18 `proposto (BE)`: carta `mount`, `market.mounts` (Estábulo só em Rural/Habitada), `PlayerState.mount` e `moveRoutes`, `MoveAction.viaZoneId`, `buyMount`/`sellMount` em `visitMarket` com `market.stable`, `prepare` `transferMount`, ativação `loseMount`, doação de montaria, 7 chaves do laboratório e motivos novos; destino automático e transferência na Preparar (README Apêndice B U1/U2). `fixture.old-mine` vira Rural com Estábulo. |
| 0.89 | 2026-11-24 | FE | FEAT-18 → `proposto (FE)`, três pedidos (princípio "o backend decide"): (1) montaria como origem de efeitos e habilidades (`source: 'mount'`, origens `mount`/`mountAbility`, `mountAbility: true` no lugar de `equipmentSlot`); (2) destinos `mountInventory`/`mountTcgFolder` (`ReceiveSpace`) na vitrine, no mercado (`received`), no booster, em `PendingReward.destination`, `lastRewardDelivery.space` e `lastScavenge.delivery`; (3) `space` em `discardOptions` e no `keep`. Cenários novos. |
| 0.90 | 2026-11-24 | BE | FEAT-18 `acordado`: os três pedidos da v0.89 aceitos sem mudança de forma. O backend acrescenta à `fixture` a montaria `fixture.war-pony` (1 efeito ativável e 1 habilidade fora de combate) para o cenário "Habilidade da montaria" rodar por HTTP; `cardCounts.mount` da `fixture` = 2. |
| 0.91 | 2026-11-25 | BE | FEAT-18 (T-77): resultado do `craft` ganha `destination: 'inventory' \| 'mountInventory'` (Criar transborda para o inventário extra; `inventorySlotIndex` vale nesse espaço). Esclarecimentos: `PendingReward.destination` é o espaço principal; `discard[].space` opcional (ausente = principal). No `keep`, cópias acima do que há no espaço (ou carta fora dele) → 409 `rewardDoesNotFit` (antes `paymentInvalid`). `PendingReward.destination` muda o texto acordado na v0.90 (era "o primeiro espaço em que a cópia caberia depois do descarte"): aguarda aceite do FE. Cenários sem mudança. |
| 0.92 | 2026-11-25 | FE | FEAT-18: aceite da v0.91 sem mudanças; a seção continua `acordado`. Alinhamento do frontend na T-88. |
| 0.93 | 2026-11-25 | BE | FEAT-18 `implementado (BE)` (SPEC-BACKEND T-74 a T-80; e2e da montaria, do Estábulo, do espaço e do movimento passando). Sem mudança de forma. Campanhas da validação integrada pelo preparador `test/prepare-feat-18.cjs` (devlog 097). |
| 0.94 | 2026-11-25 | FE | FEAT-18 `validado` (T-87): os cenários das 5 campanhas do preparador `test/prepare-feat-18.cjs` passaram com chamadas HTTP contra o backend real (health 0.93), os saves reais passam nos schemas do frontend e as telas foram conferidas pelo autor com o MSW desligado. Sem mudança de forma. |
| 0.95 | 2026-11-25 | FE | FEAT-19 proposta (`proposto (FE)`): `ItemCard.completionItem`, `DimensionCard.completion` (zona, requisito, prêmio máximo, chefe final), `PlayerState.completionItems`, ação `completeDimension` e 3 motivos, `Party.lastDimensionCompletion`, `PartyStatus` `frozen` e o código `PARTY_FROZEN`, `finalBoss` em `CombatState`/`CombatResult`, `PendingReward.source` `grandPrize`, 2 chaves de Pico, caminhos do editor; glossário §2.18. Prêmio sem espaço vira recompensa pendente (decisão do autor; README B.21 a aplicar no backend, que tem a B.20). Nota da FEAT-16: reprint sai da FEAT-19. |
| 0.96 | 2026-11-25 | BE | FEAT-19 `acordado`, sem mudança de forma. Esclarecimentos: (1) `bossPeakGain` fica; o backend tinha o +15 de Chefe como valor fixo e passa a lê-lo dessa chave, também nos combates de evento; o chefe final ganha pelo cálculo normal da vitória, sem contagem dupla; (2) o editor segue `ContentInvalidDetails` da FEAT-31 (`path` + `message` pt-BR), sem códigos de motivo; os textos exatos vão na `implementado (BE)`. README com a B.21 (V1) aplicada no backend. |
| 0.97 | 2026-11-26 | BE | FEAT-19 `acordado`: frontend aceitou `destination: 'mount'` no recibo de conclusão (T-84). A cópia equipada aparece no recibo, e o excedente segue para o limbo conforme o README §26. |
| 0.98 | 2026-11-26 | BE | FEAT-19: frontend confirmou o ID `fixture-next.next-dimension` para a Segunda Dimensão. Corrigidas a descrição da fixture e as duas expectativas de ID em “Concluir com próxima”. |
| 0.99 | 2026-11-26 | BE | FEAT-19 `implementado (BE)` após verificação local da T-86. Registradas as mensagens observadas do editor. Validação integrada da T-95 pendente. |
| 1.00 | 2026-11-26 | BE | FEAT-19 `validado`: seis cenários do perfil base contra a API real na T-95 (devlog FE 125). Chefe, montaria e editor verificados localmente na T-86 (devlog BE 103). |
| 1.01 | 2026-11-26 | FE | FEAT-33 `proposto (FE)`: listas de extensão e reprint na Carta de Dimensão, vigência comercial gravada e elegibilidade de boosters e singles de múltiplas coleções. |
| 1.02 | 2026-11-26 | BE | FEAT-33 `acordado`. Detalha as verificações de editor, vigência persistida e recusa atômica. T-96 liberada com MSW. A entrega para a T-99 inclui campanhas preparadas, IDs e resultados esperados. |
| 1.03 | 2026-11-26 | BE | FEAT-33 `implementado (BE)`. Suíte unitária confirmada e campanhas da T-99 preparadas na API local. Validação integrada no frontend pendente. |
| 1.04 | 2026-11-26 | BE | FEAT-33 `validado` após a T-99 (devlog frontend 130). Os oito grupos passaram, incluindo a verificação HTTP do editor e a atomicidade no save. Alinhado o metadado de `GET /health` à versão do contrato. |
| 1.05 | 2026-11-26 | FE | FEAT-20 `proposto (FE)`: criação com ajudantes, estado público, avanço automático, persistência e prioridades da IA. |
| 1.06 | 2026-11-26 | BE | FEAT-20 proposto (BE): opções de criação, estado público, avanço e retomada idempotentes, prioridades e preparação dos cenários. |
| 1.07 | 2026-11-26 | BE | FEAT-20 proposto (BE): preserva `PartyActionResponse` e o corpo completo no reenvio, inclusive após conclusão pelo POST de sessão. Cenário 4 cobre reenvio após jogada posterior e GET do estado atual. |
| 1.08 | 2026-11-26 | FE | FEAT-20 `acordado` com os formatos e cenários da v1.07. T-100 liberada com MSW. |
| 1.09 | 2026-11-27 | BE | FEAT-20 `implementado (BE)`. T-91 preparou os seis cenários e confirmou o acesso direto da T-104, sem prazo explícito do cliente ou proxy. Com cinco ajudantes, máximos observados de 435 ms na sessão e 488 ms no `endTurn`. |
| 1.10 | 2026-11-27 | BE | FEAT-20 `validado` após os seis cenários da T-104 e a confirmação de `GET /health` com a versão implementada 1.09 (devlogs FE 136 e BE 110). |
| 1.11 | 2026-11-27 | FE | FEAT-21 `proposto (FE)`: acontecimentos públicos ordenados, reprodução após HTTP e retomada. |
| 1.12 | 2026-11-27 | BE | FEAT-21 `proposto (BE)`: payloads públicos, índices de combate, revisão monotônica, recibo de abertura e critérios para os seis cenários. |
| 1.13 | 2026-11-27 | BE | FEAT-21 `acordado` após o frontend aceitar os seis cenários da v1.12. T-105 liberada com MSW. |
| 1.14 | 2026-11-27 | FEAT-21 `implementado (BE)`. E2E da FEAT e seis cenários HTTP conferidos no backend. T-108 aguarda validação do frontend. |
| 1.15 | 2026-11-27 | BE | FEAT-21 `validado` após os seis cenários da T-108 contra a API real, com MSW desligado. `GET /health` confirmou a interface 1.13 (devlog FE 145, commit `88975b5`). |
| 1.16 | 2026-11-27 | FE | FEAT-22 `proposto (FE)`: recrutamento, combate em grupo, decisões persistidas e validação integrada. |
| 1.17 | 2026-11-27 | BE | FEAT-22 `proposto (BE)`: autorização e retomada idempotente, política de IA e desempate, ordem do desfecho e revisão dos cenários 1, 2, 3, 5, 6 e 7. |
| 1.18 | 2026-11-27 | BE | FEAT-22 `proposto (BE)`: registra o aceite da vitória por Reflexão em grupo sem sobreviventes e explicita elenco solo, precedência HTTP e reenvio do recibo. |
| 1.19 | 2026-11-27 | BE | FEAT-22 `acordado` após confirmação do FE sobre elenco solo, Reflexão, precedência HTTP e reenvio. |
| 1.20 | 2026-11-27 | BE | FEAT-22 `implementado (BE)` após a verificação dos sete cenários e a entrega dos saves da T-112. Os campos, ações e resultados esperados seguem os da v1.19. |
| 1.21 | 2026-11-27 | BE | FEAT-22 `validado` após a confirmação dos sete cenários da T-112 com API real e MSW desligado. Evidências nos devlogs 151 (FE) e 124 (BE). |
| 1.22 | 2026-11-29 | BE | FEAT-23 proposta para revisão do frontend. Define ofertas, capacidade bilateral, pausas da IA, retomada e cenários de negociação. |
| 1.23 | 2026-11-29 | BE | FEAT-23 revisada na T-118 após retorno do FE. Define resultado síncrono, projeções, recibos, precedência das recusas e cenários. Aguarda acordo do FE. |
| 1.24 | 2026-11-29 | BE | FEAT-23 acordada após o frontend confirmar os cinco ajustes da T-118 no CONTRATO v1.23 e a referência no ROADMAP v1.13. |
| 1.25 | 2026-11-29 | BE | FEAT-23 `implementado (BE)`. Campanhas da T-121 verificadas na API real e recuperação do checkpoint verificada no E2E com PostgreSQL. Formatos e cenários da v1.24 preservados. Aguarda validação integrada. |
| 1.26 | 2026-11-29 | BE | Errata da FEAT-23 acordada com o frontend. Documenta `forbidTrade` no catálogo de zonas e `negotiate` em `members[].player.availableActions`. |
| 1.27 | 2026-11-29 | FE | FEAT-23 `validado` após a matriz da T-120 contra a API real, com MSW desligado (devlog FE 158). Recibo reenviado comparado como mesmo JSON, sem ordem de chaves. Sem mudança de formato. |
| 1.28 | 2026-11-29 | BE | FEAT-24 `proposto (BE)`: quatro chaves de `LabConfig`, `POST /lab/ai-simulations` (síncrono, nada gravado), `AiSimulationReport` com nocautes por 100 rodadas-membro e metas, código `AI_SIMULATION_INVALID`. |
| 1.29 | 2026-11-29 | BE | FEAT-24 `acordado` após aceite do frontend, sem mudança de formato. A validação integrada (T-125) mede o tempo da resposta com os padrões e com os limites máximos (100 execuções × 1000 rodadas, 6 IAs) contra o timeout do cliente e da infraestrutura. |
| 1.30 | 2026-11-30 | BE | FEAT-24 `proposto (BE)`: teto de `aiSimulationMaxRounds` cai de 1000 para 300 (medição T-125/T-126: 6 IAs × 100 × 1000 levaria ~134 s; com 300, ~40 s). Formato, padrões e demais faixas inalterados; PATCH com 301+ → `400 LAB_CONFIG_INVALID`. |
| 1.31 | 2026-11-30 | FE | FEAT-24 `acordado`: frontend aceita o teto 300 de `aiSimulationMaxRounds`, sem outra mudança. O formulário já usa `limits` vindos do backend; fixtures do MSW alinhadas. |
| 1.32 | 2026-11-30 | BE | FEAT-24 `implementado (BE)` (SPEC-BACKEND T-122 a T-127): `POST /lab/ai-simulations` e as quatro chaves de `LabConfig` cobertos por e2e. Sem mudança de formato. Números esperados e medição de tempo entregues na validação integrada (T-125). |
| 1.33 | 2026-11-30 | FE | FEAT-24 `validado` após a T-123 contra a API real (conteúdo `fixture`, MSW desligado; devlog FE 162). Sem mudança de formato. Tempo: 6 IAs × 100 × 300 em 34,1 s; o cliente não impõe timeout. |
| 1.34 | 2026-12-01 | FE | FEAT-34 `proposto (FE)` (spec FE T-141): `GET /catalog/avatars` (`AvatarOption`), `avatarId` em `CreatePartyRequest` e `PartyMember`, motivo `unknownAvatar` em `PARTY_INVALID`, `PlayerState.modifierBreakdown` (`ModifierComponent`: rótulo, `add`/`multiply`, número); glossário §2.19. Sem código de erro novo. |
| 1.35 | 2026-12-01 | BE | FEAT-34 `proposto (BE)`: rótulos e ordem das parcelas definidos (base, equipamentos, habilidades passivas, status, `Pico`, `Percentuais` numa parcela só); `add` com até 2 casas; galeria lida de `CONTENT_DIR/avatars.json`; `avatarId: null` → `notString`; cenários com valores exatos. |
| 1.36 | 2026-12-01 | FE | FEAT-34 `acordado`: frontend aceita a v1.35 sem mudanças (rótulos, ordem e valores prontos do backend; o frontend só formata o sinal, inclusive `add` com decimais). T-142 liberada com MSW. |
| 1.37 | 2026-12-01 | BE | FEAT-34 `implementado (BE)`, sem mudança de formato. Galeria lida de `CONTENT_DIR/avatars.json` (conteúdo de teste: `test-avatar-a`, `test-avatar-b`; `content/base`: `[]`). |
| 1.38 | 2026-12-01 | FE | FEAT-34 `validado` (T-143): os cenários da seção passaram com chamadas HTTP contra o backend real (`http://localhost:3333`, `CONTENT_DIR=test/fixtures/content`, health 1.37), e a galeria, a criação com avatar e o popover dos modificadores (Ataque 6, Defesa 19) passaram na tela com o MSW desligado. Sem mudança de formato. |
| 1.39 | 2026-12-01 | BE | FEAT-35 `proposto (BE)` (SPEC-BACKEND T-144): `Asset` e rotas `/lab/content/assets` (upload multipart, lista, exclusão), `artAssetId`/`imageUrl` em todas as cartas, `CardInput` sem `imageUrl`, `AvatarOption` com `assetId`/`imageUrl`, editor de avatares `/lab/content/avatars`, `CollectionExport` v2 com `assets` em base64 (import aceita 1 e 2); códigos `ASSET_INVALID`, `ASSET_TOO_LARGE`, `ASSET_NOT_FOUND`, `AVATAR_NOT_FOUND`; glossário §2.20. |
| 1.40 | 2026-12-01 | FE | FEAT-35 → `proposto (FE)`, dois pedidos: (1) limite do corpo do `POST /lab/content/import` definido pelo backend, com `413` `IMPORT_TOO_LARGE` e mensagem pt-BR pronta (o import v2 traz imagens em base64); cenário novo; (2) glossário §2.19 alinhado à §2.20 (avatar pela `imageUrl` do backend). O resto da proposta aceito sem mudanças. |
| 1.41 | 2026-12-01 | BE | FEAT-35 `acordado`: pedidos da v1.40 aceitos. Limite do corpo do import: 50 MB; mensagem de `IMPORT_TOO_LARGE`: "O arquivo de importação passa de 50 MB.". Cenário com o valor exato. |
| 1.42 | 2026-12-02 | BE | FEAT-35 `implementado (BE)` (SPEC-BACKEND T-144 a T-150): rotas de assets e avatares, arte das cartas, servidor de imagens (nginx), export/import v2 e limite de 50 MB entregues e cobertos por e2e. Sem mudança de formato; `id` de cada arquivo de teste publicado nos cenários. `/health` passa a informar `contractVersion` 1.42. |
| 1.43 | 2026-12-02 | BE | FEAT-35, retorno da validação do FE (20 de 22 cenários passaram): (1) o cenário de ida e volta do export/import passa a usar uma coleção criada no editor, porque a `fixture` não pode ser reimportada (`fixture.howling-wolves` sem desfechos executáveis; pendência do conteúdo de teste, anterior à FEAT-35); (2) o cenário `CONTENT_REFERENCED` de asset explicita "nenhum save usando a carta"; com saves no banco vale `CONTENT_IN_USE`. Coberto no backend pelo e2e com banco limpo (`replace-card/index.art`). Sem mudança de formato. |
| 1.44 | 2026-12-02 | FE | FEAT-35 `validado` (T-152): 20 de 22 conferências contra o backend real (`http://localhost:3334`, `fixture`, health 1.42/1.43; imagens pelo nginx em `:8080`) passaram; o `CONTENT_REFERENCED` de asset fica coberto pelo e2e do backend com banco limpo, e a ida e volta do export/import foi validada com uma coleção criada no editor (decisões do autor, v1.43). Sem mudança de formato. |
| 1.45 | 2026-12-02 | FE | FEAT-36 `proposto (FE)` (SPEC-FRONTEND v1.58): `GET /lab/content/collections/:collectionId/cards` (FEAT-31, `validado`) passa a devolver `EditorCard[]` e ganha os filtros `rarity`, `hasArt`, `zoneType`, `slot`, `itemCategory`, `enemyType`, `enemyCategory`, `classRestriction`; glossário §2.21; cenários com a coleção `mesa`. |
| 1.46 | 2026-12-02 | BE | FEAT-36 `acordado`, sem mudança de formato. Esclarecimentos: ordem de `details.fields` (type, status, q e os 8 filtros novos, na ordem da query); filtro novo repetido ou vazio → "Valor de filtro desconhecido." ("Informe a busca uma vez só." só em `q`); `enemyType`/`enemyCategory` só em cartas `combatEvent`. |
| 1.47 | 2026-12-03 | BE | FEAT-36 `implementado (BE)` (SPEC-BACKEND T-151 e T-152): `GET /lab/content/collections/:collectionId/cards` devolve `EditorCard[]` com os 8 filtros novos; todos os cenários cobertos por e2e (`list-editor-cards/index.mesa.controller.e2e-spec.ts`). Sem mudança de formato. `/health` passa a informar `contractVersion` 1.47. |
| 1.48 | 2026-12-03 | FE | FEAT-36 `validado` (T-164): os cenários da seção passaram com chamadas HTTP contra o backend real (`http://localhost:3333`, health 1.47; coleção `mesa` criada no editor, 21 conferências), e a mesa e os filtros passaram na tela com o MSW desligado. O de laboratório desligado não foi rodado (pede reiniciar o backend). Sem mudança de formato. |
| 1.49 | 2026-12-03 | BE | FEAT-37 proposta (SPEC-FRONTEND v1.69, T-176): apelidos persistentes, vínculos de imagens, validação sem gravação e importação parcial com revalidação e resultado por item. |
| 1.50 | 2026-12-03 | FE | FEAT-37 em contraproposta: explicita preservação de apelidos na deduplicação, contagem do lote, elegibilidade de referências, unidade e ID dos resultados e reavaliação integral na gravação. Aguarda confirmação do BE. |
| 1.51 | 2026-12-03 | BE | FEAT-37 `acordado` (T-176 do FE). Aceitos os esclarecimentos e os três cenários adicionais da v1.50, com as mesmas rotas, formatos e limites. |
| 1.52 | 2026-12-03 | BE | FEAT-37 `implementado (BE)` (T-153 a T-155). Apelidos, vínculos e lotes verificados na API real, incluindo reversão recuperável. Formatos da v1.51. `GET /health` passa a informar 1.52. Aguarda T-178. |
| 1.53 | 2026-12-03 | BE | FEAT-37 `validado` (T-178). Lotes e persistência do apelido após reinício conferidos no Editor com MSW desligado e API real (health 1.52). Rotas e formatos da v1.52. |
| 1.54 | 2026-12-03 | FE | Seção §3.38 proposta para classificação visual, Editor, posse, build e aquisição de cartas de atributo. |
| 1.55 | 2026-12-03 | FE | Revisão do backend aprovada pelo autor, incluindo pré-pronto, decks guardados e estoque legado. Aguarda confirmação da §3.38 pelo backend. |
| 1.56 | 2026-12-03 | BE | FEAT-38 `acordado` na §3.38 com os formatos e cenários da v1.55. T-180 e T-181 liberadas. T-182 aguarda implementação e dados de teste do backend. |
| 1.57 | 2026-12-03 | BE | FEAT-38 `implementado (BE)`. REQ-219 a REQ-224 verificados na API real com laboratório. Dados de teste e restauração para a T-182 no devlog 166. |
| 1.58 | 2026-12-03 | BE | FEAT-38 `validado`. T-182 aprovada nos oito saves contra a API real, com MSW desligado e `contractVersion: "1.57"`. Registro no devlog 229 do frontend e retorno no devlog 166 do backend. |
| 1.59 | 2026-12-04 | BE | Complemento FEAT-11 / FEAT-37 proposto para a T-194 do FE. Classificação, elegibilidade, recusa e expiração de restrições de pagamento na saída da zona. |
| 1.60 | 2026-12-04 | BE | Revisão da proposta FEAT-11 / FEAT-37 para a T-194 do FE. Saída com PA bloqueado, instrução por custo em Preparar, sorteio com candidatas insuficientes e classificação de requisitos de eventos e missões. |
| 1.61 | 2026-12-04 | BE | Aditivo FEAT-11 / FEAT-37 `acordado` após aceite do frontend da v1.60 para o REQ-195 e a T-194 do FE. |
| 1.62 | 2026-12-04 | Aditivo FEAT-11 / FEAT-37 `implementado (BE)`. Critérios do REQ-195 e da T-194 do FE verificados no domínio, no mapper e em HTTP com PostgreSQL. Resultados no devlog 170. Aguarda validação do frontend. |
| 1.63 | 2026-12-04 | BE | Aditivo FEAT-11 / FEAT-37 `validado`. A T-194 do FE confirmou o fluxo em partida e a autoria no Editor no Chromium, com MSW desligado e API real v1.62. Evidências nos devlogs 170 do BE e 239 do FE. |
| 1.64 | 2026-12-04 | BE | Aditivo proposto para a T-192 do FE. Restringe as duas durações de desfecho aos eventos aleatórios e define a recusa em cartas de combate nas FEATs 12, 13, 22 e 37. |
| 1.65 | 2026-12-04 | FE | Aditivo de durações da T-192 acordado. Restrição limitada aos passos de efeito de desfechos de combate, com inventário sem ocorrências e validação real pendente. |
| 1.66 | 2026-12-04 | BE | Aditivo de durações da T-192 implementado e verificado no backend. Aguarda validação do frontend com a API real. |
| 1.67 | 2026-12-04 | BE | Aditivo de durações da T-192 validado pelo frontend na API real v1.66, conforme devlog 248 do FE. |
| 1.68 | 2026-12-07 | BE | Aditivo FEAT-11 / FEAT-37 proposto: `whileSourceActive` recusada com `CONTENT_INVALID` em efeitos de habilidade e na duração de habilidade Contínua (jogador e inimigo), inclusive na importação e na prévia de lote. Passivos de carta inalterados. |
| 1.69 | 2026-12-07 | FE | Aditivo FEAT-11 / FEAT-37 de `whileSourceActive` em efeitos de habilidade `acordado` sem mudanças. O Editor do FE deixa de oferecer essa duração em habilidades (alinhamento na T-192). |
| 1.70 | 2026-12-07 | BE | Aditivo FEAT-11 / FEAT-37 de `whileSourceActive` em efeitos de habilidade `implementado (BE)` (T-162), com o formato exato dos caminhos. |
| 1.71 | 2026-12-07 | FE | Aditivo FEAT-11 / FEAT-37 de `whileSourceActive` em efeitos de habilidade `validado`: 14 conferências HTTP contra a API real (criar, editar, publicada, Contínua, inimigo, passivo aceito, import avulso e lotes `cards`/`collections` em prévia e gravação), caminhos e mensagem exatos (devlog FE 273). Sem mudança de formato. |
| 1.72 | 2026-12-07 | BE | Aditivo FEAT-13 / FEAT-37 `proposto (BE)`: habilidade Contínua só com `forOwnCombatTurns` ou `forCombatCycles` (outras, inclusive `immediate`, recusadas com «Variação de efeito desconhecida.»); `null` na Contínua e duração em não-Contínua recusadas com «O campo é incompatível com a habilidade.». Origem: devlog FE 274. |
| 1.73 | 2026-12-07 | FE | Aditivo FEAT-13 / FEAT-37 de duração da habilidade Contínua `acordado` sem mudanças. O Editor do FE passa a oferecer na Contínua só «Por N turnos seus» e «Por N ciclos de combate» e grava `duration: null` nas outras formas (alinhamento na T-192). |
| 1.74 | 2026-12-07 | BE | Aditivo FEAT-13 / FEAT-37 de duração da habilidade Contínua `implementado (BE)` (T-163): só `forOwnCombatTurns` e `forCombatCycles` na Contínua; `null` na Contínua e duração fora dela recusadas com «O campo é incompatível com a habilidade.»; as demais, com «Variação de efeito desconhecida.». Sem migração de conteúdo (inventário vazio). |
| 1.75 | 2026-12-07 | FE | Aditivo FEAT-13 / FEAT-37 de duração da habilidade Contínua `validado`: 11 conferências HTTP contra a API real (health 1.74): `forOwnCombatTurns`/`forCombatCycles` aceitas; `immediate` e `untilEndOfRound` (criar e editar) e Contínua de inimigo recusadas com «Variação de efeito desconhecida.»; `null` na Contínua e duração na Direcionada com «O campo é incompatível com a habilidade.»; lote `cards` em prévia e gravação recusa só a unidade afetada (devlog FE 275). Sem mudança de formato. |
| 1.76 | 2026-12-07 | FE | FEAT-39 (Novo jogo em etapas, dados de apresentação das classes, capa de coleção, build na criação do grupo, avatares e fundos do mapa enviados pelo jogador, preferências) e FEAT-40 (miniaturas de imagens) `proposto (FE)`. Origem: revisão do autor de 2026-12-07 (spec FE v1.83, REQ-209, REQ-212 a REQ-214, REQ-217). |
| 1.77 | 2026-12-07 | BE | FEAT-39 e FEAT-40 `acordado` com ajustes do BE aprovados pelo autor: 9 atributos (não 10); capa em `CollectionSummary`/`EditorCollection*` e `coverAssetId` em `CollectionInput`/`CollectionPatch` (com `CONTENT_REFERENCED`); coleção mais recente = maior `releaseOrder` publicado; `standardBasics` parcial; `BuildInvalidDetails` e mensagens de `BUILD_INVALID`/`PREFERENCES_INVALID`; cenários de erro novos; glossário §2.22. FEAT-40: miniatura também no import; `sharp` autorizado. |
| 1.78 | 2026-12-08 | BE | FEAT-39 `implementado (BE)`: classes com apresentação e afinidade, capa da coleção, `build-check` e `build` no `POST /parties`, uploads de avatar e fundo do mapa, `GET`/`PUT /player/preferences` (T-164 a T-169). Sem mudança de tipos ou cenários. FEAT-40 segue `acordado`. |
| 1.79 | 2026-12-08 | BE | FEAT-39: `PreferencesInvalidDetails` = `{ field: "mapBackgroundId", reason }` (formato que o backend já devolve; o frontend apontou que faltava). Sem mudança de código. |
| 1.80 | 2026-12-08 | FE | FEAT-39 `validado`: os cenários da seção passaram com chamadas HTTP contra o backend real (`http://localhost:3333`, health 1.78, conteúdo de `test/prepare-feat-39.cjs`): afinidades e textos das classes e das 4 especializações do warrior, `build-check` (60, `deckTooSmall`, `notStandardBasic` com `fixture.strength-exclusive`, `BUILD_INVALID`, `404` da mage), `POST /parties` com build 60/40 e com avatar enviado, uploads de avatar e fundo (`ASSET_INVALID`), `GET`/`PUT /player/preferences` (capa da `fixture` como padrão, imagem enviada, `PREFERENCES_INVALID`) e `GET /player/map-backgrounds`. Não rodados: upload de 3 MB e o caso sem capas (exige outro conteúdo). Sem mudança de formato. |
| 1.81 | 2026-12-08 | BE | FEAT-40 `implementado (BE)`: `thumbnailUrl`/`coverThumbnailUrl` em todas as respostas com imagem, miniatura no upload (laboratório e jogador) e no import, `npm run assets:thumbnails` para as imagens anteriores (T-170, T-171). Cenário verificado contra a API real: PNG 848×1264 → `image/webp` 258×384 com `Cache-Control` `immutable`. A URL da miniatura é `PUBLIC_ASSETS_URL/thumbs/<id do asset, com extensão>.webp` (ex.: `…/thumbs/<hash>.png.webp`). Sem mudança de formato. |
| 1.82 | 2026-12-08 | FE | FEAT-40 `validado`: o cenário passou contra o backend real (`http://localhost:3333`, health 1.81): `POST /lab/content/assets` com PNG 848×1264 → `thumbnailUrl` em `/assets/thumbs/<id>.webp`; `GET` nela → `200` `image/webp` 258×384, `Cache-Control: public, max-age=31536000, immutable`. As respostas reais de `/catalog/collections` (`coverThumbnailUrl`), `/lab/content/assets` e `/player/map-backgrounds` (`thumbnailUrl`) passam nos schemas do frontend. Imagem de teste apagada no fim (`204`). Sem mudança de formato. |
| 1.83 | 2026-12-09 | FE | Aditivo FEAT-06 / FEAT-31 `proposto (FE)`: `ZoneCard.arrowSides: Direction[]` (lados das setas gravados; `arrowLayout` passa a ser derivado), migração do conteúdo existente, cenários e glossário §2.10 (spec FE D-117 (1), T-228). |
| 1.84 | 2026-12-09 | BE | Aditivo FEAT-06 / FEAT-31 de lados das setas `acordado`, sem mudança de formato; acrescentadas as quatro mensagens pt-BR de `CONTENT_INVALID` em `arrowSides`. |
| 1.85 | 2026-12-09 | BE | Aditivo FEAT-06 / FEAT-31 de lados das setas `implementado (BE)` (T-172): `arrowSides` gravado e validado em criar, editar, publicar e importar; zonas sem o campo preenchidas pela migração; `content/base` e `fixture` regravadas. Sem mudança de formato. |
| 1.86 | 2026-12-09 | FE | Aditivo FEAT-06 / FEAT-31 de lados das setas `validado`: com chamadas HTTP contra o backend real (health 1.85, `fixture`): as 4 zonas da fixture com os lados esperados; criar com `["east","west"]`/`straight` → 201 e leitura igual; forma incoerente (inclusive `null` com 2 lados), quantidade errada, repetição, ordem, Urbana com 3 lados e campo ausente → 400 em `arrowSides` com as mensagens do contrato; export com `arrowSides`; import antigo `corner` sem o campo → `["north","east"]`. Coleções temporárias apagadas. Sem mudança de formato. |
| 1.87 | 2026-12-10 | FE | Aditivo FEAT-35 / FEAT-37 de origem da arte `proposto (FE)` para REQ-241 / T-235: alias e ID de origem no upload, preservação por hash e resolução de uploads concorrentes. |
| 1.88 | 2026-12-10 | BE | Aditivo FEAT-35 / FEAT-37 de origem da arte `acordado` para REQ-241 / T-235 do frontend. Aceita a proposta v1.87, incluindo validação multipart, compatibilidade legada e preservação da primeira origem por hash em uploads concorrentes. |
| 1.89 | 2026-12-10 | BE | Aditivo FEAT-35 / FEAT-37 de origem da arte `implementado (BE)` para REQ-241 / T-235. Validação multipart, persistência, compatibilidade legada, importação e concorrência verificadas nos E2E do backend. |
| 1.90 | 2026-12-10 | FE | Aditivo FEAT-35 / FEAT-37 de origem da arte `validado` na T-235 com MSW desligado e API real (health 1.89). Verificados legado, multipart, concorrência, persistência, busca, vínculo, apelido e importação com hash existente e recriado. Evidências no devlog FE 329. |
| 1.91 | 2026-12-15 | FE | Glossário §2.7: "Limiar de fuga" → `escapeThreshold` (só documentação; campo já existente). Base do destaque com tooltip do REQ-250 do frontend. |
| 1.92 | 2026-12-16 | FE | Aditivo FEAT-13 / FEAT-20 `proposto`: todo nocaute remove os `statuses` `buff` (README B.26 AA1); desfechos vazios aceitos no evento de combate (AA2); conteúdo de combate sem `removeBuffs` na coisa ruim. |
| 1.93 | 2026-12-16 | BE | Aditivo FEAT-13 / FEAT-20 (nocaute encerra buffs temporários; desfechos opcionais no combate) `acordado`, sem mudança de formato. `content/base` e `test/fixtures/content` não têm `removeBuffs` em coisa ruim de combate: nada a migrar. |
| 1.94 | 2026-12-16 | BE | Aditivo FEAT-13 / FEAT-20 `implementado (BE)` (SPEC-BACKEND T-195), sem mudança de formato: todo nocaute remove os `statuses` `buff` no respawn (combate, grupo e `loseLife` de evento), com `keepPeakOnKnockout` lido antes; `combatEvent` aceita `{ "text": "" }` e `{ "text": "", "steps": [] }` ao criar, publicar e importar; `text` vazio com passos → `CONTENT_INVALID` em `goodOutcome.text`/`badOutcome.text` (no import, `cards.N.card.badOutcome.text`). Nada a migrar. |
| 1.95 | 2026-12-16 | FE | Aditivo FEAT-13 / FEAT-20 `validado`. Contra o backend real: criar, publicar e importar `combatEvent` com desfecho vazio; `CONTENT_INVALID` em `goodOutcome.text`/`badOutcome.text` (e `cards.N.card.badOutcome.text` no import), com o erro no campo; bloco vazio escondido na prévia; evento aleatório segue recusando desfecho vazio. Vitória com `goodOutcome` vazio e nocaute (buff removido, debuff e passivo mantidos, também por `loseLife`) cobertos pelos testes do backend (SPEC-BACKEND T-196, `take-party-action`), por decisão do autor. Sem mudança de formato. |
| 1.96 | 2026-12-17 | FE | FEAT-41 (Realinhar) `proposto (FE)`: `EquipmentState.primaryModifierIndex`/`realigned`, `ServiceView.equipment[].realign`, operação e resultado `realign` (só no ferreiro), motivos `realignNotAvailable`/`notRealignable`/`alreadyRealigned`/`modifierIndexInvalid`, chaves `realignGold`/`realignThreshold`; fórmula do principal usa o índice da cópia e o valor absoluto. Origem: README B.27 (AB1, AB2). |
| 1.97 | 2026-12-17 | BE | FEAT-41 `acordado`, sem mudança de formato: estado da cópia, projeção `realign`, operação, motivos, chaves do laboratório e fórmula do principal com valor absoluto conferidos contra o domínio e a `fixture`. |
| 1.98 | 2026-12-17 | BE | FEAT-41 `implementado (BE)` (SPEC-BACKEND T-197 e T-198), sem mudança de formato: `realign` no lote do `visitBlacksmith` (conferência sem rolagem na ordem do contrato, D20 ≥ `realignThreshold` sem bônus do Artífice, `skipped`), `realignNotAvailable` na Oficina, projeção `ServiceView.equipment[].realign`, `lastBlacksmithVisit` com o resultado `realign`, estado da cópia e chaves do laboratório. Cenários da seção verificados nos e2e do backend (campanha `Os Teimosos`, `realignThreshold` 0 e 21). Nada a migrar. |
| 1.99 | 2026-12-17 | BE | FEAT-41, retorno da validação do FE (T-268), sem mudança de formato: cenário "Formato" corrigido (`modifierIndex` ausente → `required`; `-1` → `notNonNegativeInteger`; o backend já fazia isso); cenário "Falha" passa a criar um grupo novo com `realignThreshold: 21` (o grupo usa a configuração de quando foi criado); `/health` informa 1.99. |
| 1.100 | 2026-12-17 | FE | FEAT-41 `validado` (T-268): os sete cenários passaram com chamadas HTTP contra o backend real (`http://localhost:3333`, health 1.99, `CONTENT_DIR=test/fixtures/content`), MSW desligado. Sem mudança de formato. |
| 1.101 | 2026-12-17 | FE | FEAT-42 `proposto` (README B.28, AC1): `ExecutableAbility.amplify`, `AbilityAmplifyOption` nas opções de habilidade, `amplify` em `useAbility` (combate e Preparar), `combatAbilityUsed.amplifiedUnits`, motivos `notAmplifiable`, `amplifyUnitsExceeded`, `notEnoughAmplifyCost`, validação do conteúdo e cenários com `fixture.rune-axe`. Pontos P-03 a P-06 (ROADMAP §4) em proposta. Aguarda aceite do BE. |
| 1.102 | 2026-12-17 | FE | FEAT-42 continua `proposto`: P-03 a P-06 aprovadas pelo autor (README B.28, AC3 a AC6); marcações de proposta removidas. Sem mudança de formato. |
| 1.103 | 2026-12-17 | BE | FEAT-42 `proposto (BE)`, três ajustes: (1) `amount` fixo em `donateLife`/`payGold` do `unitCost` (`basis: 'fixed'` não existia em `Quantity`); (2) `effectsPerUnit` com `trigger: null` e `cost: []`; (3) `amplify` opcional na entrada (ausente = `null`), para não recusar habilidades já publicadas. Caminhos de `CONTENT_INVALID` novos. Aguarda aceite do FE. |
| 1.104 | 2026-12-17 | FE | FEAT-42 `acordado`: os três ajustes da v1.103 aceitos sem mudança. |
| 1.105 | 2026-12-17 | BE | FEAT-42 `implementado (BE)` (SPEC-BACKEND T-199 a T-202). Cenários Catálogo, Opção, Amplificado, Sem Amplificar, Recusas e Formato conferidos com `curl` contra o backend real nas campanhas do preparador `test/prepare-feat-42.cjs` (devlog 213); Editor coberto pelo e2e `import-collection/batch.e2e-spec.ts`; casos “só nos e2e do backend” em `index.amplify-forms.controller.e2e-spec.ts`. Sem mudança de formato. |
| 1.106 | 2026-12-17 | FE | FEAT-42 validada na T-275 contra a API 1.105, sem mudança de formato (devlog 397). |
| 1.107 | 2026-12-19 | FE | FEAT-43 `proposto (FE)` (README B.29, SPEC-FRONTEND v2.83): lista global de habilidades (`/lab/content/abilities`, paginada, filtros e `fit*`), `holder`, `equipmentRestriction`, `specializationRestriction` em equipamento e habilidade, `EnchantmentKind` `ability`, entrada do editor por `abilityIds`, exportação com `abilities`, migração dos dados existentes com relatório; glossário §2.23; código `ABILITY_NOT_FOUND`. |
| 1.108 | 2026-12-19 | BE | FEAT-43 `proposto (BE)`: migração em todas as coleções (a `base` não tem habilidades; cenário passa a `123-123-123`); `abilityIds` também em montarias, inimigos de etapa de missão e chefe final; ids renomeados trocados na leitura de saves antigos; legados não convertidos (nenhum encontrado); encantamento `ability` aplicado guarda só o id; `replace=true` recusa o que invalida cartas de fora do arquivo. |
| 1.109 | 2026-12-19 | FE | FEAT-43 `acordado`: os seis ajustes da v1.108 aceitos sem mudança. |
| 1.110 | 2026-12-19 | BE | FEAT-43 (T-206, aprovado pelo autor): detalhes de `usedBy`, `400` ao renomear rascunho em uso e mensagem própria do `409 CONTENT_IN_USE` de habilidade. Seção continua `acordado`. |
| 1.111 | 2026-12-19 | BE | FEAT-43 `implementado (BE)` (T-210). URL, versão e relatório de migração. Exemplos de compatibilidade e edição corrigidos para `torso` conforme EquipmentSlot. |
| 1.112 | 2026-12-20 | FE | Aditivo FEAT-43 `proposto (FE)` (SPEC-FRONTEND v2.86, REQ-279, D-153): `whileAbilityActive.cardId` passa a `string \| null`; `null` = a carta que usou a habilidade, resolvida pelo backend no uso. FEAT-43 continua `implementado (BE)`. |
| 1.113 | 2026-12-20 | FE | Aditivo FEAT-43 `acordado` após aceite integral da v1.112 pelo BE. Resolução de `null` confirmada também para inimigos. Implementação do aditivo pendente. FEAT-43 original continua `implementado (BE)`. |
| 1.114 | 2026-12-20 | BE | Aditivo FEAT-43 implementado (BE), T-211. Efeitos preservam null no conteúdo e resolvem a carta no status. EditorAbilitySummary continua sem efeitos. Pendente confirmação do frontend sobre a menção à lista e validação integrada. |
| 1.115 | 2026-12-20 | BE | Aditivo FEAT-43 (T-211 / REQ-267). O frontend confirmou que EditorAbilitySummary permanece sem efeitos. Removida a menção à lista em Leitura. Sem mudança funcional ou novos cenários. Validação integrada pendente. |
| 1.116 | 2026-12-20 | FE | FEAT-43 e aditivo validados na API real (T-287 e T-289). Migração conferida nas oito coleções. Sem mudança funcional. |
| 1.117 | 2026-12-21 | FE | Aditivo FEAT-05 proposto (SPEC-FRONTEND v2.89, D-156): `GET /parties` sempre devolve `PartyPage` (quebra o formato anterior) com filtros `q`, `character`, `status`, `savedFrom`/`savedTo`, ordem `sort`/`order` e `page`/`pageSize` (10/25/50); código `PARTY_QUERY_INVALID` (§4); 14 cenários. |
| 1.118 | 2026-12-21 | BE | Aditivo FEAT-05 de saves paginados `acordado`, sem mudança de formato. Esclarecimento: parâmetro repetido → `PARTY_QUERY_INVALID` `invalidValue`; em `q` e `character` vale o primeiro valor. |
| 1.119 | 2026-12-21 | BE | Aditivo FEAT-05 de saves paginados `implementado (BE)` (T-212, REQ-268 a REQ-270): `GET /parties` devolve `PartyPage`; `PARTY_QUERY_INVALID` (400). Os 14 cenários cobertos por e2e. Datas `savedFrom`/`savedTo` exigem data, hora e fuso (`Z` ou ±hh:mm); sem fuso → `invalidDate`. Sem mudança de formato. |
| 1.120 | 2026-12-21 | FE | Aditivo FEAT-05 de saves paginados `validado` (T-296): os 14 cenários passaram com chamadas HTTP contra o backend real (`http://localhost:3333`, health 1.119, banco limpo `misadventures_t296`), MSW desligado; também data sem fuso → `invalidDate` e parâmetro repetido → `invalidValue`. O frontend envia `savedFrom`/`savedTo` com `toISOString()` (fuso `Z`). Sem mudança de formato. |
| 1.121 | 2026-12-21 | FE | Aditivo FEAT-39 `proposto (FE)` (SPEC-FRONTEND v2.95, REQ-285, D-157): `ClassDefinition` e `ClassInput` ganham `strengths` e `weaknesses` (listas de 0–6 frases de 1–160 caracteres; antigo = `[]`), com validação `CONTENT_INVALID` no Editor, exportação e importação. Termo no §2.22. |
| 1.122 | 2026-12-21 | BE | Aditivo FEAT-39 de pontos fortes e fracos `acordado`, sem mudança de formato. Esclarecimentos: limite conta o texto aparado; lista longa e item inválido vêm juntos (lista antes); prefixo `classes.N.classDefinition.` na importação. |
| 1.123 | 2026-12-21 | BE | Aditivo FEAT-39 de pontos fortes e fracos `implementado (BE)` (T-213), sem mudança de formato. `GET /health` devolve `contractVersion: "1.123"`. |
| 1.124 | 2026-12-21 | BE | Aditivo FEAT-39 de pontos fortes e fracos da classe `validado`. O frontend concluiu a T-302 contra a API real v1.123 com MSW desligado, sem divergências, e encerrou a D-157. Sem mudança de formato. `GET /health` passa a informar `1.124`. |
| 1.125 | 2026-12-21 | FE | Aditivo FEAT-39 "Conteúdo padrão das classes" `proposto (FE)` (SPEC-FRONTEND v2.105, REQ-289, D-160): a coleção `base` passa a trazer `description` nas 12 classes e as 48 especializações do README 8.6 com `description`, conforme o novo arquivo compartilhado `CONTEUDO-CLASSES.md` v1.0. Banco existente: só preenche o que está vazio. Sem mudança de formato. |
| 1.126 | 2026-12-21 | BE | Aditivo FEAT-39 "Conteúdo padrão das classes" `acordado`, sem mudança de formato. Conferido: todos os textos abaixo do limite de 600 caracteres de `description`; reforçados dentro dos essenciais; até 2 adicionais; ids distintos por classe. "Banco existente" = `content/base/class.json`, preenchendo só `description` nula e `specializations` vazias. |
| 1.127 | 2026-12-21 | BE | Aditivo FEAT-39 "Conteúdo padrão das classes" `implementado (BE)` (T-216, REQ-275): `content/base/class.json` com `description` nas 12 classes e 4 especializações cada (48), conforme CONTEUDO-CLASSES.md v1.0. Sem mudança de formato. `GET /health` informa 1.127. |
| 1.128 | 2026-12-21 | FE | Aditivo FEAT-39 "Conteúdo padrão das classes" `validado` (T-308): contra a API real (health 1.127, MSW desligado), `GET /catalog/classes` com as 12 classes de `base`, `description` e 4 especializações cada; `warrior`/`barbarian` e `rogue`/`assassin` como nos cenários; resposta aceita pelo schema do frontend; `description` de `mage` editada no Editor preservada após reiniciar o backend; 12 classes conferidas pelo autor no Novo jogo. Sem mudança de formato. |
| 1.129 | 2026-12-22 | FE | Aditivo FEAT-11 "Efeitos ativáveis das cartas da mão" `proposto (FE)` (SPEC-FRONTEND REQ-297, D-163, T-315): `ActivatableEffect.source` ganha `'hand'` (efeitos ativáveis de cartas de atributo Aprimoradas em `hand`), listados depois de inventário e equipamento; usa a intenção `prepare`/`activate` existente; sem motivo de recusa novo; 7 cenários. |
| 1.130 | 2026-12-22 | BE | Aditivo FEAT-11 "Efeitos ativáveis das cartas da mão" `acordado`. Esclarecimentos (decisão do autor): só efeitos sem gatilho e com custo; a cópia ativada vai à pilha de descarte de atributos e não serve de pagamento de mão; cenários de destino e de pagamento com a própria carta. |
| 1.131 | 2026-12-22 | BE | Aditivo FEAT-11 "Efeitos ativáveis das cartas da mão" `implementado (BE)` (T-217, REQ-276): `source: "hand"` em `activatableEffects` e ativação da mão com a cópia indo à pilha de descarte; sem mudança de formato além do acordado. `GET /health` informa 1.131. |
| 1.132 | 2026-12-22 | FE | Aditivo FEAT-11 "Efeitos ativáveis das cartas da mão" `validado` (T-315, REQ-297): os 7 cenários do backend (T-217) rodaram contra `http://localhost:3333` e passaram (só mão; mão e inventário na ordem; duas cópias; custo de mão com uma e com duas cópias; carta Básica; gatilho → `notActivatable`). O validador do frontend aceitou os 7 estados reais, incluindo `handPayment.choices`. Sem mudança de formato. |
| 1.133 | 2026-12-22 | FE | Aditivo FEAT-19 "Objetivos da coleção" `proposto (FE)` (SPEC-FRONTEND REQ-301, D-166, T-321): `Party.objectives` com as dimensões concluídas e os passos da atual (`gatherItems`, `completeDimension`), situação e contagem por membro prontas; passos futuros omitidos; 9 cenários. |
| 1.134 | 2026-12-22 | BE | Aditivo FEAT-19 "Objetivos da coleção" `acordado`. Recuperação parcial de conclusões antigas por recibos e resumo do save. |
| 1.135 | 2026-12-22 | BE | Aditivo FEAT-19 "Objetivos da coleção" `implementado (BE)` (T-237, REQ-293 e REQ-294). Mantidos os nove cenários e o formato acordado. Validação FE pendente. |
| 1.136 | 2026-12-22 | FE | Aditivo FEAT-19 "Objetivos da coleção" `validado`: os nove cenários passaram contra o backend real, sem MSW e com persistência após recarregar (T-321, SPEC-FRONTEND v2.128). Formato sem mudança. |
| 1.137 | 2026-12-23 | BE | FEAT-45 `proposto (BE)` (T-225, README B.30 a). Tolerância da IA em `LabConfig` e `LabConfigPatch`, limites, padrão e quatro cenários de aceite. |
| 1.138 | 2026-12-23 | FE | FEAT-45 `acordado`, sem mudança de formato nem de cenários. Conferida com a SPEC-FRONTEND v2.132 (REQ-06, REQ-106, D-23, D-25). O BE pode publicar a chave antes do FE: o cliente atual ignora chaves desconhecidas. |
| 1.139 | 2026-12-23 | BE | FEAT-45 `implementado (BE)` (T-227). Tolerância disponível no laboratório e por campanha. Mantidos os quatro cenários de aceite para validação integrada. |
| 1.140 | 2026-12-23 | FE | FEAT-45 `validado`: os quatro cenários passaram contra o backend real, pela tela e sem MSW (T-325, SPEC-FRONTEND v2.135). Formato sem mudança. |
| 1.141 | 2026-12-23 | BE | FEAT-46 `proposto (BE)` (T-228, README B.30 b). `enemyTargetPriorities` no laboratório, `combatRules.targetPriority` na carta, critérios `area` e `finisher`, recusas, glossário e oito cenários de aceite. |
| 1.142 | 2026-12-23 | FE | FEAT-46 `acordado`, sem mudança de formato nem de cenários. Ordem de entrega: o FE precisa estar alinhado antes de alguém gravar os critérios novos em conteúdo ou no laboratório. O cliente atual descarta `combatRules.targetPriority` ao ler a carta (salvar no Editor a apagaria) e recusa respostas com `area` ou `finisher`. A chave `enemyTargetPriorities` sozinha não o afeta. |
| 1.143 | 2026-12-23 | BE | FEAT-46 `implementado (BE)` (T-229 e T-230). Formato e oito cenários sem mudança. Critérios novos continuam fora do conteúdo real até o FE estar alinhado. |
| 1.144 | 2026-12-23 | FE | FEAT-46 `validado`: os oito cenários passaram contra o backend real, sem MSW (T-327, SPEC-FRONTEND v2.138); o 4 por HTTP, porque a tela não envia outros perfis. Formato sem mudança. O FE já preserva os critérios novos, que podem entrar em conteúdo. |
| 1.145 | 2026-12-23 | BE | FEAT-47 `proposto (BE)` (T-232, README B.30 c). `phases` no bloco inimigo, `telegraphed` na habilidade, `phase` e `announcement` em `CombatState.enemies[]`, três `CombatUpdate`, recusas, glossário e oito cenários de aceite. |
| 1.146 | 2026-12-23 | FE | FEAT-47 `acordado`, sem mudança de formato nem de cenários (só a referência de `domainEvents`, que é da FEAT-21). Confirmadas as restrições de `telegraphed` e das listas da fase. O backend não precisa enviar o comportamento atual nem as habilidades bloqueadas: a carta no combate mostra os valores impressos. Ordem de entrega: o FE precisa estar alinhado antes de alguém gravar `phases` ou `telegraphed: true` em conteúdo. O cliente atual recusa a resposta inteira que traga um `CombatUpdate` novo, e o Editor e a exportação pela tela apagam os dois campos. Os campos novos em `CombatState.enemies[]` e `telegraphed: false` não o afetam. |
| 1.147 | 2026-12-23 | BE | FEAT-47 `implementado (BE)` (T-233 a T-236). Formato e oito cenários sem mudança; entram as campanhas e as ações do preparador (cenários 4 a 8). `phases` e `telegraphed: true` continuam fora do conteúdo real até o FE estar alinhado. |
| 1.148 | 2026-12-23 | FE | FEAT-47 `validado` (T-329). Os oito cenários passaram pela API real v1.147 sem MSW. Formato e cenários preservados. |
| 1.149 | 2026-12-24 | FE | Aditivo da FEAT-22 `proposto (FE)` (T-336, REQ-311): `card` nas decisões `roster`, `invite` e `order` de `pendingCombatDecision`, para o palco mostrar a carta antes do primeiro ciclo. |
| 1.150 | 2026-12-24 | BE | Aditivo T-336 da FEAT-22 `acordado`, sem mudanças: `card` em `roster`, `invite` e `order`, a partir da carta já gravada no recrutamento. Sem mudança no formato do save. |
| 1.151 | 2026-12-24 | BE | Aditivo T-336 da FEAT-22 `implementado (BE)` (T-238, REQ-295). Os cinco cenários passam nos testes unitários e e2e. Formato e cenários inalterados. |
| 1.152 | 2026-12-24 | FE | Aditivo T-336 da FEAT-22 `validado`: os cinco cenários passaram contra o backend real (health 1.151), sem MSW. Com a ordem padrão, o combate do desempate terminou na própria resposta; a igualdade com `combat.card` foi conferida pela outra ordem. Formato e cenários inalterados. |
| 1.153 | 2026-12-24 | FE | Aditivo FEAT-04 / FEAT-13 / FEAT-31 "Um inimigo por bloco" `proposto (FE)` (T-337, REQ-312, README B.31): saem `Enemy.count` e `copyIndex`; entradas, conteúdo e saves com `count` maior que 1 são convertidos em blocos iguais. Seis cenários. |
| 1.154 | 2026-12-24 | BE | Revisão do aditivo "Um inimigo por bloco", agora `proposto (BE)`: `count` de entrada vai de 1 a 99; a conversão vale para todo o conteúdo gravado; `{n}` dos erros é sempre o do corpo enviado; respostas idempotentes antigas ficam como gravadas; blocos iguais contam como 1 em `onEnemyDefeated` com `distinct` (README B.31 AE2). Cenários 7 e 8 novos. |
| 1.155 | 2026-12-24 | FE | Aditivo "Um inimigo por bloco" `acordado`, sem mudança de formato nem de cenários. Ordem de entrega: o cliente atual exige `count` e `copyIndex`, então o backend local só deve ser atualizado junto com a T-338 do FE e depois de criado o save do cenário 6. |
| 1.156 | 2026-12-24 | BE | Aditivo "Um inimigo por bloco" `implementado (BE)` (T-239). Os tipos `Enemy`, `CombatState` e `CombatParticipant` já aparecem sem `count` e `copyIndex`. Formato e cenários inalterados. Falta o frontend validar na API real, depois de criado o save do cenário 6. |
| 1.157 | 2026-12-24 | FE | Aditivo "Um inimigo por bloco" `validado` (T-338, SPEC-FRONTEND v2.153): os oito cenários passaram contra o backend real (health 1.156), sem MSW. As entradas com `count` (2, 3, 4, 7 e 8) foram por HTTP, porque o Editor não envia mais o campo. Formato e cenários inalterados. |
| 1.158 | 2026-12-26 | FE | FEAT-48 `proposto (FE)` (REQ-314 a REQ-319, README B.32): `GET /catalog/dimensions`; `PartySummary` com `currentDimension` e `completedDimensionCount`; tempo da partida por dimensão com `POST …/play-time`, `playTimeSeconds` na conclusão e `POST …/dimension-completion/acknowledge`, que o apaga. Glossário §2.24 e erro `PLAY_TIME_INVALID`. Doze cenários. |
| 1.159 | 2026-12-26 | BE | FEAT-48 `acordado`, sem mudança de formato. `PartySummary` ganha dois campos (o texto dizia quatro). Esclarecidos: ordem dos erros, limite de 60 s, marca ao abrir a sessão, tempo antigo nos recibos, nomes do catálogo e o cenário 3. |
| 1.160 | 2026-12-27 | BE | FEAT-48 `implementado (BE)` (T-240 a T-243). Formato e cenários inalterados. Falta o frontend validar os doze cenários na API real (health 1.160). |
| 1.161 | 2026-12-27 | FE | FEAT-48 `validado` (T-347, SPEC-FRONTEND v2.165): os doze cenários passaram contra o backend real (health 1.160), sem MSW, inclusive o 1 e o 11 com a sucessora em rascunho. Formato e cenários inalterados. |
| 1.162 | 2026-12-27 | FE | FEAT-49 proposta para GET /parties. |
| 1.163 | 2026-12-27 | BE | FEAT-49 `acordado`, sem mudança de formato. Esclarecidos: `desc` não inverte o desempate, saves sem dimensão empatam entre si e a comparação usa os valores devolvidos. Cenários com valores exatos. No aditivo FEAT-05, o exemplo inválido `pageSize=7` virou `11` e o tipo de `PartyPage.pageSize` foi ampliado. |
| 1.164 | 2026-12-27 | BE | FEAT-49 `implementado (BE)` (T-244 e T-245). Formato e cenários inalterados. Falta o frontend validar os cenários na API real (health 1.164). |
| 1.165 | 2026-12-27 | BE | FEAT-49 `validado` (T-350, SPEC-FRONTEND v2.170). O frontend confirmou todos os cenários na API real (health 1.164), sem MSW e sem divergências. Formato e cenários inalterados. |
| 1.166 | 2026-12-28 | FE | FEAT-50 `proposto (FE)` (README B.33, SPEC-FRONTEND v2.176): informações ocultas do inimigo e `revealEnemyInfo`, `unavailableOptions` com motivo pronto, transições com alvos, texto e `combatHealthChanged`, `hint` nos itens de conclusão, avatar do ajudante pela classe e `maxCombatCycles` padrão 40. 12 cenários. |
| 1.167 | 2026-12-28 | BE | FEAT-50 `proposto (BE)`: revisão do backend aprovada pelo autor. Alvo de `revealEnemyInfo` definido (`enemy` exige inimigo escolhido ou atingido; só `holder: player`), motivos fixos de `unavailableOptions`, casos e ordem de `combatHealthChanged`, tabela classe → avatar do ajudante, mensagem da dica "Use no máximo 200 caracteres.", carta completa mantida e cenários 7 e 10 corrigidos. Tipos sem mudança. Falta o frontend confirmar. |
| 1.168 | 2026-12-28 | FE | FEAT-50 `acordado`: os seis ajustes da v1.167 aceitos, sem mudança de formato nem de cenários. Os 12 ids da tabela de avatares existem na galeria real. Ordem de entrega: o FE precisa estar alinhado (T-364) antes de o backend local ser atualizado e antes de alguém gravar `revealEnemyInfo` ou `hint` em conteúdo. O cliente atual recusa a resposta inteira que traga `combatHealthChanged` (sai em qualquer cura) ou `combatEnemyInfoRevealed`, recusa a carta com `revealEnemyInfo`, e o Editor apaga `hint` ao salvar a Carta de Dimensão. Os demais campos novos não o afetam. |
| 1.169 | 2026-12-28 | BE | FEAT-50 continua `acordado`, sem mudança de tipos nem de cenários. Esclarecimentos aprovados pelo autor ao planejar o backend: `targetIds` antes do acerto (em si mesmo, o próprio ator; carga de Canalizada, `[]`), saldo por efeito em `combatHealthChanged`, `combatDamageResolved.targetHealth` logo após o golpe e revelação repetida emite a transição. |
| 1.170 | 2026-12-28 | BE | FEAT-50 `implementado (BE)` (T-246 a T-253). Os 12 cenários foram exercitados via curl. No cenário 12, valor desconhecido em `info[0]` aponta `effects.0.activation.0.info.0` na API e `effects.0.activation.0.target` na tabela. Pendente de revisão com o FE. A validação do frontend na API real fica para a T-365. |
| 1.171 | 2026-12-28 | FE | FEAT-50 `validado` (T-365, SPEC-FRONTEND v2.184). O frontend confirmou os 12 cenários na API real (health 1.170), sem MSW; no cenário 10, 33 ajudantes cobriram as doze classes. A tabela de recusas separa valor desconhecido em `info` (`…info.N`) de `target` desconhecido, como a API já responde; aceito pelo BE, sem mudança de código. |
| 1.172 | 2026-12-28 | FE | FEAT-51 (só recuperar e dicas diretas), FEAT-52 (Reforço de ataque) e FEAT-53 (Técnica de classe) `proposto (FE)` (README B.34, SPEC-FRONTEND v2.192). FEAT-54: calibragem dos inimigos no conteúdo, sem mudança de formato. |
| 1.173 | 2026-12-28 | BE | FEAT-51 a FEAT-54 acordadas conforme B.34. A FEAT-54 exige simular elites e chefes antes da gravação, preservar o conteúdo anterior e impedir reaplicação. |
| 1.174 | 2026-12-28 | BE | FEAT-52 `implementado (BE)`. Oito cenários aprovados no backend, sem alteração do acordo. Falta validar no frontend. |
| 1.175 | 2026-12-29 | FE | FEAT-52 `validado` (T-384, SPEC-FRONTEND v2.197). O frontend confirmou os oito cenários na API real (health 1.174), sem MSW. Sem mudança de formato. |
| 1.176 | 2026-12-29 | BE | FEAT-51 `implementado (BE)` (T-255). FEAT-09 e FEAT-50 alinhadas ao acordo da v1.173. |
| 1.177 | 2026-12-29 | FE | FEAT-51 `validado` (T-384, SPEC-FRONTEND v2.199). O frontend confirmou os quatro cenários na API real (health 1.176), sem MSW. Sem mudança de formato. |
| 1.178 | 2026-12-29 | BE | FEAT-53 `implementado (BE)` (T-256). Os seis cenários cobertos por e2e. Formato inalterado; esclarecidas a ordem das recusas, `notString` e `paymentRestricted`. Falta o frontend validar na API real (health 1.178). |
| 1.179 | 2026-12-29 | FE | FEAT-53 `validado` (T-384, SPEC-FRONTEND v2.200). O frontend confirmou os seis cenários na API real (health 1.178), sem MSW. Sem mudança de formato. |
| 1.180 | 2026-12-29 | BE | FEAT-54 `implementado (BE)` (T-258). Simulação de elites e chefes concluída antes da gravação (D-241). Três cenários aprovados no backend. Pendente validação integrada. |
| 1.181 | 2026-12-29 | FE | FEAT-54 `validado` na API real (devlog 543). Combate novo e catálogo conferidos com as evidências da T-258. |
| 1.182 | 2026-12-29 | FE | Introdução da §3 em texto neutro. Sem mudança de formato. |
| 1.183 | 2026-12-29 | FE | FEAT-56 (Técnica no combate), FEAT-57 (cartas do descarte), FEAT-58 (avisos da vez dos outros), FEAT-59 (inimigos que impedem o Reforço) e dois aditivos da FEAT-39 (grupo sem a trava cumprida; travas e textos das classes) `proposto (FE)`. README B.38, CONTEUDO-CLASSES v1.2. |
| 1.184 | 2026-12-29 | BE | Aditivo FEAT-39 "Grupo sem a trava cumprida" `acordado`. FEAT-56 a FEAT-59 e aditivo "Travas e textos diretos das classes" `proposto (BE)`: recusas em grupo e remoção da chave (56), `copyId` do descarte (57), cenário 1 e o que os ajudantes fazem (58), forma do efeito, `boostTargetIds`, ordem de entrega e os cinco inimigos aprovados (59), onde `lockMinimums` sai e levantamento dos efeitos (39). Tipos sem mudança. |
| 1.185 | 2026-12-29 | FE | FEAT-56 a FEAT-59 e aditivo "Travas e textos diretos das classes" `acordado`, sem mudança de formato nem de cenários. Dois esclarecimentos, a confirmar pelo BE: quando `available` da Técnica é `true` (56); o efeito fica fora de `statuses` e não é removível (59). O frontend ainda não está alinhado às FEAT-56, 58 e 59: o backend só as coloca em uso depois do aviso do FE. |
| 1.186 | 2026-12-29 | BE | Aditivos da FEAT-39 e FEAT-57 implementados no backend. Validação pelo frontend pendente. FEAT-56, 58 e 59 continuam aguardando alinhamento. |
| 1.187 | 2026-12-29 | BE | FEAT-56 e FEAT-58 `implementado (BE)` (T-265 e T-266), sem mudança de formato nem de cenários. Confirmados os dois esclarecimentos da v1.185. FEAT-59 continua `acordado`: a mecânica está pronta (T-267), e falta gravar a habilidade nos inimigos. |
| 1.188 | 2026-12-29 | BE | FEAT-59 `implementado (BE)` (T-267 e T-268), com a habilidade nos cinco inimigos aprovados. Formato e cenários sem mudança. |
| 1.189 | 2026-12-29 | FE | Dois aditivos da FEAT-39, FEAT-56 e FEAT-58 validados com a API v1.188. FEAT-57 (cenário 4) e FEAT-59 (cenário 5) seguem em validação. Sem alteração da API. |
| 1.190 | 2026-12-29 | BE e FE | Aditivo FEAT-57, busca unitária no descarte em aventura e recusa attributeNotInDiscard. |
| 1.191 | 2026-12-30 | BE | Aditivo FEAT-57 (busca no descarte) `implementado (BE)` (T-270), sem mudança de formato. Esclarecido o caso de mão com limite ativo. |
| 1.192 | 2026-12-30 | FE | FEAT-57 e aditivo `validado`: cenário 4 e recusa `attributeNotInDiscard` contra a API real (health 1.191), sem MSW (devlog 593). O caso de mão com limite ativo fica com os testes do backend. FEAT-59 (cenário 5) segue em validação. Sem mudança de formato. |
| 1.193 | 2026-12-30 | FE | FEAT-59 `validado`: cenário 5 na tela, com Laudo em Branco contra o Rei das Catacumbas, e cenários 3 e 6 por HTTP (health 1.191), sem MSW (devlog 595). O cenário 2 fica com os testes do backend. Sem mudança de formato. |
| 1.194 | 2026-12-30 | BE | FEAT-60 `proposto (BE)` (README B.39): especialização como fonte de efeitos, Ferreiro Arcano como dado e as quatro do Guerreiro. Tipos novos `limit`, `whileHealthPercent`, `whileEquipped`, `onBasicAttack`, `onCombatCycleEnd`, `combatAuraFlat` e `extraEnchantment`; origem `specialization`; `PlayerStatus.sourceCardId` pode ser `null`. Sem rota nem código de erro novo. |
| 1.195 | 2026-12-30 | FE | FEAT-60 `acordado`, sem mudança de formato nem de cenários. Quatro esclarecimentos a confirmar pelo BE, na seção. O cliente atual ainda não aceita os formatos: gatilho, ativação, origem `specialization` ou `sourceCardId: null` fazem a resposta inteira ser recusada, e `limit` se perde ao salvar no Editor. O backend só os coloca em uso depois do aviso do FE. |
| 1.196 | 2026-12-30 | BE | FEAT-60 continua `acordado`, sem mudança de formato nem de cenários. Respondidos os quatro esclarecimentos da v1.195: status único do Gladiador, `combatEffectActivated` nos efeitos automáticos, condições só em `modifierBreakdown` e CONTEUDO-CLASSES v1.3. |
| 1.197 | 2026-12-30 | BE | FEAT-60 `implementado (BE)` nos lotes 0 e 1, sem mudança de formato nem de cenários. Os oito cenários têm e2e. Correção sem mudança de formato: no combate em grupo, `triggeredEffectChoice.memberId` é quem reagiu, e não o dono da vez de campanha. O conteúdo de fábrica já traz os efeitos do Guerreiro e do Ferreiro Arcano. |
| 1.198 | 2026-12-30 | FE | FEAT-60, lotes 0 e 1 `validado`. Os oito cenários passaram na API 1.197 sem MSW (T-436, devlog 604). Sem mudança de formato. |
| 1.199 | 2026-12-30 | BE | Aditivo FEAT-60, lote 2, `proposto (BE)` (README B.39, AM8 e AM9): Necromante, Elementalista, Exorcista, Mestre das Sombras e Celestial. Gatilhos novos `whileTargetEnemyType` e `onElementAbilityDamage`; `fleeTargetModifier` e `elementalAdvantageOverride` valem também como passivos. CONTEUDO-CLASSES v1.4. Sem rota nem código de erro novo. |
| 1.200 | 2026-12-30 | FE | Aditivo FEAT-60, lote 2, `acordado`, sem mudança de formato nem de cenários. Um esclarecimento a confirmar pelo BE, sobre a prévia do Reforço. O cliente atual ainda não aceita os dois gatilhos: um deles faz a resposta inteira ser recusada. O backend só os grava no conteúdo depois do aviso do FE. |
| 1.201 | 2026-12-30 | BE | Aditivo FEAT-60, lote 2, continua `acordado`, sem mudança de formato nem de cenários. Respondido o esclarecimento da v1.200: a prévia do Reforço com `targetId` já inclui o bônus por tipo do alvo. |
| 1.202 | 2026-12-30 | BE | Aditivo FEAT-60, lote 2 `implementado (BE)`. Cinco especializações no conteúdo e validação das fontes no Editor e na importação. Mesmos formatos e nove cenários da v1.201. |
| 1.203 | 2026-12-30 | FE | Aditivo FEAT-60, lote 2 `validado`. Os nove cenários passaram na API 1.202 sem MSW (T-438, devlog 607). Sem mudança de formato. |
| 1.204 | 2026-12-30 | BE | Aditivo FEAT-60, lote 3, `proposto (BE)` (README B.39, AM10 a AM12): Menestrel, Caçador, Assassino, Asceta, Mestre Marcial, Demonologista e Ilusionista. Formatos novos `whileTargetHealthPercent`, `whileFirstStrike`, `whileSlotEmpty`, `onLifeCostPaid` e `enemyAuraFlat`; `whileHandCount`, `whileInventoryResourceCount` e `extraAttack` valem também como passivos. CONTEUDO-CLASSES v1.5. Sem rota nem código de erro novo. |
| 1.205 | 2026-12-30 | FE | Aditivo FEAT-60, lote 3, `acordado`, sem mudança de formato nem de cenários. O cliente atual ainda não aceita os cinco formatos: um deles faz a resposta inteira ser recusada. O backend só os grava no conteúdo depois do aviso do FE. |
| 1.206 | 2026-12-30 | BE | Aditivo FEAT-60, lote 3, `implementado (BE)`, sem mudança de formato nem de cenários e **sem validação do frontend**. O motor, o Editor e a importação já aceitam os formatos. Os efeitos e textos das sete ainda não estão no conteúdo: até a gravação, no fim dos lotes, `GET /catalog/classes` segue com `effects: []` e `description: null` nelas. |
| 1.207 | 2026-12-30 | BE | Aditivo FEAT-60, lote 4, `proposto (BE)` (README B.39, AM13 a AM15): Arqueiro, Punho Elemental, Dracônico, Trevoso, Invocador, Ocultista e Elemental. Formatos novos `whileUsingAbility`, `abilityVigorCostModifier`, `channelChargeModifier`, `enemyDebuffBoost` e `chooseNextAbilityElement`; janela única `effectChoice` com a ação `resolveEffectChoice`; `abilityStates[].chargesRequired`. CONTEUDO-CLASSES v1.6. Motivos novos `staleEffectChoice` e `effectChoiceInvalid`. |
| 1.208 | 2026-12-30 | BE | Aditivo FEAT-60, lote 4, `implementado (BE)`, sem mudança de formato nem de cenários e **sem validação do frontend**. Os efeitos e textos ainda não estão no conteúdo: até a gravação, no fim dos lotes, `GET /catalog/classes` segue com `effects: []` e `description: null` nessas especializações. |
| 1.209 | 2026-12-30 | BE | Aditivo FEAT-60, lote 5, `proposto (BE)` (README B.39, AM16 a AM17): Rastreador, Metamorfo, Xamã, Guardião, Trovador e Explorador. Formatos novos `untilCombatOrTurnEnd`, `restoreVigorInZone` e `ignoreZoneEntryHarm`. `onEnterZoneFilter`, `onZoneActionUsed` e `onEnterThisZone` passam a executar. **Sem validação do frontend.** |
| 1.210 | 2026-12-30 | BE | Aditivo FEAT-60, lote 5, `implementado (BE)`, sem mudança de formato nem de cenários e **sem validação do frontend**. Os efeitos e textos ainda não estão no conteúdo: até a gravação, no fim dos lotes, `GET /catalog/classes` segue com `effects: []` e `description: null` nessas especializações. |
| 1.211 | 2026-12-30 | BE | Aditivo FEAT-60, lote 6, `proposto (BE)` (README B.39, AM18 a AM20): Sacerdote, Farmacêutico, Bombardeiro, Naturalista, Construtor, Inventor, Engenhoqueiro e Ladrão. Um gatilho, nove ativações e o limite `turn` novos; `activate` ganha `targetMemberId`; `activatableEffects`, `lastScavenge` e `market` ganham campos. **Sem validação do frontend.** |
| 1.212 | 2026-12-30 | BE | Aditivo FEAT-60, lote 6, `implementado (BE)`, sem mudança de formato nem de cenários e **sem validação do frontend**. Os efeitos e textos ainda não estão no conteúdo: até a gravação, no fim dos lotes, `GET /catalog/classes` segue com `effects: []` e `description: null` nessas especializações. |
| 1.213 | 2026-12-30 | BE | FEAT-60, lote 7 planejado (T-307 a T-313), sem validação do frontend. |
| 1.214 | 2026-12-30 | BE | FEAT-60, lote 7 entregue (T-307 a T-313, devlog 344), sem validação do frontend. |
| 1.215 | 2026-12-30 | BE | FEAT-60, lote 8 planejado (T-314 a T-318, devlog 345), sem validação do frontend. |
| 1.216 | 2026-12-30 | BE | FEAT-60, lote 8 entregue (T-314 a T-318, devlog 345), sem validação do frontend. |
| 1.217 | 2026-12-30 | BE | FEAT-60, lote 9 planejado (T-319 a T-321, devlog 346), sem validação do frontend. |
| 1.218 | 2026-12-30 | BE | FEAT-60, lote 9 entregue (T-319 a T-321, devlog 346). Classes publicadas, nove entradas revistas e quebra de ferramenta após um uso. Sem validação do frontend. |
| 1.219 | 2026-12-30 | FE | FEAT-60, lotes 3 a 6, 8 e 9 `validado` na API 1.218 sem MSW (T-440 e T-444, devlog 611). Lote 7 continua `implementado (BE)`: o dano do veneno do Toxicologista muda a vida do inimigo sem a transição `combatHealthChanged`, que a FEAT-50 exige para toda mudança de vida fora de `combatDamageResolved`. Os outros efeitos do lote 7 passaram. Sem mudança de formato. |
| 1.220 | 2026-12-30 | FE | FEAT-60, lote 7 `validado` na API 1.219 sem MSW. A tela mostra o dano do veneno após o início do turno do alvo (T-444, devlog 612). Sem mudança de formato. |

### Aditivo FEAT-60 — Lote 7 — `validado`

Na antecipação, exibir a carta de evento e as ações Manter e Mandar para o fundo. No deck pessoal, exibir as três cartas em ordem com controles para mover e confirmar. Para o Trapaceiro, mostrar os dois dados como opções distintas mesmo no empate. Usar effectChoice e enviar resolveEffectChoice com os optionIds na ordem escolhida. No combate, destacar o alvo do Inquisidor e o veneno com duração restante.

Ativações sem parâmetros adicionais: sanityWildcard, inspectEvent, orderDeck, chooseRoll, silenceEnemy, poisonOnAttack. Ação inspectDeck fora de combate com três cartas disponíveis, rollTwice antes da rolagem da vez e startEvent para o Espião. Opções com optionId e type: attributeCard ou eventCard com cardId, die com roll de 1 a 20. Espião aceita bottom ou decline. Oráculo exige os três IDs em ordem. Trapaceiro escolhe um ID e o resultado vale no próximo D20 de fuga ou ferreiro da vez. Inquisidor usa activateCombatEffect com targetId. Reenvio com nova chave após resolver recebe staleEffectChoice.

### Aditivo FEAT-60 — Lote 8 — `validado`

Artista mostra o dado no texto do status. Pactário usa activateCombatEffect sem alvo. Diplomata usa os valores finais do mercado e cartas elegíveis do evento. Transmutador usa a ação transmute e a janela effectChoice.

Ativações sem parâmetros adicionais: rollCombatBonus, combatPact, charismaWildcard, transmuteMaterials. Enviar transmute com cardIds de duas unidades, podendo repetir. Opções de type material com optionId, cardId e inputs. O servidor limita às coleções das entradas e ao espaço do inventário. Recusar preserva o uso. Na confirmação, resolveEffectChoice recebe um optionId. Sem par elegível, zoneActionUnavailable.

### Aditivo FEAT-60 — Lote 9 — `validado`

Item de ferramenta admite breakOnScavenge opcional. Se true, exibir “Quebra após 1 uso”. O servidor remove uma unidade a cada Vasculhar válido e envia o inventário atualizado. Munição usa offerResources com tag:Munição. Formatos dos lotes 3 a 8 passam ao catálogo de classes.

A partir da versão 1.218, as 48 especializações têm effects e description. Isso substitui os avisos anteriores de conteúdo pendente. Referências de tela do lote 7: use a janela do Elemental para escolhas, a antecipação para o Espião, o deck pessoal para o Oráculo, as opções de dado para o Trapaceiro e os status do inimigo para silêncio e veneno. O frontend validou os lotes 3 a 6, 8 e 9 na v1.219 e o lote 7 na v1.220.
