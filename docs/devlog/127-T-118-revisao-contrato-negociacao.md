# 127 — Revisão do contrato de negociação

- **ID** — T-118 · **Data** — 2026-11-29 · **Status** — concluída, contrato acordado.
- **Referências** — SPEC-BACKEND v1.20 (REQ-192 a REQ-195), CONTRATO v1.24, ROADMAP v1.14.
- **Horas** — a preencher pelo autor.

## Objetivo e decisões

A revisão incorpora os cinco pontos da resposta do frontend. O POST de negociação humana traz `tradeResult` e resolve a oferta na própria requisição. O cancelamento pelo iniciador é coberto no domínio. A única pausa exposta nesta etapa é a oferta da IA ao humano, que pode aceitar ou recusar.

As projeções especificam o estado da cópia e a leitura de saves e recibos anteriores. A pausa conclui o recibo corrente e uma resposta com nova chave retoma a mesma vez. A precedência HTTP distingue recibo, recuperação e erro de regra. Os cenários de IA cobrem conclusão integral e recusa, e a capacidade é conferida pelo saldo bilateral.

## Arquivos e verificação

- `docs/CONTRATO.md` e `docs/ROADMAP.md` receberam as novas versões e entradas de histórico.
- `docs/devlog/README.md` e `docs/devlog/tempo.html` registram a sessão.
- Revisão documental comparou a proposta com REQ-192 a REQ-195 e a fronteira de requisição da FEAT-22. `git diff --check` verifica a formatação do patch. Os cenários da API ficam para as etapas de implementação.

## Ponte com o frontend

O frontend confirmou os cinco ajustes do CONTRATO v1.23 e a referência no ROADMAP v1.13. A confirmação encerrou a T-118 na SPEC-BACKEND e passou a FEAT-23 para `acordado`. Levar as cópias integrais de CONTRATO v1.24 e ROADMAP v1.14 para sincronização. T-119 aguarda autorização do autor.

## Commit sugerido

`docs/revise feat-23 trade contract (t-118)`

## Registro do acordo

A atualização de status foi conferida nos documentos compartilhados, na SPEC-BACKEND e no índice do devlog. A verificação de formatação passou com `git diff --check`.
