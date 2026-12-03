# 154 — FEAT-37: proposta de contrato para o laboratório e o Editor

- **ID** — FEAT-37 (T-176 do frontend) · **Data** — 2026-12-03 · **Status** — proposta concluída, acordo pendente · **Contrato** — v1.47 → v1.49 · **Roadmap** — v1.39 → v1.41 · **Referência** — SPEC-FRONTEND v1.69 · **Horas** — a preencher

## Objetivo

Sincronizar o roadmap e responder aos REQ-177 e REQ-180 com as capacidades atuais e uma proposta de contrato.

## Decisões

- Incorporada a validação da FEAT-36 recebida no CONTRATO v1.48. A v1.49 registra a FEAT-37 como proposta do backend.
- O contrato vigente entrega upload, IDs, URLs, vínculo por carta e importação de uma coleção v1/v2. A proposta acrescenta apelidos locais à biblioteca, expansão dos vínculos e duas rotas de lote.
- Cada carta ou coleção tem resultado próprio. A proposta usa a ordem do arquivo para resolver referências e conflitos e revalida na gravação.

## Arquivos

ROADMAP.md, CONTRATO.md, esta entrada e o índice do devlog.

## Verificação

Comparar o hash do ROADMAP com o original do frontend e revisar o diff do contrato. A revisão técnica consultou os casos de uso e os E2E existentes de listagem de assets e de importação. Etapa documental, sem execução de testes. Os cenários previstos estão na seção FEAT-37 do contrato.

## Ponte com o frontend

Levar o CONTRATO v1.49 integral. A T-176 precisa confirmar formatos, limites, ordem de referências e respostas por item. T-177 aguarda acordo. T-171 e as partes de T-172 a T-175 cobertas pelo contrato vigente podem seguir.

## Commit sugerido

`docs/propose lab and editor contract (feat-37)`
