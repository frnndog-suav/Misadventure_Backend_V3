# 313 — TESTES-AFETADOS — Rodar só os testes necessários

2026-12-29 · concluída · SPEC-BACKEND v1.146 (sem mudança) · CONTRATO v1.181 (sem mudança) · Horas 0,25 (auto, 17:24–17:40)

## Objetivo

Parar de rodar testes demais em mudanças pequenas. Só instruções: nenhum código, teste, hook ou permissão mudou. A ideia veio da mesma revisão feita no frontend.

## O que causava o excesso

- As regras de teste mandavam rodar a suíte inteira (configuração, schema, migração, módulo raiz), todos os unitários do domínio (`src/core`), todos os controllers (erros, `http.module`) ou todos os e2e (arquivo fora da tabela).
- `vitest related` em módulo compartilhado: os tipos de `card` alcançam 183 dos 242 arquivos unitários, e 65 módulos alcançam mais de 50, muitas vezes com a simulação de IA de 80 s junto.
- `take-party-action` tem 26 arquivos e2e, rodados sem separar por tema.
- Implementação, conferência final e revisão podiam repetir os mesmos testes.

Nenhuma automação, configuração ou script do `package.json` dispara testes sozinho.

## Decisões

- As regras de teste têm uma fonte única nas instruções de trabalho: 11 regras aprovadas pelo autor, mapa por tipo de mudança, segundo plano e formato da saída.
- **Paralelismo:** cada arquivo e2e tem schema próprio no Postgres e porta livre. O limite é a carga da máquina (devlogs 081, 283, 294), por isso os e2e rodam depois dos unitários e do build, com `--maxWorkers=2`.
- **Segundo plano:** a saída vai para `.vitest/*.log`, já ignorado pelo Git, porque a guarda de escopo só deixa ler dentro do projeto.
- **Docker:** a regra não mudou. Sem o Postgres no ar, os unitários rodam, o banco é pedido ao autor e a tarefa fica aberta.
- **Simulação de IA:** só quando a mudança a afeta ou a pedido do autor.

## Testes lentos (não corrigidos; ficam para outra tarefa)

Medidas do cache de durações do Vitest (`node_modules/.vite/vitest`), sem rodar nada:

| Arquivo | Tempo | Causa provável |
|---|---|---|
| `src/infra/http/ai-simulation-regression.test.ts` | 79,6 s, cerca de 75% da soma dos unitários (106 s) | repete dezenas de campanhas para provar o determinismo |
| `take-party-action/ai-advance.controller.e2e-spec.ts` | 15,2 s | não investigada |
| `take-party-action/index.effects.controller.e2e-spec.ts` | 5,3 s | não investigada |
| `take-party-action/index.quests.controller.e2e-spec.ts` | 5,2 s | não investigada |

## Arquivos

- Criado: esta entrada.
- Alterados: instruções de trabalho, `docs/devlog/README.md`, `docs/devlog/tempo.html`.

## Como verificar

Em uma sessão nova, na próxima tarefa: só os testes novos rodam durante o TDD; os afetados rodam uma vez, no fim, em segundo plano; a resposta traz o total e as falhas.

## Problemas

O fluxo em segundo plano ainda não foi exercitado: os comandos novos serão usados pela primeira vez na próxima tarefa.

## Checks

Testes, tipos e build não foram executados: só instruções. O Prettier ignora `docs` e as instruções de trabalho.

## Ponte com o frontend

Nada a levar.

## Commit sugerido

`chore/run only affected tests`
