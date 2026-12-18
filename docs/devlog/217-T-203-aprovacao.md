# 217 — T-203 — Aprovação dos equipamentos da FEAT-42

2026-12-17 · concluída · SPEC 1.88 · CONTRATO 1.106 · horas a preencher

## Decisão do autor

Após a validação integrada do [registro 216](216-FEAT-42-validacao-integrada.md), o autor aprovou em conjunto a seleção e os valores do [registro 214](214-T-203-equipamentos.md) (REQ-102, REQ-250 a REQ-255, D-200 e D-201). Os 72 equipamentos do lote continuam em rascunho.

As 12 habilidades mantêm o custo normal e ganham de 4 a 10 de Poder por carta descartada. O limite é duas cartas, exceto no Montante, que aceita três. Seis equipamentos concedem bônus com pelo menos três cartas do atributo. A Espada de Papelão mantém +10 de Perfuração com três ou mais cartas de Sanidade. A proposta da planilha de ignorar toda a Defesa ficou descartada.

## Arquivos e verificação

Atualizados docs/ROADMAP.md v1.72, docs/devlog/README.md e docs/devlog/tempo.html. Criada esta entrada. Conferidos os custos, limites e ganhos no catálogo. O arquivo completo tem 78 rascunhos, dos quais 12 têm Amplificar. Nenhuma alteração de carta, código ou contrato. Testes funcionais não repetidos nesta etapa documental.

```bash
cd /d/Github/Misadventure_Backend_V3
git diff --check
git diff HEAD -- content/123-123-123/equipment.json
```

O primeiro comando Git verificou os espaços sem apontar erros. O segundo confirmou que o catálogo permanece idêntico ao HEAD.

## Ponte

Sincronizar o ROADMAP v1.72 e confirmar o encerramento da T-276 no frontend.
