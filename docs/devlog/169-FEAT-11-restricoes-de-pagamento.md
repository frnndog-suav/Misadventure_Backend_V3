# FEAT-11 / FEAT-37 — Proposta de restrições de pagamento

- Data — 2026-12-04
- Status — proposta concluída, aguardando acordo
- Referências — SPEC-FRONTEND v1.76, REQ-195, T-194, devlog frontend 237 e CONTRATO v1.59
- Horas — a preencher pelo autor

## Revisão

- Eventos calculam e executam pagamentos em `requirementProgress` e `eventPayment`. Missões em `Party` reaproveitam encontros, mas cobram PA e ouro de mentor por caminhos próprios.
- Ativações de Preparar usam `payEffectCosts` e `activatableEffects`. Habilidades e efeitos disparados têm projeção e execução em `describeAbilityPayment` e `payAbility`. Vigor embutido e fugas também precisam passar pela regra.
- A duração já existe no catálogo. O uso dessa duração na proibição de troca em zona não estabelece uma regra geral para pagamentos ou para efeitos ativados e persistidos.
- A proposta classifica PA como custo. A cobrança da própria saída ocorre antes da expiração. Um bloqueio de PA pode impedir a saída voluntária que cobra PA.

## Arquivos e verificação

- `docs/CONTRATO.md` e índice do devlog atualizados. Esta etapa é documental.
- `git diff --check` aprovado. Os cenários do aditivo cobrem carta mista, restrições acumuladas, sorteio, descarte integral e saída após reabrir save. Execução contra a API depende do acordo e da implementação.

## Retomada

## Revisão após o parecer do frontend — CONTRATO v1.60

- `docs/CONTRATO.md` passou à v1.60 e mantém o aditivo como `proposto (BE)`. A revisão especifica a projeção de deslocamento, a precedência com zero PA, a expiração em saída gratuita, as instruções por custo em Preparar, o sorteio insuficiente após o filtro e os identificadores de requisitos de evento e missão.
- A proposta atribui à revisão de conteúdo a garantia de uma saída sem PA quando o bloqueio só expira na saída. Em Preparar, preserva a instrução geral e acrescenta `text` a cada escolha manual.
- Verificação documental com `git diff --check`. Os cenários estão no aditivo, incluindo uma única cópia compartilhada entre dois custos e um sorteio que já falharia antes do filtro. A execução contra a API depende do acordo e da implementação.
- Levar a cópia integral da v1.60 ao frontend. Aguardar o acordo antes de planejar a implementação no backend e liberar a T-194. As T-189 a T-193 podem seguir com o contrato vigente e MSW.

Commit sugerido — `docs/revise payment restrictions (fe t-194)`
