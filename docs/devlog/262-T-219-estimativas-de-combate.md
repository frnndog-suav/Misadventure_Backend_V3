# 262 — T-219 — Estimativas de dano, ameaça e risco

2026-12-22 · concluída · SPEC-BACKEND v1.106 · CONTRATO v1.134 · horas a preencher

## Objetivo e decisões

REQ-278 e REQ-279, D-221 a D-223. A resolução e a estimativa compartilham
probabilidade de acerto e dano arredondado por golpe. A estimativa pondera
dano e reflexão sem sorteio. A preparação de habilidades inimigas e a seleção
do alvo por perfil também são compartilhadas.

O retrato usa o combate e os dados dos participantes necessários às notas.
A projeção aplica dano médio, cura limitada à vida faltante ou fuga e percorre
o próximo turno de cada inimigo. A nota de combate é 1 menos o risco.
Para vida 6, cura 3 e ameaça 8, vale a fórmula explícita de REQ-279
(8/9), embora o exemplo indique 1. Derrubar o inimigo vence em ambos os casos.
A projeção não reproduz todas as reações e quebras de equipamento aleatórias.

## Arquivos

Em `src/domain/campaign/enterprise/`, criado `ai-turn/risk.ts` e alterados
`ai-turn/index.ts`, `entities/party/index.ts`, `combat/index.ts`,
`combat/combat.test.ts` e `ai-turn/amplify.test.ts`. Índice do devlog atualizado.

## Verificação

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- enterprise/combat/combat.test.ts -t REQ-27
npm test -- enterprise/combat enterprise/ai-turn entities/party/ simulate-ai-campaigns run-ai-simulation ai-simulation/index.test.ts ai-simulation-regression.test.ts --silent=false --maxWorkers=3
npm run typecheck
./node_modules/.bin/eslint src/domain/campaign/enterprise/{combat/index.ts,combat/combat.test.ts,ai-turn/index.ts,ai-turn/risk.ts,ai-turn/amplify.test.ts,entities/party/index.ts}
git diff --check
```

Dois testes falharam inicialmente pela ausência das funções. A comparação
do RNG foi corrigida para copiar a sequência como array. A média de acerto
e erro inclui a reflexão, inclusive no golpe que derruba o último inimigo.
O Caçador muda de alvo após a cura. A fuga supera um ataque sem dano letal
quando a ameaça persiste.

426 testes passaram em 29 arquivos. Tipagem e diff sem erros. O ESLint
apontou apenas `_cost` sem uso em `ai-turn/index.ts`, já presente no HEAD
na seleção de missões. Sem novas dependências de infraestrutura.

## Comparação com a T-218

Em `fixture.test-dimension`, os relatórios repetidos foram idênticos.
Os valores abaixo coincidem com a referência congelada.

| IAs | Semente | Execuções | completionRate | meanRoundsToComplete | knockoutsPer100Rounds |
| --- | --- | --- | --- | --- | --- |
| 2 | 42 | 20 | 0 | null | 0 |
| 6 | 7 | 20 | 0 | null | 0 |

Sem regressão. A melhora estrita exigida para fechar a FEAT-44 continua
pendente. Sem mudança de contrato ou dependência do frontend.

## Retomada

T-220 — Repertório de combate e informação onisciente (REQ-280, REQ-281, D-224).

Commit sugerido `feat/estimate combat damage and knockout risk (t-219)`
