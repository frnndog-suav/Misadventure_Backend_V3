# 02 · Economia e obtenção

**Planejamento para depois da aprovação do dossiê.** A [planilha](recursos.csv) contém 127 itens, 103 equipamentos e 4 montarias. O levantamento considera entregas diretas dos resultados positivos e recompensas das missões. Um vínculo no arquivo não garante acesso em partida.

1. Filtrar “sem fonte fixa”. Dos 87 materiais usados pelas receitas, 34 não aparecem nessas entregas. Priorizar Barra de Ouro Sacro, Lágrima Solar e Couro Sombrio, usados por três equipamentos cada. Verificar custo por nível, consumo acumulado e competição entre jogadores. Há 98 equipamentos com refinamento.
2. Para cada recurso, escolher região principal, alternativas, mercado elegível, coleta e fontes especiais. Indicar exclusividade intencional. Acrescentar os 27 novos recursos conforme forem aceitos.
3. Registrar cada inclusão em [baralhos.csv](baralhos.csv) com ID e cópias. Confrontar oferta e demanda. Exemplo de teste para Pedra de Sal, cinco cópias costeiras e três desérticas, venda no Porto se elegível e entrega direta no Banco de Camarões na Maré Baixa.
4. Verificar acesso à ferramenta antes da coleta e ao material antes do refinamento necessário. Eliminar dependências circulares. Incluir custos dos encantamentos quando definidos.
5. Conferir se eventos estão em decks acessíveis ou em etapas e se as missões têm origem. Encerrar quando cada recurso tiver fonte viável ou justificativa explícita de exclusão e cada receita puder ser paga.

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
