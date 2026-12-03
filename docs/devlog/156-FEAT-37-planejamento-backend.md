# 156 — FEAT-37: planejamento da implementação no backend

- **ID** — FEAT-37 · **Data** — 2026-12-03 · **Status** — concluída · **Spec** — v1.49 · **Contrato** — v1.51 · **Horas** — a preencher

## Objetivo

Transformar o acordo do devlog 155 e do CONTRATO §3 em critérios verificáveis e tarefas do backend. O frontend informou a T-177 pronta com MSW.

## Decisões

- T-153 cobre persistência e descoberta de arte (REQ-214, REQ-215 e D-180).
- T-154 cobre prévia e gravação com avaliação compartilhada, controle de concorrência e reversão por unidade (REQ-216 a REQ-218 e D-181).
- T-155 cobre a entrega para a T-178. A situação permanece `acordado` durante o planejamento.

## Arquivos e verificações

- Atualizados `docs/SPEC-BACKEND.md` e o índice do devlog. Criada esta entrada.
- Critérios conferidos com o CONTRATO v1.51, §3. Caso de borda registrado: 501 posições de cartas, incluindo entradas inválidas, devolvem `400 CONTENT_INVALID` em ambas as rotas antes da avaliação por item.
- Alteração documental. Suítes do backend e verificações de ambiente ficam para a implementação e a entrega.

## Ponte com o frontend

A T-178 aguarda a T-155. A entrega deverá incluir a URL real, o `contractVersion` observado em `GET /health` e os dados reproduzíveis com os resultados dos cenários acordados. Próxima tarefa do backend: T-153, após autorização do autor.

## Commit sugerido

`docs/plan feat-37 backend implementation`
