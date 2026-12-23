# 266 — T-222 — Sequências curtas e desempenho

2026-12-22 · concluída · SPEC-BACKEND v1.107 · CONTRATO v1.135 · horas a preencher

## Objetivo e decisões

FEAT-44, REQ-283, D-222 e D-224. A busca ordena sequências de até três ações com largura quatro e teto de 200 avaliações de sequência. A geração das opções precede a contagem. Conta o maior avanço por prioridade, soma o saldo de ouro e desempata por Vigor e pela primeira ação. Mantém alternativas para recusa pelos validadores. O laço existente pede novas intenções após cada aplicação.

Projeções locais de movimento, recuperação, compra de equipamento, equipar e consumíveis. As demais ações encerram o ramo, inclusive combate e eventos. O retrato não simula reposição do mercado nem sorteios. A prévia de risco aceita o jogador projetado. Sem mudança de save ou ponte.

## Arquivos

Em src/domain/campaign/enterprise, ai-turn/{index,sequence,sequence.test,goal,goal.test,consumables}.ts e entities/party/index.ts. Também src/infra/http/ai-simulation-regression.test.ts, test/measure-ai-283.sh e docs/devlog/{README,266-T-222-sequencias}.md.

## Verificação

```bash
cd /d/Github/Misadventure_Backend_V3
npm run typecheck
npm test -- enterprise/ai-turn entities/party/ simulate-ai-campaigns run-ai-simulation ai-simulation/index.test.ts ai-simulation-regression.test.ts --silent=false --maxWorkers=3 take-party-action enterprise/combat drizzle-party-mapper.test.ts enterprise/activatable-effects enterprise/effect-payment
MEASURE_AI=1 npm test -- ai-simulation-regression.test.ts -t REQ-283 --reporter=verbose
```

Primeira falha por ausência de sequence.ts. O cenário do chefe falhou até a previsão considerar a vida recuperada. SWC precisou carregar o módulo nativo fora do sandbox. Tipos e ESLint dos arquivos de IA e regressão passaram. 49 arquivos, 906 testes verdes e uma medição opcional executada separadamente. Carga máxima em processo, 57,824 s e 52,191 s após ajuste. REQ-277 com 20 execuções por configuração (2 IAs, semente 42 e 6 IAs, semente 7), determinismo confirmado. Como na T-218, conclusão e nocautes por 100 rodadas em zero, média de rodadas até conclusão nula. Melhora estrita pendente.

## Retomada

Com PostgreSQL e depois API local na porta 3000, laboratório habilitado e fixture da T-125, o autor mede em outro Git Bash. Evitar uso concorrente do laboratório. O script ajusta maxPlayers e os tetos de simulação e restaura os três valores ao sair. Com curl simulado, 68,2 s passou e 68,3 s falhou, ambos com restauração.

```bash
cd /d/Github/Misadventure_Backend_V3
bash test/measure-ai-283.sh
```

Esperado HTTP 200, 6 IAs, semente 42, 100 execuções, teto 300, até 68,2 s. Registrar o retorno antes de fechar T-222. Próxima tarefa T-223, REQ-284.

Commit sugerido `feat/plan short ai action sequences (t-222)`.

## 2026-12-22 — Ajuste após medição HTTP

Horas a preencher. O autor mediu HTTP 200 em 71,719084 s, 100 execuções, teto 300. A configuração inicial 6/20/200 foi restaurada. O tempo excedeu o limite de REQ-283 em 3,519084 s.

Mantidos os limites de D-224. Em src/domain/campaign/enterprise/ai-turn, index.ts adia o cálculo de valores até a primeira consulta e encerra a escolha sem PA após verificar pendências e consumíveis. build.ts evita montar opções sem cartas nas pastas. Em src/domain/campaign/application/use-cases, simulate-ai-campaigns/index.ts indexa a coleção por pedido e take-party-action/index.ts reutiliza as cartas na simulação, consultando o catálogo para referências externas na ordem original.

Os novos testes em ai-turn/goal.test.ts e simulate-ai-campaigns/index.test.ts falharam antes dos ajustes por previsão de evento sem PA e consulta redundante ao catálogo. Repetidos os comandos de verificação acima. TypeScript e ESLint dos seis arquivos passaram. 908 testes verdes em 49 arquivos, medição opcional executada separadamente. REQ-277 manteve o determinismo e as métricas da T-218. Em processo, 45,304 s após o primeiro ajuste e 39,708 s com ambos. Aguardando repetição do roteiro HTTP pelo autor antes da T-223.

Commit sugerido `perf/reduce repeated work in ai simulations (t-222)`.

## 2026-12-22 — Conferência do catálogo da medição

Horas a preencher. Segunda execução do autor na porta 3000, HTTP 200 em 71,566714 s, 100 execuções, teto 300 e configuração restaurada. O GET de /catalog/cards/fixture.test-dimension nessa porta mostrou a exigência de três fixture.shard na Mina Velha da FEAT-19. A dimensão de test/fixtures/content usada na T-125 (entrada 135) não tem objetivo de conclusão. As medições na porta 3000 não confirmam o desempenho no cenário de referência. A versão do contrato 1.135 não identifica o commit em execução.

Ajustado test/measure-ai-283.sh para aceitar AI_283_PORT e rejeitar dimensão com objetivo antes de acessar o laboratório. Com curl simulado, o roteiro anterior acessava o laboratório nesse caso. Após a correção, interrompeu antes do acesso. Na porta simulada 3001, 68,2 s passou, 68,3 s falhou e ambas restauraram a configuração.

Com PostgreSQL ativo, preservar a porta 3000 para a FEAT-19. O autor inicia a API da T-125 em outro Git Bash.

```bash
cd /d/Github/Misadventure_Backend_V3
PORT=3001 CONTENT_DIR=test/fixtures/content LAB_ENABLED=true npm run start:dev
```

Após conferir a dimensão da porta 3001, repetir o roteiro em terminal separado. As duas APIs podem compartilhar a configuração do laboratório, então evitar uso simultâneo durante a medição.

```bash
cd /d/Github/Misadventure_Backend_V3
AI_283_PORT=3001 bash test/measure-ai-283.sh
```

Commit sugerido `test/check simulation fixture before timing (t-222)`.

## 2026-12-22 — Fechamento da T-222

Horas a preencher. Na porta 3001, GET /health confirmou o contrato 1.135. A dimensão fixture.test-dimension tinha completion nulo, efeitos e baralhos iguais aos da referência da T-125. O autor executou o roteiro acima com 6 IAs, semente 42, 100 execuções e teto de 300 rodadas. HTTP 200 em 33,550170 s, abaixo do limite de 68,2 s de REQ-283. GET /lab/config confirmou a restauração de maxPlayers, aiSimulationMaxRuns e aiSimulationMaxRounds para 6, 20 e 200.

Fechamento registrado nesta entrada e em docs/devlog/README.md. Próxima tarefa T-223, cooperação (REQ-284). A melhora das métricas da FEAT-44 continua pendente de avaliação na T-224.

Commit sugerido `docs/record ai simulation performance and close t-222`.
