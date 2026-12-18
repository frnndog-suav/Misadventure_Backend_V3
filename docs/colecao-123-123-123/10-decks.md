# 10 · Decks da dimensão · 18/12/2026

**Aprovada e aplicada em 18/12/2026, com as recomendações.** baralhos.csv atualizado e O Degrau Seco alterado; os decks entram na Carta de Dimensão na etapa 11. [Plano](09-12-integracao.md) · [Dados no formato da Carta de Dimensão](10-decks.json).

Os 32 decks ficam na Carta de Dimensão, criada na etapa 11. Ao aprovar, atualizo [baralhos.csv](baralhos.csv) e o evento do Flamingo agora; os decks entram na Carta na etapa 11.

## 1 · Decks de eventos

Cada tipo de zona recebe **todos os eventos classificados para ele** em [eventos.csv](eventos.csv), uma cópia de cada: 160 aleatórios e 96 combates, 256 cartas. Todos já rodam no motor. Os chefes entram com uma cópia e saem da dimensão após a vitória (REQ-258).

| Tipo | Aleatórios | Combates | Total | Chefe |
|---|---:|---:|---:|---|
| Urbana | 16 | 6 | 22 | — |
| Habitada | 12 | 6 | 18 | — |
| Costeira | 10 | 6 | 16 | — |
| Fortificada | 10 | 7 | 17 | Cerco pelo Avesso |
| Religiosa | 10 | 5 | 15 | — |
| Florestal | 12 | 6 | 18 | — |
| Rural | 8 | 7 | 15 | — |
| Pantanosa | 10 | 6 | 16 | — |
| Lacustre | 8 | 6 | 14 | — |
| Fluvial | 8 | 5 | 13 | — |
| Montanhosa | 12 | 7 | 19 | O Dorso da Serra |
| Subterrânea | 12 | 5 | 17 | Coroa no Escuro |
| Industrial | 6 | 6 | 12 | O Coração da Fábrica |
| Desértica | 10 | 6 | 16 | — |
| Vulcânica | 8 | 7 | 15 | — |
| Campestre | 8 | 5 | 13 | — |

O modelo do plano era 20 cópias com 65% de aleatórios; aqui os decks têm de 12 a 22 cartas e 62% de aleatórios. Decks com uma cópia por título evitam repetição antes do reembaralhamento.

## 2 · Decks de recompensas

Mantidos como estão na planilha: **648 cópias** em 16 decks, sem repetição nem ID inválido, sem itens de conclusão. As 36 cartas coletáveis estão no deck do tipo de zona da sua ferramenta (REQ-90). Todos os itens e equipamentos da coleção aparecem em pelo menos um deck.

| Tipo | Títulos | Cópias |
|---|---:|---:|
| Urbana | 26 | 43 |
| Habitada | 19 | 50 |
| Costeira | 20 | 39 |
| Fortificada | 22 | 43 |
| Religiosa | 25 | 38 |
| Florestal | 23 | 44 |
| Rural | 20 | 41 |
| Pantanosa | 26 | 42 |
| Lacustre | 23 | 37 |
| Fluvial | 22 | 39 |
| Montanhosa | 27 | 41 |
| Subterrânea | 25 | 37 |
| Industrial | 25 | 41 |
| Desértica | 22 | 35 |
| Vulcânica | 24 | 35 |
| Campestre | 24 | 43 |

## 3 · Fonte do Flamingo de Boia (lote 19)

**O Degrau Seco** (lacustre, sem uso em missão) troca a coisa boa "Compre 1 recompensa da zona." por "Receba o Flamingo de Boia." (`grantReward` da montaria). Requisitos, coisa ruim e fuga não mudam.

## Dúvidas

1. **Eventos dos itens de conclusão.** A Estaca que Criou Raiz, O Último Dente e O Desvio Emperrado ficam nos decks com uma cópia. Depois do reembaralhamento podem entregar uma segunda cópia do item. Não atrapalha a vitória (basta uma de cada com o mesmo jogador). Recomendo manter.
2. **Flamingo repetido.** O Degrau Seco também volta pelo reembaralhamento; a segunda entrega encontra o jogador já montado e segue a regra de recompensa de montaria do motor. Alternativa: tirar o evento do deck depois da primeira entrega, o que exigiria regra nova. Recomendo manter.
3. **Tamanho dos decks.** Industrial e Fluvial têm 12 e 13 cartas, e a Urbana 22. Recomendo manter e medir a repetição nas partidas da etapa 12.
