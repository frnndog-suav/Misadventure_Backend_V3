# 263 — T-220 — Repertório de combate e informação onisciente

2026-12-22 · concluída · SPEC-BACKEND v1.106 · CONTRATO v1.134 · horas a preencher

## Objetivo e decisões

REQ-280, REQ-281 e D-224. A IA considera as habilidades e os efeitos
oferecidos pelo combate. Soma os alvos da área em uma intenção sem alvo
individual, conserva Amplificar em zero e desempata pela reserva de Vigor.
O simulador de custos registra as escolhas do caminho válido. A aplicação
continua passando pelos validadores do jogo.

A nota dos efeitos duradouros compara o dano esperado do ataque básico
e da resposta inimiga com e sem o efeito por até dois ciclos. São estimativas
sobre o retrato atual. Não há uma partida futura completa. A canalização
antes da liberação tem ganho dividido pelas cargas exigidas e mantém o
risco imediato sem o golpe.

A heurística de cartas combina a demanda das habilidades equipadas com a
escassez. A mão e o inventário têm peso integral, o deck pesa pelo inverso
da posição, o cofre pela metade e o descarte e os bens de terceiros por um
quarto. Esses pesos são escolhas de implementação. Só as cartas do próprio
jogador entram no pagamento. Descanso e consumíveis avaliam a compra real.
O ajuste da build continua respeitando as pastas e as travas.

## Arquivos

Em `src/domain/campaign/enterprise/`, criados `ai-turn/combat.ts`,
`ai-turn/information.ts` e `ai-turn/consumables.ts`. Alterados em `ai-turn/`
os arquivos `index.ts`, `risk.ts`, `build.ts`, `event-payments.ts`,
`amplify.test.ts` e `event-payments.test.ts`. Também mudaram
`combat/{abilities,index,payment}.ts` e `entities/party/index.ts`.
Testes em `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`
e `src/infra/database/drizzle/mappers/drizzle-party-mapper.test.ts`.
Índice do devlog atualizado.

## Verificação e problemas

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- enterprise/ai-turn -t 'REQ-280|REQ-281'
npm test -- enterprise/combat enterprise/ai-turn entities/party/ simulate-ai-campaigns run-ai-simulation ai-simulation/index.test.ts ai-simulation-regression.test.ts drizzle-party-mapper.test.ts --silent=false --maxWorkers=3 take-party-action enterprise/activatable-effects enterprise/effect-payment
npm run typecheck
./node_modules/.bin/eslint src/domain/campaign/enterprise/{ai-turn/{index,consumables,risk,build,information,combat,event-payments,event-payments.test,amplify.test},combat/{abilities,index,payment},entities/party/index}.ts src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts src/infra/database/drizzle/mappers/drizzle-party-mapper.test.ts
git diff --check
```

TDD com dez falhas iniciais de repertório, pagamento, reserva e descanso.
Os testes seguintes expuseram a escolha de recurso sem reposição, a compra
ignorada nos consumíveis e o dano evitado oculto por um ataque hipotético
letal. A fixture tem dois lobos, com duas opções por ataque individual.
Sem o bônus letal da arma, a aura de dois ciclos dobra a nota de um ciclo
e a de três mantém a mesma nota de dois. A cópia escolhida passa por
`takeCombatAction`. Projeção com `hand: []`, estado e RNG preservados.

REQ-190 também falhou no código da T-219 (`dd85b99`) carregado no Vitest.
Com 1 de vida, a IA escapava da reflexão. Só a fixture de reflexão passou
a priorizar a conclusão da dimensão para provocar o golpe fatal. As três
variantes passaram sem alterar as expectativas de vitória e respawn.

891 testes passaram em 47 arquivos. Tipagem e diff sem erros. O ESLint
apontou apenas `_cost` sem uso na seleção de missões, já registrado em 262.
Sem dependências novas de infraestrutura, mudança pública ou ponte com o frontend.

## Comparação com a T-218

REQ-277 em `fixture.test-dimension`. Os relatórios repetidos foram idênticos
e os resultados coincidiram com a referência congelada.

| IAs | Semente | Execuções por relatório | completionRate | meanRoundsToComplete | knockoutsPer100Rounds |
| --- | --- | --- | --- | --- | --- |
| 2 | 42 | 20 | 0 | null | 0 |
| 6 | 7 | 20 | 0 | null | 0 |

A melhora estrita para fechar a FEAT-44 permanece pendente.

## Retomada

T-221 — Meta do turno, rota e momento certo (REQ-282).
