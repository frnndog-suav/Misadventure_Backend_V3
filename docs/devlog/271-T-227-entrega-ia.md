# T-227 — Comparação de tolerâncias e entrega da FEAT-45

2026-12-23 · Aguardando validação integrada · SPEC-BACKEND v1.109 · CONTRATO v1.139 · Horas _____

## Objetivo e decisões

Comparar 0% e o padrão de 5% (REQ-285, D-223) e entregar a configuração do laboratório (REQ-286). Mantidas as duas dimensões de teste da FEAT-44, relógio fixo e limite de 200 rodadas. Cada linha usa 20 campanhas por configuração. A repetição de 0% e a execução com 5% explícitos reproduziram os relatórios de 0% e do padrão, respectivamente.

## Verificação em memória

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- ai-simulation-completion ai-simulation-regression ai-turn --reporter=verbose --silent=false
npm run typecheck
npx eslint src/infra/http/ai-simulation*.test.ts src/infra/http/contract-version.ts src/infra/http/controllers/health/index.controller.e2e-spec.ts
```

| Cenário | IAs | Semente | Conclusões 0% / 5% | Rodadas médias até concluir 0% / 5% | Relatórios diferentes |
|---|---:|---:|---:|---:|---:|
| Regressão | 2 | 42 | 0 / 0 | — | 0 |
| Regressão | 6 | 7 | 0 / 0 | — | 0 |
| Fragmento e porto | 2 | 42 | 20 / 20 | 2 / 2 | 0 |
| Fragmento e porto | 6 | 7 | 20 / 20 | 2 / 2 | 0 |

Zero nocautes por 100 rodadas em todas as linhas. Os 80 pares têm resultados iguais. A amostra não demonstra vantagem de uma configuração. Decisões individuais podem mudar, como no teste de descanso da T-226. Na borda, 0,95 e 1 empatam com 5% e diferem com 0%.

60 testes passaram e 1 foi ignorado. As quatro comparações passaram novamente com saída detalhada. Typecheck e ESLint sem erros.

## Arquivos e ponte

- src/infra/http/ai-simulation-completion.test.ts e ai-simulation-regression.test.ts no mesmo diretório
- src/infra/http/contract-version.ts e src/infra/http/controllers/health/index.controller.e2e-spec.ts
- docs/CONTRATO.md, docs/ROADMAP.md, docs/devlog/README.md e esta entrada

Com PostgreSQL de teste, os dois E2E selecionados passaram. REQ-01 confirmou GET /health com 200 e versão 1.139. REQ-286 confirmou os limites, as recusas e a fotografia da campanha após reset. O filtro excluiu 11 testes, incluindo as duas falhas anteriores de REQ-182 registradas no devlog 270.

Com o banco disponível, o Vitest inicia a API em processo.

```bash
cd /d/Github/Misadventure_Backend_V3
npm run test:e2e -- controllers/health ai-player-priorities -t 'REQ-0?2?8?[16]:' --reporter=verbose
```

Para a ponte, levar CONTRATO v1.139 e ROADMAP v1.103 completos. Com PostgreSQL e depois API real com laboratório ligado, conferir GET /health (1.139) e os quatro cenários da FEAT-45 em ambiente de teste limpo. Conferir padrão 5, persistência de 0 e 50, recusas de 2.5, -1 e 51 sem perder 50 e reset para 5. Aguardar retorno do frontend antes de marcar validado e fechar T-227.

Commit sugerido `test/compare ai tolerance and deliver feat-45 (t-227)`
