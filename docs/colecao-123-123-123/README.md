# Coleção 123-123-123 · Plano de conclusão

**18/12/2026 · O Reino em Obras.** [Dossiê](01-dossie.md) aprovado. [Lote 01](03-lote-01.md) concluído com três artes aprovadas e três rascunhos importados. [JSON com vínculos de arte](03-lote-01.json). A [distribuição econômica](02-economia.md) continua em proposta.

O [catálogo local](../../content/123-123-123/) tem 558 cartas em rascunho. A coleção chama-se “OFICIAL MONTANDO PRA VALER”. O nome no catálogo permanece inalterado. A contagem mede conteúdo, não jogabilidade. Nenhuma das nove missões aparece num quadro e ainda não há Carta de Dimensão.

## Ordem de trabalho

| Etapa | Entrega e critério para avançar | Cartas novas |
|---|---|---:|
| 01 | Aprovar mundo, conflitos, chegada, conclusão, itens, chefe e prêmio no dossiê | 0 |
| 02 | [Mapear a economia](02-economia.md) dos 234 recursos, origem e consumo de cada material | 0 |
| 03 | Criar os três itens de conclusão e reservar duas fontes por item | 3 |
| 04 | Completar ferramentas e consumíveis, conferir coleta real nos decks planejados | 16 |
| 05 | Classificar 144 eventos e preencher os déficits de aleatórios | 112 |
| 06 | [Revisão aprovada e aplicada](06-diagnostico.md) · 96/96 executáveis e chefes de evento com aparição única (REQ-257, REQ-258) | 0 |
| 07 | Definir origem, etapas e recompensas de 60 missões, incluindo as nove atuais | 51 |
| 08 | Distribuir 12 montarias entre estábulos e prêmios | 8 |
| 09 | [Revisar 40 zonas](09-12-integracao.md), vincular missões, mercados e ferreiros | 0 |
| 10 | Montar e conferir 16 decks de eventos e 16 de recompensas | 0 |
| 11 | Criar a Carta de Dimensão com objetivo alcançável | 1 |
| 12 | Conferir artes, publicar dependências, validar composição e testar partidas | 0 |
| **Total proposto** | **558 existentes + 60 restantes = 618** | **191** |

## Controle de produção

- [Metas, decisões por categoria e 20 lotes](03-08-producao.md). Cada lote é uma divisão de trabalho. A numeração não substitui a ordem de dependências.
- [Inventário de 558 cartas](inventario.csv) com IDs, estado, vínculos de arte e campos de acompanhamento.
- [Recursos e fontes](recursos.csv), [eventos](eventos.csv), [missões](missoes.csv), [zonas](zonas.csv) e [composição dos decks](baralhos.csv). CSV em UTF-8 com separador ponto e vírgula. Campos de planejamento vazios aguardam definição. Manter uma linha por ID, exceto nos decks, onde a chave é tipo de zona, deck e ID.
- Ao fechar um lote, registrar data, IDs, quantidade aceita, pendências e verificação. Atualizar as planilhas pelo ID sem perder decisões manuais. Contar títulos distintos separadamente das cópias. Os CSV são instrumentos de revisão, não arquivos de importação.
- As metas são propostas editoriais. O [guia](../PROMPT-GERACAO-DE-CARTAS.md) §§2, 6 e 8 orienta criação e importação. Consultar [regras](../README.md) §§3, 6.6, 12.6 e 21 e [spec](../SPEC-BACKEND.md) REQ-36, 47, 82, 132, 164 e 166 para validações. Nenhum documento desta pasta altera regras ou contrato.

## Marcos de variedade

Primeiro testar 160 eventos aleatórios. Se a repetição justificar, passar para 320 e depois 480, mantendo as outras metas. Isso levaria a 778 e 938 cartas respectivamente. A referência de cerca de 30 eventos por tipo é experimental. Classes e atributos novos ficam fora da estimativa. Não exigir 618 cartas como condição técnica para testar uma dimensão.

## Registro

| Data | Etapa | Resultado | Pendente |
|---|---|---|---|
| 18/12/2026 | Organização e 01 | Inventário inicial, plano e proposta narrativa | Aprovado posteriormente |
| 18/12/2026 | 01 e 02 | História aprovada, fontes dos 234 recursos mapeadas e custos calculados | Conferência visual, lote 01 e validação em partida nas etapas posteriores |
| 18/12/2026 | 03 · lote 01 | 3/3 itens importados em rascunho com artes aprovadas e 6 fontes reservadas | Criar fontes e vincular à dimensão. Validar obtenção em partida após integração |
| 18/12/2026 | 04 · lote 02 | [8 ferramentas aprovadas](04-lote-02.md) · [JSON](04-lote-02.json) | 8/8 rascunhos importados com artes aprovadas. Pendentes vínculos de coleta, mercados e decks |
| 18/12/2026 | 04 · lote 03 | [8 fichas aprovadas](04-lote-03.md) · [JSON](04-lote-03.json) | [8 artes aprovadas](04-lote-03-previa.webp). 8/8 rascunhos importados. Mercados e decks propostos |
| 18/12/2026 | 05 · classificação | [144 afinidades, 112 vagas e 26 entregas](05-lote-04.md) | Plano do lote 04 aprovado |
| 18/12/2026 | 05 · lote 04 | [14 fichas](05-lote-04-fichas.md) · [JSON](05-lote-04.json) | 14/14 rascunhos importados. Artes pelo autor. Restam 98 aleatórios |
| 18/12/2026 | 05 · lote 05 | [14 fichas](05-lote-05-fichas.md) · [JSON](05-lote-05.json) | 14/14 rascunhos importados sem artes. Restam 84 aleatórios |
| 18/12/2026 | 05 · lote 06 | [14 fichas](05-lote-06-fichas.md) · [JSON](05-lote-06.json) | 14/14 rascunhos importados sem artes. Restam 70 aleatórios |
| 18/12/2026 | 05 · lote 07 | [14 fichas](05-lote-07-fichas.md) · [JSON](05-lote-07.json) | 14/14 rascunhos importados sem artes. Restam 56 aleatórios |
| 18/12/2026 | 05 · lote 08 | [14 fichas](05-lote-08-fichas.md) · [JSON](05-lote-08.json) | 14/14 rascunhos importados sem artes. Restam 42 aleatórios |
| 18/12/2026 | 05 · lote 09 | [14 fichas](05-lote-09-fichas.md) · [JSON](05-lote-09.json) | 14/14 rascunhos importados sem artes. Restam 28 aleatórios |
| 18/12/2026 | 05 · lote 10 | [14 fichas](05-lote-10-fichas.md) · [JSON](05-lote-10.json) | 14/14 rascunhos importados sem artes. Restam 14 aleatórios |
| 18/12/2026 | 05 · lote 11 | [14 fichas](05-lote-11-fichas.md) · [JSON](05-lote-11.json) | 14/14 rascunhos importados sem artes. Etapa 05 concluída com 160 aleatórios |
| 18/12/2026 | 06 | [Plano aprovado por ID](06-combates.csv) · [situação atual](eventos.csv) | 61 ajustes, 35 cartas preservadas, 59/96 executáveis. Ver devlog 236 antes do lote 12 |
| 18/12/2026 | 06 · correções | 30 vitórias marcadas como buff, motor aceita perda de montaria e fuga na derrota, chefe vencido sai da dimensão | 96/96 executáveis. Curva em partida real pendente |
| 18/12/2026 | 07 · lote 12 | [3 missões principais propostas](07-lote-12-fichas.md) · [JSON](07-lote-12.json) | 3/3 importadas em rascunho com as recomendações aprovadas. 722 cartas válidas. Quadros na etapa 09 |
| 18/12/2026 | 07 · lote 13 | [12 missões urbanas e habitadas propostas](07-lote-13-fichas.md) · [JSON](07-lote-13.json) | 12/12 importadas em rascunho com as recomendações aprovadas. 734 cartas válidas. Quadros na etapa 09 |
| 18/12/2026 | 07 · lote 14 | [8 missões fortificadas e religiosas propostas](07-lote-14-fichas.md) · [JSON](07-lote-14.json) | 8/8 importadas em rascunho com as recomendações aprovadas. 742 cartas válidas. Quadros na etapa 09 |
| 18/12/2026 | 07 · lote 15 | [8 missões florestais, rurais e pantanosas propostas](07-lote-15-fichas.md) · [JSON](07-lote-15.json) | 8/8 importadas em rascunho com as recomendações aprovadas. 750 cartas válidas. Quadros na etapa 09 |
| 18/12/2026 | 07 · lote 16 | [6 missões costeiras e aquáticas propostas](07-lote-16-fichas.md) · [JSON](07-lote-16.json) | 6/6 importadas em rascunho com as recomendações aprovadas. 756 cartas válidas. Quadros na etapa 09 |
| 18/12/2026 | 07 · lote 17 | [6 missões montanhosas e subterrâneas propostas](07-lote-17-fichas.md) · [JSON](07-lote-17.json) | 6/6 importadas em rascunho com as recomendações aprovadas. 762 cartas válidas. Quadros na etapa 09 |
| 18/12/2026 | 07 · lote 18 | [8 missões industriais, desérticas e ajustes propostas](07-lote-18-fichas.md) · [JSON](07-lote-18.json) | 8/8 importadas em rascunho com as recomendações aprovadas. 770 cartas válidas. Etapa 07 com 60 missões. Quadros na etapa 09 |
| 18/12/2026 | 08 · lote 19 | [8 montarias propostas](08-lote-19-fichas.md) · [JSON](08-lote-19.json) | 8/8 importadas em rascunho com as recomendações aprovadas. 778 cartas válidas. Fontes nas etapas 09 a 11 |
| 18/12/2026 | 09 · parte A | [Quadros de missão, montarias e estábulos propostos](09-parte-a.md) · [dados](09-parte-a.json) | Aplicada com as recomendações: 60 missões em 33 quadros, 3 montarias de missão, 2 estábulos, 3 textos de chefe reescritos. 778 cartas válidas. Faltam B (mercados), C (ferreiros) e D (vasculhar e conectividade) |
| 18/12/2026 | 09 · parte B | [Estoque dos 5 mercados proposto](09-parte-b.md) · [dados](09-parte-b.json) | Aplicada com as recomendações: 98 vínculos, 8 consumíveis acrescentados, singles desligados. 778 cartas válidas |
| 18/12/2026 | 09 · parte C | [25 encantamentos](09-parte-c.md) · [dados](09-parte-c.json) | Aplicada com as recomendações. 778 cartas válidas. Falta D (vasculhar e conectividade) |
| 18/12/2026 | 09 · parte D | [Vasculhar, destinos e conectividade](09-parte-d.md) · [dados](09-parte-d.json) | Aplicada: 32 coletáveis ligados às ferramentas (36 no total). Mapa conectado em 100/100 sementes. Etapa 09 concluída |
| 18/12/2026 | 10 | [32 decks propostos](10-decks.md) · [dados](10-decks.json) | Aplicada com as recomendações: baralhos.csv com 256 eventos e 648 cópias de recompensa, O Degrau Seco entrega o Flamingo de Boia. Decks entram na Carta na etapa 11 |
| 18/12/2026 | 11 | [Carta de Dimensão proposta](11-dimensao.md) · [carta](11-dimensao.json) | Criada em rascunho com as recomendações (content/123-123-123/dimension.json). 779 cartas válidas, composição sem problemas |
