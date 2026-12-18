# 02 · Economia e obtenção

**Distribuição inicial proposta em 18/12/2026.** A [planilha](recursos.csv) contém 130 itens, 103 equipamentos e 4 montarias após o lote 01. Os três itens de conclusão ficam fora da oferta inicial e têm fontes reservadas em [missões e eventos](03-lote-01.md). O levantamento considera entregas diretas dos resultados positivos e recompensas das missões. Um vínculo no arquivo não garante acesso em partida.

1. Filtrar “sem fonte fixa”. Dos 87 materiais usados pelas receitas, 34 não aparecem nessas entregas. Priorizar Barra de Ouro Sacro, Lágrima Solar e Couro Sombrio, usados por três equipamentos cada. Verificar custo por nível, consumo acumulado e competição entre jogadores. Há 98 equipamentos com refinamento.
2. Para cada recurso, escolher região principal, alternativas, mercado elegível, coleta e fontes especiais. Indicar exclusividade intencional. Acrescentar os 27 novos recursos conforme forem aceitos.
3. Registrar cada inclusão em [baralhos.csv](baralhos.csv) com ID e cópias. Confrontar oferta e demanda. Exemplo de teste para Pedra de Sal, cinco cópias costeiras e três desérticas, venda no Porto se elegível e entrega direta no Banco de Camarões na Maré Baixa.
4. Verificar acesso à ferramenta antes da coleta e ao material antes do refinamento necessário. Eliminar dependências circulares. Incluir custos dos encantamentos quando definidos.
5. Conferir se eventos estão em decks acessíveis ou em etapas e se as missões têm origem. Encerrar quando cada recurso tiver fonte viável ou justificativa explícita de exclusão e cada receita puder ser paga.

## Primeira distribuição de O Reino em Obras

Os campos de região, mercado e outras fontes são propostas. Em [zonas.csv](zonas.csv), estoque e montarias também são propostas. Os IDs completos estão separados por barras verticais. Nada foi importado.

| Oferta renovável proposta | Materiais | Ação futura |
|---|---:|---|
| Estoque ilimitado | 54 | Aplicar as listas dos cinco mercados na etapa 09 |
| Evento existente | 7 | Manter os sete vínculos em eventDecks na etapa 10 |
| Novo resultado positivo | 26 | Reservar entregas fixas nos 112 eventos previstos, sem aumentar a meta |

A divisão acima prioriza mercado, depois evento. Dos 34 sem fonte fixa, oito têm preço de estoque e os demais 26 precisam de nova entrega renovável. Os eventos voltam pelo reembaralhamento do descarte, mas o sucesso e a frequência não são garantidos. Evitar exigir o próprio material ou um equipamento refinado com ele para obter a recompensa.

**Para o lote regional**, filtrar “criar evento” em [02-materiais.csv](02-materiais.csv). Usar a região e a quantidade sugerida por sucesso, suficiente para a tentativa individual mais cara. As 26 entregas podem coexistir com outros efeitos. Na etapa 05, registrar os IDs criados e na 10 incluí-los nos decks de eventos. As demais linhas vazias de eventDecks reservam tipos ainda sem seleção. Não importar linhas vazias.

**Oferta inicial.** Os 127 itens e 103 equipamentos ocupam 357 combinações de carta e região, com 612 cópias em 16 decks. A distribuição privilegia afinidade regional e coloca parte dos comuns e incomuns numa região alternativa. Nenhum material fica abaixo de uma tentativa da receita mais cara somando os decks. Isso não assegura que o jogador encontrará todas as cópias. Rever proporções, valores, itens de alta raridade e espaço para cartas novas na etapa 10. A referência de 640 cópias é flexível.

**Mercados.** Os 74 vínculos propostos cobrem 54 materiais, quatro ferramentas e 16 outros itens elegíveis. Comprar ferramentas dispensa coleta prévia. Só Campos Dourados de Trigo e Vila do Carvalho Dourado aceitam estábulos (D-142). Foram propostos Galo de Pavio Curto e Carneiro de Pedra Solta respectivamente. Reservar duas das missões especiais para Coaxador de Aluguel e Locomula do Terceiro Turno.

**Custos.** [02-refinamentos.csv](02-refinamentos.csv) detalha 174 pares de equipamento e material para 98 equipamentos. Cada tentativa consome a receita inteira. Para alcançar +N sem falhas, multiplicar a quantidade por N e reservar 5 × N × (N + 1) de ouro por peça no valor padrão. O ouro é repetido em cada linha da mesma peça. Falhas, quebra a partir de +7 e competição podem elevar os custos. Ver regras §25 e conferir os valores do laboratório antes do teste.

Exemplo de risco, Barra de Ouro Sacro tem duas cópias propostas no deck religioso. Uma peça pode consumir 20 até o máximo, mesmo sem falhar. A entrega planejada de duas barras por sucesso exigiria nove sucessos adicionais se o jogador já tivesse obtido as duas cópias do deck. Testar o tempo de progressão e ajustar quantidades antes de publicar. Não somar compras, buscas e Vasculhar como fontes independentes quando consomem o mesmo deck.

## Referências de balanceamento propostas

| Raridade | Fontes | Tipos de zona | Cópias por deck quando aplicável |
|---|---:|---:|---:|
| Comum | 3–5 | 3–6 | 4–6 |
| Incomum | 2–4 | 2–4 | 2–4 |
| Rara | 2–3 | 1–3 | 1–2 |
| Épica | 1–2 | 1–2 | 0–1 |
| Lendária | 1–2 | 1 | 0–1 |

## Como distinguir as fontes

- `grantReward` entrega diretamente, mesmo com deck vazio. Entre 48 eventos aleatórios, 39 concedem cartas fixas. São 53 itens distintos, dos quais 17 também aparecem em missões. Nenhum dos 96 combates concede carta fixa no resultado positivo atual.
- `drawRewards` compra do topo do deck compartilhado pelo tipo de zona e usa reserva quando acaba. Seis eventos aleatórios têm essa operação. Há 45 instruções de compra nos combates. Uma carta pode combinar operações.
- `searchReward` procura uma carta específica, retira se encontrar e embaralha. Nenhum evento aleatório atual a utiliza. Vasculhar também depende do estoque real e da ferramenta. Nenhuma dessas buscas usa a reserva.
- Exemplo existente de múltiplas fontes, Ventosa aparece em Altar do Desentupidor Sagrado, Poço dos Desejos Entupido e A Relíquia do Desentupidor. A missão ainda precisa entrar num quadro.
- Para uma recompensa exclusiva, conferir também mercados, estábulos, prêmio máximo e todas as referências em outros decks. Para material comum, evitar depender de uma missão que sai do jogo.

## Proposta do lote 02 · 18/12/2026

[Mapa de coleta](04-lote-02.md). Oito novos vínculos de mercado e 16 cópias adicionais nos decks levam o planejamento a 635 cópias (628 recompensas e sete eventos de renovação). As regiões em recursos.csv indicam distribuição. Para Vasculhar, usar apenas os tipos das fichas. A coluna Coletável por inclui 32 propostas marcadas na revisão, além dos quatro vínculos existentes. Com elas, 12 ferramentas teriam três alvos distintos cada nas 22 zonas com a ação. Nenhuma mudança de ação necessária. Conferir o estoque restante após compras de recompensas na integração.

## Proposta do lote 03 · 18/12/2026

[Oito fichas](04-lote-03.md) após revisão dos 24 consumíveis. Broa e Curativo ficam abaixo e entre Caldo (16 por 6) e Gota (32 por 20), respectivamente. A Rapadura concentra mais Vigor por ação que o Café (15 por 8), com custo maior por ponto. Sabão soma 6 de vida ao efeito do Leite (12), por mais 5. Cera troca a proteção de um impacto da Trança por +4 durante a vez. Pimenta introduz Ataque direto na mesma escala. Testar acúmulo antes de publicar.

Para exploração, Facho facilita a fuga antes do primeiro pagamento e Pétala troca uma das duas compras de Fôlego Engarrafado (15) por 4 de Vigor e desconto de 5. Evitar deslocamentos ainda ausentes da ativação pelo inventário. Nenhuma carta exige uma prova da história.

Oito vínculos propostos, uma unidade por compra. Estoques de Arcana 17→18, Campos 13→15, Porto 16→18, Valoria 22→23 e Vila 14→16. Distribuição por afinidade e acesso. Conferir a diretriz de poções e munição na etapa 09. Nenhuma das oito tem essas etiquetas.

Consumíveis em rewardDecks antes e depois, rural 1→4, forest 4→6, underground 2→4, swamp 3→5, fortified 1→4, urban 2→4, coastal 3→6 e grassland 2→5. São 20 cópias novas, 648 recompensas (oito acima da referência flexível) e sete eventos separados. Na etapa 10, reavaliar sobretudo forest (44) e inhabited (50), preservando os alvos de coleta.

## Lote 04 · 18/12/2026

[14 rascunhos sem arte](05-lote-04-fichas.md). A Manga Interditada entrega Abotoadura de Safira ×1 e Achados da Bigorna entrega Fecho de Ouro ×1. Ambos propostos em urban. Restam 24 materiais com “criar evento”. Nove cópias de eventos propostas e 648 de recompensas. Caldo de Casca Dourada e Madeira de Freixo também recebem fontes fixas. As buscas de Lacre de Lance Único e Lona Encerada dependem do estoque. Confirmar acesso na etapa 10.

## Lote 05 · 18/12/2026

[14 rascunhos sem arte](05-lote-05-fichas.md). Escoras em Flor entrega Madeira Viva ×2, O Peso do Mundo entrega Núcleo de Terra ×1, A Flor que Pisca entrega Semente Estelar ×1 e A Bainha da Noite entrega Tecido Astral ×2. Restam 20 materiais com “criar evento”. A Estaca que Criou Raiz entrega o Anel da Árvore-Mãe ×1. Proposta de uma cópia de cada um desses cinco eventos, totalizando 14 cópias de eventos e 648 de recompensas. As buscas de Pomada de Espinho Invertido e Pétala de Rumo dependem do estoque. Conferir na etapa 10.

## Lote 06 · 18/12/2026

[14 rascunhos sem arte](05-lote-06-fichas.md). O Nó do Afogado entrega Corda Encerada, Sal de Prumo entrega Pedra de Sal, A Emenda do Vau entrega Trança de Junco Seco e Lotação de Uma Rã entrega Argola de Plástico. Uma unidade por sucesso. A Argola ganha fonte fixa além do mercado planejado. Restam 20 materiais marcados “criar evento”. Proposta de uma cópia por fonte nova, totalizando 18 cópias de eventos e 648 de recompensas. As buscas de Gancho de Recuperação e Fôlego Engarrafado dependem do estoque. Conferir na etapa 10.

## Lote 07 · 18/12/2026

[14 rascunhos sem arte](05-lote-07-fichas.md). A Costura da Neblina entrega Seda Polar ×2, O Coração do Granizo entrega Núcleo Criogênico ×1, As Janelas da Mina entrega Cristal Puro ×2, O Troco da Montanha entrega Lingote de Ouro ×2 e O Último Contrapeso entrega Lingote de Mithril ×1. Restam 15 materiais marcados “criar evento”. O Desvio Emperrado entrega a Placa de Comando Original ×1 independentemente da missão do lote 12. As buscas de Gema Bruta e Osso Antigo dependem do estoque. Proposta de uma cópia por fonte fixa nova, totalizando 24 cópias de eventos e 648 de recompensas. Conferir na etapa 10.

## Lote 08 · 18/12/2026

[14 rascunhos sem arte](05-lote-08-fichas.md). O Atalho dos Fardos entrega Palha Encantada ×1, A Roda Sobressalente entrega Roda de Queijo Curado ×1 e Os Dois Foles entrega Couro Sombrio ×2. Restam 14 materiais marcados “criar evento”. As buscas de Musgo Brilhante e Fio de Prata dependem do estoque. Proposta de uma cópia por fonte fixa nova, totalizando 27 cópias de eventos e 648 de recompensas. Conferir na etapa 10.

## Lote 09 · 18/12/2026

[14 rascunhos sem arte](05-lote-09-fichas.md). A Estrela no Prumo entrega Fragmento Estelar ×1. O Tronco que Quebrou o Machado entrega Madeira Petrificada ×1. Sete Cores de Espirro entrega Pólvora Prismática ×1. Dois Calços a Menos entrega Bloco de Basalto ×2. Goteira de Dragão entrega Escama Dracônica ×2. O Coração do Rolo entrega Núcleo de Magma ×1. A Fênix do Semáforo entrega Pluma Ígnea ×2. Restam sete materiais marcados “criar evento”. Uma cópia proposta por nova fonte fixa eleva o total a 34 cópias de eventos e mantém 648 de recompensas. Conferir na etapa 10.

## Lote 10 · 18/12/2026

[14 rascunhos sem arte](05-lote-10-fichas.md). Barra de Ouro Sacro ×2, Lágrima Solar ×1 e Rubi Solar ×1 em religious. Em industrial, Favor Devolver a Embalagem concede Caixa de Papelão Astral ×1 e Fita Adesiva Mágica ×1 no mesmo sucesso. As outras duas fontes concedem Coração de Golem ×1 e Fio de Éter ×2. Completas as 26 entregas em 25 eventos dos lotes 04 a 10. O Último Dente oferece o Selo Real Amassado em fortified. Uma cópia por nova fonte leva a proposta a 41 cópias de eventos e 648 de recompensas. Vincular na etapa 10.

## Lote 11 · 18/12/2026

[14 rascunhos sem arte](05-lote-11-fichas.md). O Guarda de Cal, Quilômetro de Comer e Lágrimas de Dobradiça entregam respectivamente Soldo do Guarda Ausente, Biscoito de Farofa Compactada e Cera de Portão. Uma cópia por fonte eleva a proposta a 44 cópias de eventos e 648 de recompensas. As buscas de Detector de Troco Real e Giz de Saída dependem do estoque. Vincular na etapa 10.

## Etapa 06 · 18/12/2026

O retrato inicial de 45 compras passa a 44 instruções para 60 unidades por uma vitória de cada título. A Capa Uiva, Lascas Vivas, Porta Entreaberta e Turno Extra concedem respectivamente Pele de Lobo, Fragmento de Obsidiana, Mola de Aço e Pistão de Ferro, uma unidade cada. A primeira e a terceira fontes dependem da correção de execução do registro 236. Sem mudança de cópias nos decks.
