# 09 · Parte A · Quadros de missão, montarias e estábulos · 18/12/2026

**Aprovada e aplicada em 18/12/2026, com as recomendações** (Galinheiro nos Campos Dourados; textos de chefe reescritos). [Plano da etapa 09](09-12-integracao.md) · [Dados](09-parte-a.json). A etapa 09 foi dividida em partes: A (esta), B mercados, C ferreiros e D vasculhar, setas e conectividade.

## 1 · Quadros de missão

Cada missão entra uma vez, no quadro da zona onde termina (a origem prevista das fichas). As nove antigas e Ameias de Emergência terminam por tipo; recebem a zona indicada abaixo. Cada zona com quadro ganha a ação `takeQuest`. A ordem no deck segue a ordem de criação; as três primeiras ficam viradas (README 21).

| Zona | Tipo | Missões | Ordem no deck |
|---|---|---:|---|
| Castelo das Torres Quebradas | fortificada | 3 | O Primeiro Erro · Torre de Revezamento · Ameias de Emergência |
| Fortaleza da Muralha de Ferro | fortificada | 3 | O Selo sob a Grade · Aves de Plantão · A Ponte Levadiça Cobra Pedágio |
| Porto de Maré-Alta | urbana | 3 | Encomenda da Estalagem Torta · A Ponte que Ainda Não Existe · Amarras na Rua |
| Santuário da Lua Silenciosa | religiosa | 3 | Testemunhos ao Luar · O Campanário sem Sino · O Dia em que o Sol Chorou |
| Templo do Sol Dourado | religiosa | 3 | A Relíquia do Desentupidor · O Coro da Obra · A Procissão Desviada |
| Valoria, a Capital Real | urbana | 3 | O Mistério do Cone Sagrado · A Fila da Última Caravana · Segunda Via da Ordem |
| Abismo dos Ecos Esquecidos | subterrânea | 2 | A Coroa do Ossário · A Ordem no Eco |
| Arcana, a Torre dos Magos | urbana | 2 | A Placa Ilegível · Leilão às Avessas |
| Brejo das Raízes Retorcidas | pantanosa | 2 | O Canto da Bruxa do Mangue · Abrigo sob as Raízes |
| Campos Dourados de Trigo | rural | 2 | Fúria no Galinheiro Rural · Farinha para a Caravana |
| Deserto das Ruínas Soterradas | desértica | 2 | O Plano do Aqueduto · Balde na Fila |
| Encosta das Pedras Cantantes | montanhosa | 2 | O Sinal das Pedras · Berrante Perdido |
| Enseada dos Naufrágios | costeira | 2 | O Último Pescador da Enseada · Lona de Naufrágio |
| Fazenda da Colina Verde | rural | 2 | O Espantalho Sindicalizado · O Rebanho Desviado |
| Floresta Negra de Espinhos | florestal | 2 | Atalho entre Espinhos · Armadilhas da Obra |
| Forja Arcana dos Golems | industrial | 2 | O Terceiro Turno da Fábrica · A Embalagem de Volta |
| Manguezal da Maré Negra | pantanosa | 2 | A Mancha Negra · Fogo que Anda de Ré |
| Pedraforja, a Cidadela Anã | urbana | 2 | O Fecho da Bigorna · Carga Máxima |
| Pico da Coroa Gelada | montanhosa | 2 | O Despertar da Serra · A Forja no Gelo |
| Rio Prateado de Vau-Fundo | fluvial | 2 | A Ponte pela Metade · Balsa de Emergência |
| Vila do Carvalho Dourado | habitada | 2 | O Queijo do Concurso · A Árvore que Entrou na Fila |
| Acampamento dos Batedores | habitada | 1 | Mapa dos Desvios |
| Aldeia dos Pescadores de Bruma | habitada | 1 | Aviso de Enchente |
| Bosque dos Sussurros | florestal | 1 | Segredos do Bosque de Teixo |
| Campo de Lava de Obsidiana | vulcânica | 1 | Ferramentas de Obsidiana |
| Cavernas de Cristal Azul | subterrânea | 1 | Inscrições no Geodo |
| Clareira da Árvore-Mãe | florestal | 1 | Duzentos Invernos |
| Falésias do Vento Salgado | costeira | 1 | O Farol do Turno |
| Lago do Espelho Sombrio | lacustre | 1 | O Reflexo da Capital |
| Lagoa das Vitórias-Régias | lacustre | 1 | Flamingo à Deriva |
| Minas Abandonadas de Ferro-Fundo | subterrânea | 1 | A Matriz de Ferro-Fundo |
| Passagem de Pedra Alta | montanhosa | 1 | Uma Carroça por Vez |
| Planície dos Ventos Livres | campestre | 1 | A Rota das Bandeiras |

**33 quadros com 60 missões.** O plano previa 19; ficaram mais porque as missões dos lotes 12 a 18 terminam em zonas específicas. Sem quadro (7): Cachoeira Véu de Cristal, Cratera da Cinza Eterna, Dunas do Sol Escaldante, Oásis da Lua Crescente, Pântano dos Fogos-Fátuos, Pradaria das Flores Estelares, Praia das Conchas Brancas.

Atribuição das antigas: A Coroa do Ossário → Abismo dos Ecos Esquecidos; A Relíquia do Desentupidor → Templo do Sol Dourado; Encomenda da Estalagem Torta → Porto de Maré-Alta; Fúria no Galinheiro Rural → Campos Dourados de Trigo; O Canto da Bruxa do Mangue → Brejo das Raízes Retorcidas; O Despertar da Serra → Pico da Coroa Gelada; O Mistério do Cone Sagrado → Valoria, a Capital Real; O Terceiro Turno da Fábrica → Forja Arcana dos Golems; Segredos do Bosque de Teixo → Bosque dos Sussurros; Ameias de Emergência → Castelo das Torres Quebradas.

## 2 · Montarias como recompensa (aprovado no lote 19)

Em cada missão, a compra de recompensa (`drawRewards`) vira `grantReward` da montaria. Se a missão tiver mais de uma compra, só uma é trocada.

| Missão | Montaria |
|---|---|
| A Forja no Gelo | Grifo de Vigia |
| Flamingo à Deriva | Coaxador de Aluguel |
| A Embalagem de Volta | Locomula do Terceiro Turno |

## 3 · Estábulos (D-142)

| Zona | Montarias |
|---|---|
| Campos Dourados de Trigo | Galo de Pavio Curto, Burro de Andaime, Lagarto de Duna Lenta, Tartaruga de Muralha |
| Vila do Carvalho Dourado | Carneiro de Pedra Solta, Cabra de Cone, Javali de Escavação |

A Vila e os Campos já têm mercado; o estoque de itens fica para a parte B.

## Dúvidas

1. **Quadros grandes.** Valoria fica com 3 missões e Fortaleza com 3; nenhum passa de 5. Zonas com 1 missão deixam o quadro com vagas, o que é válido.
2. **Missões antigas por tipo.** A Fúria no Galinheiro fica nos Campos Dourados, que também terá estábulo; concentra movimento rural ali. Alternativa: Fazenda da Colina Verde. Recomendo manter.
3. **Textos que citam chefes.** Três missões antigas mandam derrotar um chefe, mas a etapa conta qualquer vitória na região: A Coroa do Ossário (Rei das Catacumbas), O Despertar da Serra (Dragão de Granito) e O Terceiro Turno da Fábrica (Golem de Três Turnos). Como o chefe sai da dimensão depois de vencido (README 18.3), o texto pode mandar enfrentar algo que já não existe. Proposta: reescrever só o texto da etapa, sem mudar a regra. Ex.: "Vença um combate no subsolo, de preferência contra o Rei das Catacumbas." Recomendo reescrever.
