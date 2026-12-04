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

Aguardar confirmação do frontend sobre a v1.59 antes de planejar a implementação no backend e liberar a T-194.

Commit sugerido — `docs/propose payment restrictions (fe t-194)`
