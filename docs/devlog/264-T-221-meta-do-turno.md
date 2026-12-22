# 264 — T-221 — Meta do turno, rota e momento certo

2026-12-22 · concluída · SPEC-BACKEND v1.106 · CONTRATO v1.134 · horas a preencher

## Objetivo e decisões

REQ-282 e D-222. A IA escolhe uma meta pela ordem do save a partir do risco
e das opções disponíveis. A meta é descartada após ordenar as intenções.
O risco usa a melhor previsão de ataque básico do REQ-279 contra os inimigos
da carta. Adotei risco até 0,5 para considerar o chefe vencível. A estimativa
cobre um ciclo. A prévia usa a pilha de eventos ou uma cópia do RNG para
estimar a compra. O agregado continua validando as ações.

A busca em largura usa o mapa inteiro e conta movimentos com a montaria.
O progresso da rota diminui com o custo. A IA procura cópias faltantes nos
baralhos de recompensa alcançáveis. Ter cópias suficientes não garante a
compra no próximo evento. A preparação inclui equipar espaços vazios,
comprar na vitrine, ajustar a build, reparar e refinar equipamento em uso.

## Arquivos

Em `src/domain/campaign/enterprise/`, criados `ai-turn/goal.ts` e
`ai-turn/goal.test.ts`. Alterados `ai-turn/index.ts`,
`ai-turn/quest-movement.ts` e `entities/party/index.ts`. Ajustados
`src/domain/campaign/application/use-cases/simulate-ai-campaigns/index.test.ts`
e o índice do devlog.

## Verificação e problemas

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- goal.test.ts
npm test -- enterprise/ai-turn entities/party/ simulate-ai-campaigns run-ai-simulation ai-simulation/index.test.ts ai-simulation-regression.test.ts --silent=false --maxWorkers=3 take-party-action enterprise/combat drizzle-party-mapper.test.ts enterprise/activatable-effects enterprise/effect-payment
npm test -- ai-simulation-regression.test.ts -t REQ-277 --silent=false
npm run typecheck
./node_modules/.bin/eslint src/domain/campaign/enterprise/{ai-turn/{index,goal,goal.test,quest-movement},entities/party/index}.ts src/domain/campaign/application/use-cases/simulate-ai-campaigns/index.test.ts
git diff --check
```

TDD com falhas nas metas, reserva, rota e evento perigoso. Os lobos originais
tinham ataque inferior à defesa e desfechos sem passos executáveis. O teste
agora usa um inimigo com dano efetivo. O caso de duas cópias exigidas e
apenas uma alcançável falhou até conferir a quantidade. No REQ-198, a IA
passou a evitar a emboscada letal. Um inimigo sem fuga com ataque 5 provoca
nocaute por dano acumulado e mantém as asserções de contagem e taxa.

Roteiro do REQ-282 em 12 testes. Conferir as cinco metas e a inversão das
prioridades, repetir a decisão sem alterar o RNG, atravessar uma rota de
70 movimentos, descansar antes do chefe e avançar após a recuperação.
No limite de 0,5 a recuperação não ganha prioridade. Acima dele a IA evita
abrir o evento. A conclusão reserva consumíveis e Vigor.

903 testes passaram em 48 arquivos. Tipagem, ESLint e diff sem erros.
Sem dependência nova de infraestrutura, migração ou alteração pública.
Sem ponte com o frontend.

## Comparação com a T-218

REQ-277 em `fixture.test-dimension`, teto padrão e 20 execuções por
relatório. As repetições foram idênticas. Referência e resultado atual
coincidiram nas três métricas.

| IAs | Semente | completionRate | meanRoundsToComplete | knockoutsPer100Rounds |
| --- | --- | --- | --- | --- |
| 2 | 42 | 0 | null | 0 |
| 6 | 7 | 0 | null | 0 |

Sem conclusões nem nocautes. A melhora estrita para o aceite da FEAT-44
segue pendente na T-224.

## Retomada

T-222 — Sequências curtas e desempenho (REQ-283, D-224).

Commit sugerido `feat/plan ai turn goals and routes (t-221)`.
