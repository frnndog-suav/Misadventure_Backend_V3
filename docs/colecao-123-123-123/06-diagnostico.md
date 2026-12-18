# 06 · Revisão dos 96 combates · 18/12/2026

**A a D aprovados e aplicados em 18/12/2026.** A [planilha por ID](06-combates.csv) preserva a comparação com o catálogo de 80bf981. 61 cartas alteradas, inclusive só de texto, e 35 preservadas. V/A/D indica vida, ataque e defesa por unidade. A vida total inclui multiplicidade.

**Pendências resolvidas em 18/12/2026 (REQ-257, REQ-258).** 30 vitórias receberam a marca buff, o validador aceita perda de montaria e modificador de fuga na derrota e o chefe de evento vencido sai das compras e descartes da dimensão. 96/96 executáveis. Histórico abaixo.

**Pendências encontradas na execução.** Consultar [eventos.csv](eventos.csv) para o estado atual e o [registro 236](../devlog/236-colecao-123-123-123.md) para os testes. Os mesmos 37 IDs já falhavam antes da revisão. A marca de benefício falta em 30 vitórias e as penalidades de fuga ou montaria impedem 9 eventos, com duas interseções. A aparição única descrita abaixo é a regra esperada. O motor devolveu chefes vencidos ao descarte reciclável. A etapa permanece aberta.

## A · Dificuldade e distribuição

Há 48 comuns individuais, 16 duplas idênticas, 16 duplas mistas, 13 elites e 3 chefes. São 128 inimigos em 112 blocos. Cada bloco tem uma habilidade com custo inicial coberto pelo Vigor e sem efeitos adicionais. São 78 ataques dirigidos, 17 de área e 17 projéteis. Há 37 comportamentos defensivos, 37 caçadores e 38 agressivos. A variedade vem sobretudo da composição e dos atributos. Preservar habilidades nesta rodada.

Usar intermediário apenas na planilha. As duplas mistas somam 40 a 59 de vida e combinam dois ataques diferentes. Juntar a elas as sete duplas idênticas com pelo menos 36 de vida e Parecer do Aquário, com 34 de vida, fuga 12 e perda de 3 de ouro e 2 de Defesa. Entre as duplas de 34, Banho de Enxofre tem fuga 7. Manter as outras oito duplas idênticas na faixa comum. A classificação estima pressão, sem simulação de vitória. O Pico não escala os atributos dos inimigos.

| Região | Comum | Intermediário | Elite | Chefe |
|---|---:|---:|---:|---:|
| forest | 4 | 1 | 1 | 0 |
| swamp | 3 | 2 | 1 | 0 |
| inhabited | 4 | 1 | 1 | 0 |
| lacustrine | 4 | 1 | 1 | 0 |
| volcanic | 4 | 2 | 1 | 0 |
| urban | 3 | 2 | 1 | 0 |
| fortified | 5 | 1 | 0 | 1 |
| desert | 4 | 1 | 1 | 0 |
| underground | 3 | 1 | 0 | 1 |
| mountainous | 5 | 1 | 0 | 1 |
| rural | 4 | 2 | 1 | 0 |
| industrial | 3 | 2 | 0 | 1 |
| coastal | 3 | 2 | 1 | 0 |
| grassland | 2 | 2 | 1 | 0 |
| fluvial | 3 | 1 | 1 | 0 |
| religious | 2 | 2 | 1 | 0 |
| **Total** | **56** | **24** | **12** | **4** |

Preservar as afinidades de eventos.csv. Cada região mantém um encontro de alto risco. Promover o Castelão de Mithril em Cerco pelo Avesso, guardião de uma fortaleza, preserva Valoria como chegada sem chefe urbano. Ele passa de elite 66/10/7 a chefe 120/18/8, próximo do Golem de Três Turnos (112/17/10). Conservar Portão de Prata, duas recompensas e 5 de ouro. A ponte pode deixar uma corrente ao alcance para justificar a fuga.

Na etapa 10, reservar a vaga de alto risco ao chefe nas quatro regiões sem elite. Evitar duplicar chefes ou exigir sua derrota em missão repetível, pois saem após a primeira vitória (§18.3). Para cinco vagas ordinárias, underground, grassland, fluvial e religious precisam repetir um título cada. Em fortified, mountainous, rural e volcanic há seis candidatos para cinco vagas. Rever pesos ao montar os decks. O Empreiteiro Perpétuo permanece exclusivo da etapa 11.

## B · Pico e fuga

Com a configuração padrão, um comum concede 1 de Pico, uma dupla 2 e uma elite 3. Os três chefes somam 1 explícito aos 15 configurados. Retirar esse passo e sua menção em Coroa no Escuro, O Coração da Fábrica e O Dorso da Serra. O Castelão também usaria apenas o valor configurado. Vencer cada título uma vez daria 208 em vez de 199 (+12 pela promoção e −3 pelos extras). Esse total ignora frequência, fugas e nocautes.

Hoje há 16 limiares padrão, 74 explícitos e 6 bloqueios. Proponho 29 mudanças. Limitar os explícitos a 10 nos comuns, 12 nos intermediários e 16 nas elites. Preservar os 16 padrões configuráveis. Abrir fuga a 16 em A Casa sobre Patas, Estouro da Manada, Última Chamada e Cerco pelo Avesso, revisando as quatro descrições. Restam dois bloqueios, Rei das Catacumbas e Golem de Três Turnos. Manter o Dragão de Granito a 18. Sem modificadores, superar 19 exige um 20, enquanto superar 16 dá quatro faces favoráveis. O custo da fuga continua aplicável.

## C · Vitória e economia

Todos os desfechos estão preenchidos. Há 45 compras de recompensas (61 unidades), 33 ganhos de ouro e nenhuma entrega fixa. As 16 duplas mistas já compram uma recompensa cada. Usar grantReward para uma unidade de cada material abaixo e descrever a entrega no texto.

| Carta | Proposta | Motivo |
|---|---|---|
| A Capa Uiva | Manter 5 de ouro e entregar Pele de Lobo | Recuperar a pele pendurada no galho antes que o espírito suma |
| Lascas Vivas | Trocar a compra por Fragmento de Obsidiana e manter 4 de ouro | Aproveitar a carapaça do lagarto sem aumentar a quantidade de itens |
| Porta Entreaberta | Somar Mola de Aço à Esquiva | Desmontar a dobradiça da Geladeira Arcana |
| Turno Extra | Somar Pistão de Ferro à compra de carta | Recuperar o pistão do Braço de Montagem |

Saldo por uma vitória de cada título, 60 unidades compradas e 4 fixas. As entregas fixas funcionam com deck vazio. Preservar as demais fontes e conferir a oferta na etapa 10, especialmente a obsidiana já disponível em Fissura de Obsidiana Viva.

## D · Derrota

Reescrever 33 textos que atribuem ao inimigo a remoção de buffs do próprio nocaute e outros 11 que mencionam só uma moeda e omitem a segunda penalidade. A coluna de penalidade contém a execução atual. Manter duração e marca dos debuffs. Em A Capa Uiva, por exemplo, o frio prende os pés e aumenta em 2 a dificuldade de fuga por duas vezes próprias.

Das quatro perdas de montaria omitidas na narrativa, retirar a de Dentes na Trilha, encontro comum que já reduz Celeridade. Em Estouro da Manada, retirar os 3 de ouro para evitar três punições simultâneas. Explicitar a perda da montaria em uso nos três casos restantes, incluindo A Casa sobre Patas e O Dorso da Serra. Sem montaria, a outra penalidade deve continuar valendo.

## Verificação após aprovação

Conferir os 96 IDs e os textos contra os passos, validar conteúdo e testar Pico com valor de chefe diferente de 15 para detectar bônus residual. Conferir fuga nos limites 16 e 17 para o Castelão sem modificadores, a saída após vitória, a entrega com deck vazio e a derrota sem montaria. Comparar em partida um comum individual, uma dupla e uma elite a partir do Pico inicial 10 antes de considerar a curva validada.
