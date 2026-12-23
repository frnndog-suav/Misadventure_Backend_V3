# T-227 — Comparação de tolerâncias e entrega da FEAT-45

2026-12-23 · Concluída · SPEC-BACKEND v1.109 · CONTRATO v1.140 · Horas _____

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

## Retorno do frontend em 2026-12-23

Na T-325, os quatro cenários passaram pela tela contra a API real, sem divergências. O frontend restaurou o laboratório. A validação do frontend não cobriu o valor salvo por campanha, campanhas antigas com 0 nem o empate por tolerância.

FEAT-45 validada e T-227 concluída na lista da SPEC-BACKEND e no índice do devlog. CONTRATO v1.140 e ROADMAP v1.105 copiados integralmente do frontend, com SHA-256 idêntico em cada par. Sem mudança de formato ou código e sem nova execução de testes. Nenhuma pendência da FEAT-45.

Commit sugerido `test/compare ai tolerance and deliver feat-45 (t-227)`
