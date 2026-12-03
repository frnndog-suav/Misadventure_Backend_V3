# 155 — FEAT-37: acordo de contrato com o frontend

- **ID** — FEAT-37 (T-176 do frontend) · **Data** — 2026-12-03 · **Status** — concluída · **Contrato** — v1.49 → v1.51 · **Roadmap** — v1.41 → v1.43 · **Horas** — a preencher

## Objetivo

Sincronizar o CONTRATO v1.50 e o ROADMAP v1.42 e confirmar a contraproposta.

## Decisões

- Aceitos os esclarecimentos e os três cenários. A importação de hash conhecido conserva o apelido e a listagem mostra os vínculos atuais. Hash novo começa com apelido nulo.
- O limite usa todas as posições dos arrays de cartas. Com 501 posições, as duas rotas retornam 400 antes da avaliação por item.
- Referências usam conteúdo elegível preexistente ou de posição anterior. Na gravação, uma falha anterior impede a dependência quando a referência fica ausente. Unidades independentes prosseguem. Reavaliar o lote inteiro também permite aceitar itens recusados na prévia quando o impedimento desaparece.
- Uma coleção recusada mantém um único resultado, com ID válido quando determinável e caminhos absolutos dos problemas internos.

## Arquivos e verificações

CONTRATO.md, ROADMAP.md, esta entrada e o índice. As cópias integrais recebidas foram verificadas por hash antes do registro do acordo. O diff da contraproposta foi revisado junto à deduplicação de imagens do import atual. Etapa documental, sem execução de testes.

## Ponte com o frontend

Levar o CONTRATO v1.51 e o ROADMAP v1.43 integrais. T-177 liberada para implementação. Validação com API real após entrega do backend. Próxima etapa do BE: planejar a FEAT-37 na SPEC-BACKEND.

## Commit sugerido

`docs/feat-37 contract agreed (contract v1.51)`
