# 259 — FEAT-19 — Objetivos da coleção

2026-12-22 · revisão concluída · SPEC-BACKEND v1.105 · CONTRATO v1.134 · horas a preencher

## Objetivo e decisões

Revisar a proposta FE v1.133 (T-321). README §3.2 e REQ-166 a REQ-172 permitem mostrar o requisito individual sem antecipar a ação. Party substitui o resumo na conclusão. PartyPresenter inclui esse resumo nas respostas que PartyAdvanceService pode gravar em party_action_receipts. Sem recibo correspondente, uma conclusão substituída pode estar perdida. Unificar por dimensão e data, sem inferir pela ordem de lançamento.

## Arquivos e verificação

Incorporados CONTRATO v1.133 e ROADMAP v1.96 do FE. Atualizados docs/CONTRATO.md, docs/ROADMAP.md, docs/devlog/README.md e esta entrada. Revisados os 9 cenários do §3. Conferir com git diff --check -- docs (sem erros). Sem testes executáveis nesta revisão documental.

## Ponte e pendências

Enviar contrato v1.134 e roadmap v1.97 ao FE para T-321 com MSW. Planejar a extensão da spec BE antes da implementação. Verificar na entrega que recibos repetidos não duplicam conclusões e que, sem recibos, resta apenas o resumo disponível.
