# 09 a 12 · Integração e aceite

## 09 · Configurar as 40 zonas

Usar [zonas.csv](zonas.csv). O retrato inicial tem 40 ações de iniciar evento, 22 de vasculhar, 9 de mentor, 4 cofres, 4 ações de salvar respawn, 5 mercados e 5 ferreiros. Estoques, montarias, encantamentos e os 40 decks de missões estão vazios.

- [ ] Inserir os 60 IDs em ordem nos 19 quadros planejados com `questDeck` e `takeQuest`. A origem é configurada na zona. Cada missão só pode aparecer uma vez no mapa.
- [ ] Distribuir os 90 vínculos sugeridos entre os 98 itens planejados (incluindo L02 e L03) com preço de estoque, admitindo repetição entre mercados. Conferir preço, quantidade, vitrine e dois estábulos elegíveis, Campos Dourados de Trigo e Vila do Carvalho Dourado (D-142).
- [ ] Em cada ferreiro, propor cinco encantamentos, um ofensivo, um defensivo, um elemental, um de utilidade e um regional. Conferir IDs, custos obtíveis e compatibilidade dos efeitos. São 25 configurações internas.
- [ ] Revisar Vasculhar e destinos das etapas. As 91 setas superam o mínimo de 78 para 40 zonas. Testar conectividade real com sementes diferentes.

| Mercado | Especialidade | Vínculos sugeridos |
|---|---|---:|
| Valoria, a Capital Real | Variedades | 20 |
| Arcana, a Torre dos Magos | Magia e alquimia | 15 |
| Porto de Maré-Alta | Costa | 15 |
| Vila do Carvalho Dourado | Madeira, ervas e couro | 12 |
| Campos Dourados de Trigo | Alimentos e produtos rurais | 12 |

## 10 · Montar os 32 decks da dimensão

Em [baralhos.csv](baralhos.csv), preencher a primeira entrada e repetir a linha para cada carta adicional, sempre com ID completo e cópias positivas. Zonas de mesmo tipo compartilham eventos e recompensas. Com os 19 decks locais de missões, são 51 decks planejados. A reserva é global.

| Modelo inicial | Distribuição por tipo |
|---|---|
| 20 cópias de eventos | 13 aleatórios, 5 combates comuns ou intermediários, 1 elite e 1 especial |
| 40 cópias de recompensas | 12 materiais comuns, 6 incomuns, 3 raros, 6 consumíveis, 5 equipamentos comuns, 3 incomuns, 2 raros, 2 atributos elegíveis e 1 especial compatível |

Ajustar por risco e quantidade de zonas. A proporção de 65% de aleatórios é uma média. A meta urbana de 16 títulos exige mais de 13 vagas se todos entrarem no deck. Usar decks maiores onde necessário. Redistribuir as vagas de atributos se não houver cartas elegíveis. Simular o consumo das aproximadamente 640 cópias de recompensa, incluindo buscas e coleta. Conferir também as cartas exclusivas de etapas.

## 11 · Fechar a dimensão

- [ ] Confirmar nome, tema, texto, ordem de lançamento, efeitos globais e coleções referenciadas.
- [ ] Definir chegada urbana publicada ou garantir urbana elegível para sorteio. Definir uma zona de conclusão da coleção pelo título.
- [ ] Incluir requisito não vazio com IDs distintos de itens de conclusão e quantidades positivas. Conferir pelo menos uma rota viável para reunir todos com um mesmo jogador e testar as alternativas.
- [ ] Incluir o Empreiteiro Perpétuo como chefe dentro da dimensão com inimigos executáveis e regra de fuga. Definir prêmio por jogador com cartas elegíveis e ouro não negativo.
- [ ] Anexar os decks, conferir referências publicadas e usar a validação de composição. Priorizar erros pelo caminho indicado pelo editor.

## 12 · Arte, publicação e testes

| Categoria | Com artAssetId | Sem vínculo nesse campo |
|---|---:|---:|
| Itens | 86 | 41 |
| Equipamentos | 71 | 32 |
| Montarias | 0 | 4 |
| Zonas | 40 | 0 |
| Eventos aleatórios | 15 | 33 |
| Combates | 0 | 96 |
| Missões | 0 | 9 |
| Total | 212 | 215 |

Conferir suporte por tipo, arquivos externos e artes já produzidas antes de solicitar imagens. Até 406 verificações se cada carta nova também exigir arte. Usar o guia §3. Publicar por dependência, começando por itens independentes, equipamentos e montarias, depois eventos. Conferir zonas de referência antes das missões, completar os vínculos e publicar a dimensão por último. Revalidar após qualquer alteração.

### Roteiro de aceite ainda não executado

Registrar versão, semente, jogadores, duração, repetições, turno de conclusão, escassez e resultado observado em cada uma de 5 a 10 partidas ou simulações iniciais.

| Cenário | Esperado |
|---|---|
| Montagem e chegada | 40 zonas acessíveis e chegada correta em diferentes sementes |
| Eventos e exploração | Os 16 tipos oferecem eventos viáveis, compra e coleta usam o deck correto |
| Última cópia retirada | Compra posterior usa reserva, busca e coleta falham sem criar carta, entrega fixa continua possível |
| Mercados, montarias e ferreiros | Preço, estoque, obtenção, refinamento e encantamento compatíveis com os recursos |
| Missões | Até três visíveis por padrão, pegar repõe a vaga, só o dono progride, concluir remove e abandonar devolve ao fundo ou à vaga livre |
| Limites | Pegar, continuar e finalizar custam 1 PA cada. Por padrão até três abertas por jogador, no máximo uma genérica. Abandono gratuito na própria vez fora de combate |
| Inventário cheio | Aplicar regras de recompensa pendente quando cabível. Itens de conclusão entram na área própria |
| Objetivo dividido | Sem conclusão enquanto ninguém reúne o conjunto. Testar negociação e fontes alternativas |
| Derrota ou fuga do chefe | Itens preservados e nova tentativa disponível nas condições previstas |
| Vitória | Encerrar a dimensão e premiar cada jogador uma vez |

Separar os resultados de testes do backend da validação do frontend realizada pelo autor. Registrar falhas e repetir os cenários afetados. Decidir sobre a expansão apenas depois de medir repetição e duração.
