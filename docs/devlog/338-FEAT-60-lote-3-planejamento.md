# 338 — FEAT-60 — Planejamento do lote 3 das especializações

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.168 · CONTRATO 1.204 · ROADMAP 1.175 · README B.39 · CONTEUDO-CLASSES 1.5 · só documentação

## Objetivo

Definir os efeitos do Menestrel, do Caçador, do Assassino, do Asceta, do Mestre Marcial, do Demonologista e do Ilusionista (REQ-362 a REQ-370, T-284 a T-289).

## Levantamento

- `combatAuraFlat` já cobre o Menestrel.
- `whileHandCount`, `whileInventoryResourceCount` e `extraAttack` existem no catálogo, mas o motor não os executa como passivos.
- Vida do alvo, primeiro ataque, slot vazio, custo pago com vida e redução constante nos inimigos não têm formato.

## Decisões

- O autor aprovou os sete textos e números, com o segundo ataque do Mestre Marcial aceitando Reforço (README B.39, AM10 a AM12).
- As condições sobre o alvo seguem o desenho do lote 2 (D-256).
- O combate guarda quem já atacou e quem já agiu (D-257).
- O bônus do Demonologista resolve depois do uso (D-258).

Definições que o texto aprovado não trazia, propostas no contrato: habilidade com Poder conta como primeiro ataque; perder o turno não é agir; arma quebrada ainda ocupa o slot; o inventário conta cópias, sem o da montaria.

## Ponto de atenção

Quatro equipamentos da `123-123-123` já usam `whileHandCount`, hoje sem ação. Três passam a valer como escritos: Calças de Lastro Variável (+5 de Defesa), Capa de Fila Preferencial (+6 de Esquiva) e Capuz do Último Eco (+8 de Celeridade). A Espada de Papelão do Herói Imaginário usa `zeroModifiers` e segue sem ação.

## Verificação

Conferência documental. Valores dos cenários calculados com os modificadores base do README 8.7 e Pico 30. Nenhum código, conteúdo ou teste mudou.

## Ponte com o frontend

Aditivo do lote 3 `proposto (BE)`. O código espera o `acordado`; o conteúdo espera o aviso de que o cliente aceita os cinco formatos novos.

Commit: `docs/plan feat-60 lot 3 specialization effects`

## Execução dos próximos lotes

Pedido do autor depois desta etapa (D-259): com a resposta do frontend ao lote 3, os lotes 3 a 9 seguem em sequência, sem aviso por lote. Um pedido único de validação sai no fim.
