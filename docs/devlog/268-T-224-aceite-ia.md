# 268 — T-224 — Aceite da FEAT-44

2026-12-22 · concluída · SPEC-BACKEND v1.108 · CONTRATO v1.135 · horas a preencher

## Objetivo e resultados

Comparar a IA após a T-223 com a T-218 (9a0c4e7) segundo REQ-277 e REQ-197 a REQ-199. Cada linha mostra T-218 → atual, com 20 execuções e teto de 200 rodadas.

| IAs | Semente | Conclusão | Média de rodadas até concluir | Nocautes por 100 rodadas-membro |
| --- | --- | --- | --- | --- |
| 2 | 42 | 0 → 0 | null → null | 0 → 0 |
| 6 | 7 | 0 → 0 | null → null | 0 → 0 |

Relatórios idênticos na repetição de cada pedido. O cenário original permanece como controle de regressão e determinismo.

## Diagnóstico e decisão

Em test/fixtures/content/fixture/dimension.json, fixture.test-dimension não define completion. Party.completionRefusal devolve noCompletion e o simulador só registra vitória com party.lastDimensionCompletion. Sem vitória, a taxa é zero e a média é indefinida. Os nocautes já estão no mínimo possível. Ajustar as notas de D-223 ou a busca de D-221 a D-224 não altera esses limites.

## Cenário adicional aprovado pelo autor

O aditivo ao REQ-277 mede a busca de um fragmento em evento na floresta e a volta ao Porto Cinzento para concluir sem chefe. O catálogo em memória usa makeFixtureContent, seis cópias do evento e seis do fragmento no baralho de recompensas da floresta. Os dois pedidos mantêm 20 execuções e o teto padrão de 200 rodadas.

| IAs | Semente | Conclusão | Média de rodadas até concluir | Nocautes por 100 rodadas-membro |
| --- | --- | --- | --- | --- |
| 2 | 42 | 0 → 1 | null → 2 | 0 → 0 |
| 6 | 7 | 0 → 1 | null → 2 | 0 → 0 |

Os relatórios completos foram gerados em cópia isolada de 9a0c4e7 via git archive, com o mesmo cenário e simulador daquela revisão. Na própria T-218 os dois testes falharam por empate, como esperado. Na atual passaram com 40 de 40 conclusões e repetição idêntica. A melhora estrita vem da taxa de conclusão. A média anterior nula não conta como ganho. Aceite da FEAT-44 cumprido sem ajustar notas ou alterar produção. O cenário não mede dificuldade de combate.

## Roteiro de verificação

Na raiz em Git Bash, sem serviços externos, com as dependências instaladas.

```bash
cd /d/Github/Misadventure_Backend_V3
npm run typecheck
node_modules/.bin/eslint src/infra/http/ai-simulation-completion.test.ts
node_modules/.bin/prettier --check src/infra/http/ai-simulation-completion.test.ts test/fixtures/simulation/feat-44-completion.json
npm test -- enterprise/ai-turn simulate-ai-campaigns run-ai-simulation ai-simulation/index.test.ts ai-simulation-regression.test.ts ai-simulation-completion.test.ts --maxWorkers=3 --silent=false
```

Conferir as quatro comparações acima. Caso de borda de REQ-197, sem conclusão chega ao teto com média null. SWC exigiu Vitest fora do sandbox. O lint inicial apontou leitura de arquivo no domínio e o teste ficou junto à regressão em infra. Tipos, ESLint e Prettier passaram. Passaram 10 arquivos e 70 testes, com a medição opcional de REQ-283 desativada.

## Arquivos e retomada

Alterados docs/SPEC-BACKEND.md e docs/devlog/README.md. Criados docs/devlog/268-T-224-aceite-ia.md, src/infra/http/ai-simulation-completion.test.ts e test/fixtures/simulation/feat-44-completion.json. Sem alteração de contrato ou aviso ao frontend. Próxima tarefa T-225, FEAT-45, README B.30 (a) e proposta de contrato, após autorização.
