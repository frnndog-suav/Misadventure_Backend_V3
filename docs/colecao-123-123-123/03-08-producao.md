# 03 a 08 · Produção e controle dos lotes

**Lotes 01 a 03 concluídos.** Planejar com o dossiê aprovado. Antes de importar, conferir IDs únicos, referências, efeito executável, texto, arte e correspondência com a economia. Guardar os IDs aceitos no [inventário](inventario.csv). Não contar cópias, etapas, inimigos impressos ou encantamentos como cartas.

[Três fichas e seis fontes reservadas](03-lote-01.md) · [JSON](03-lote-01.json). Em 18/12/2026, 3/3 importadas em rascunho com artes aprovadas. IDs registrados no inventário e em recursos. [Lote 02 concluído](04-lote-02.md) · [JSON](04-lote-02.json). Em 18/12/2026, 8/8 ferramentas importadas em rascunho com artes aprovadas. [Lote 03](04-lote-03.md) · [JSON](04-lote-03.json). Em 18/12/2026, 8/8 consumíveis importados em rascunho com [artes aprovadas](04-lote-03-previa.webp). Inventário atualizado. Distribuição proposta. Etapa 05 iniciada. [Classificação concluída e divisão proposta dos lotes 04 a 11](05-lote-04.md). Plano do lote 04 aprovado. [14 fichas importadas](05-lote-04-fichas.md) · [JSON](05-lote-04.json). Artes pelo autor.

**Lote 05 importado sem artes.** [Fichas](05-lote-05-fichas.md) · [JSON](05-lote-05.json). Com 76 aleatórios, forest tem 12/12 e grassland 7/8, com a última vaga no lote 08. Restam 84 aleatórios.

**Lote 06 importado sem artes.** [Fichas](05-lote-06-fichas.md) · [JSON](05-lote-06.json). Com 90 aleatórios, coastal tem 9/10, fluvial e lacustrine têm 7/8 cada. As vagas restantes seguem nos lotes 09 e 08, respectivamente. Restam 70 aleatórios.

**Lote 07 importado sem artes.** [Fichas](05-lote-07-fichas.md) · [JSON](05-lote-07.json). Sete montanhosos e sete subterrâneos, sem artes. Com 104 aleatórios, cada tipo tem 10/12. Restam 56 aleatórios e 15 materiais sem entrega fixa. Reservar um montanhoso no lote 09 e o outro junto aos dois subterrâneos no lote 11.

**Lote 08 importado sem artes.** [Fichas](05-lote-08-fichas.md) · [JSON](05-lote-08.json). Rural, grassland, fluvial e lacustrine têm 8/8 e swamp 10/10. Os Dois Foles cobre Couro Sombrio ×2. Total de 118 aleatórios, restando 42 e 14 materiais.

**Lote 09 importado sem artes.** [Fichas](05-lote-09-fichas.md) · [JSON](05-lote-09.json). Sete desérticos, cinco vulcânicos, um costeiro e um montanhoso. Desert e coastal têm 10/10, volcanic 8/8 e mountainous 11/12. Total de 132 aleatórios, restando 28 e sete materiais.

**Lote 10 importado sem artes.** [Fichas](05-lote-10-fichas.md) · [JSON](05-lote-10.json). Cinco fortificados, seis religiosos e três industriais. Fortified 8/10, religious 9/10 e industrial 6/6. Total de 146 aleatórios. Restam 14 no lote 11.

**Lote 11 importado sem artes.** [Fichas](05-lote-11-fichas.md) · [JSON](05-lote-11.json). Cinco urbanos, três habitados, um montanhoso, dois subterrâneos, dois fortificados e um religioso. Etapa 05 concluída com 160 aleatórios nas 16 regiões. Sem entregas obrigatórias.

| Lote | Escopo proposto | Novas |
|---|---|---:|
| 01 | Itens de conclusão | 3 |
| 02 | Ferramentas | 8 |
| 03 | Consumíveis | 8 |
| 04 | Urbana e habitada | 14 |
| 05 | Florestal e campestre | 14 |
| 06 | Costeira, fluvial e lacustre | 14 |
| 07 | Montanhosa e subterrânea | 14 |
| 08 | Rural, pantanosa, campestre, fluvial e lacustre | 14 |
| 09 | Desértica, vulcânica, costeira e montanhosa | 14 |
| 10 | Fortificada, religiosa e industrial | 14 |
| 11 | Déficits de eventos restantes | 14 |
| 12 | Missões principais | 3 |
| 13 | Missões urbanas e habitadas | 12 |
| 14 | Missões fortificadas e religiosas | 8 |
| 15 | Missões florestais, rurais e pantanosas | 8 |
| 16 | Missões costeiras e aquáticas | 6 |
| 17 | Missões montanhosas e subterrâneas | 6 |
| 18 | Missões industriais, desérticas e ajustes | 8 |
| 19 | Montarias | 8 |
| 20 | Dimensão, somente após 09 e 10 | 1 |

Ajustar a divisão temática conforme os déficits reais.

## 03 e 04 · Itens

- Manter 87 materiais, 3 documentos, 6 relíquias e 3 tesouros. Passar de 24 para 32 consumíveis e de 4 para 12 ferramentas. Somar 3 itens novos com `completionItem: true`. A marca é independente da categoria. Total de 146 itens.
- Reservar uma missão e um evento alternativo por objetivo do dossiê. Testar obtenção com inventário cheio e reunir os três com o mesmo jogador.
- Consumíveis sugeridos após revisar lacunas, dois de vida, um de vigor, um de remoção de penalidades, um de defesa, um de ataque e dois de exploração. Usar apenas efeitos suportados.
- O Gancho de Recuperação encontra uma carta compatível e a Pinça de Enxertia encontra três em potencial. Ímã de Ferro-Fundo e Pente de Colheita Tardia ainda não têm alvos. Dar a cada ferramenta 3–4 alvos, ao todo 36–48, aproveitando cartas existentes. Cruzar `toolKind`, `scavengeZoneTypes`, `scavengeTool`, ação na zona e cópias disponíveis.
- Ideias iniciais substituídas pelas fichas aprovadas do lote 02, picareta de montanha, rede para rios e lagos, peneira de areia, alicate industrial, pá de brejo, luva vulcânica, detector de relíquias e foice campestre. Hoje só há Vasculhar em 22 zonas de dez tipos. Antes de fechar os nomes, cobrir as lacunas de zonas habitadas e urbanas e substituir ideias sem local utilizável ou propor revisão da ação na etapa 09.

## 05 e 06 · Eventos e especializações econômicas

As [26 entregas](02-materiais.csv) foram criadas nos lotes 04, 05, 07, 08, 09 e 10. Vincular as fontes aos decks na etapa 10. Para a etapa 07, reservar duas missões especiais para as montarias indicadas na [distribuição econômica](02-economia.md).

Classificados os [144 eventos existentes](eventos.csv) em 18/12/2026. Registrar afinidades e contar cada título uma vez pela região principal. Ajustar os lotes de 14 conforme os déficits, sem criar excedentes para cumprir uma divisão temática. As metas abaixo são de eventos aleatórios distintos, sem contar os combates.

| Tipo | Zonas | Meta | Afinidade de recursos |
|---|---:|---:|---|
| Urbana | 4 | 16 | Consumíveis, tecidos, documentos |
| Habitada | 3 | 12 | Alimentos, couro, madeira |
| Florestal | 3 | 12 | Fibras, ervas, peles |
| Pantanosa | 3 | 10 | Fungos, venenos, alquimia |
| Montanhosa | 3 | 12 | Minérios, cristais |
| Subterrânea | 3 | 12 | Gemas, metais raros, ossos |
| Costeira | 3 | 10 | Sal, peixes, sucata |
| Desértica | 3 | 10 | Vidro, tecidos, artefatos |
| Rural | 2 | 8 | Alimentos, lã, algodão |
| Fluvial | 2 | 8 | Peixes, argila, fibras |
| Lacustre | 2 | 8 | Plantas aquáticas, escamas |
| Fortificada | 2 | 10 | Armas, armaduras, suprimentos |
| Religiosa | 2 | 10 | Relíquias, incensos |
| Vulcânica | 2 | 8 | Obsidiana, metais especiais |
| Campestre | 2 | 8 | Ervas, flores, peles |
| Industrial | 1 | 6 | Ligas, borracha, engrenagens |

**Variedade por dez eventos.** Dois de descoberta, dois cômicos, dois perigos, uma interação, uma coleta, um mistério e um desafio de alto risco. Para resultados predominantes, testar 30% fixos, 30% compra, 10% busca, 20% ouro, recuperação ou efeitos e 10% especiais. Variar atributos e penalidades.

**Combates.** Revisar os 96 antes do lote 12. Referência editorial de 56 comuns, 24 intermediários, 12 elites e 4 chefes de evento. Conferir Pico, inimigos, fuga, vitória, derrota e coerência regional. Associar lobos a peles, autômatos a componentes e criaturas vulcânicas a obsidiana conforme as operações suportadas.

## 07 · Missões

As [nove atuais](missoes.csv) têm 26 etapas, todas por tipo de zona. Distribuir os 60 IDs sem repetição. Quatro urbanas com cinco cada, três habitadas com quatro cada, duas fortificadas e duas religiosas com três cada. Escolher uma zona de cada um dos oito tipos restantes para receber duas missões por zona de origem — florestal, costeira, subterrânea, montanhosa, rural, pantanosa, industrial e desértica. Outras 21 zonas podem receber etapas.

- Categorias sugeridas para o total, 3 principais, 9 regionais, 12 de exploração, 12 de combate, 8 de investigação, 10 cômicas e 6 especiais. As principais oferecem um caminho para a vitória, com alternativas.
- Duração alvo, 18 de duas etapas, 24 de três, 12 de quatro e 6 de cinco, totalizando 186 etapas. Alternar títulos específicos com tipos. Validar se há eventos e combates suficientes para os objetivos.
- Ideia costeira, **O Último Pescador da Enseada**. Sair da Enseada dos Naufrágios, resolver Banco de Camarões na Maré Baixa e Maré Súbita nas Falésias nas Falésias do Vento Salgado, vencer um combate costeiro e voltar. Prêmio sugerido de dois Camarões Frescos, duas Pedras de Sal e duas compras costeiras.
- Ideia de refinamento, **A Última Encomenda do Ferreiro**. Partir de Pedraforja, interagir na montanha, resolver um evento subterrâneo, vencer dois combates subterrâneos e voltar. Prever material e equipamento.

## 08 · Montarias

Revisar as quatro existentes e completar doze. Perfis sugeridos, três de transporte, três de exploração, duas de combate, duas defensivas, uma especial e uma lendária. Fontes principais, sete em estábulos, três em missões, uma em evento e uma no prêmio final. Conferir efeitos e elegibilidade de cada fonte.
