# 197 — Acordo de origem da arte

- **Data** 2026-12-10 · **FEAT-35 / FEAT-37** · concluída · SPEC-FRONTEND v2.21, REQ-241 / T-235 · CONTRATO v1.88

## Revisão

- Conferidos o aditivo v1.87 e o histórico contra o REQ-241 e a SPEC-BACKEND, em especial D-180 e D-181. O par opcional representa o estado do formulário no upload e pode identificar conteúdo ainda sem cadastro.
- O upload atual recebe o arquivo via Multer. A implementação do aditivo deve validar presença, valores vazios e repetições das partes antes da deduplicação, inclusive para hash existente.
- O catálogo em disco já usa leitura com valor padrão para metadados legados e publicação por substituição do arquivo. A origem deve entrar como um par na mesma gravação do asset. A fila de mutações do editor e a operação de gravação que devolve o registro persistido são os pontos de partida para a garantia de concorrência.
- O upload atual grava os arquivos antes do catálogo. A implementação deve verificar a recuperação de falha antes da publicação do registro e garantir que outro pedido possa concluir a criação com seu próprio par. O primeiro registro bem-sucedido vale inclusive com os dois campos nulos. A importação preserva a origem existente e usa origem nula para hash novo.

## Arquivos e verificações

- Incorporada a cópia integral recebida, incluindo o histórico v1.86 de validação dos lados das setas. A v1.88 marca o aditivo de origem da arte como `acordado` no §3 e registra o aceite no §5. Revisão documental e estática do código e dos testes existentes.
- Devlog e índice atualizados. Horas a preencher pelo autor.

## Ponte com o frontend

- Levar o CONTRATO v1.88 integral ao frontend. A T-235 pode seguir com MSW. A implementação do backend fica para etapa própria e a conferência contra a API real depende dessa entrega.

## Retorno da T-235

- O frontend confirmou a cópia integral do CONTRATO v1.88 por hash e concluiu o recorte com MSW em 2026-12-10. O devlog FE 329 relata 332 testes Vitest, três cenários Chromium, typecheck, ESLint, Prettier e `git diff --check` com sucesso.
- A etapa seguinte é planejar e implementar o aditivo no backend. Ao entregar, marcar `implementado (BE)` e fornecer a URL do laboratório e os dados de teste. O frontend vai validar com MSW desligado, incluindo reinício, reutilização, reenvio, importação e concorrência com um pedido sem origem.
