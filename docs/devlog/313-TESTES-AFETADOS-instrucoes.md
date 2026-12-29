# 313 — TESTES-AFETADOS — Rodar só os testes necessários

2026-12-29 · aguardando revisão · SPEC-BACKEND v1.146 (sem mudança) · CONTRATO v1.181 (sem mudança) · Horas 0,25 (auto, 17:24–17:40)

## Objetivo

Parar de rodar testes demais em mudanças pequenas. Só instruções: nenhum código, teste, hook ou permissão mudou. A ideia veio da mesma revisão feita no frontend.

## O que causava o excesso

- A `/testar` mandava rodar a suíte inteira (configuração, schema, migração, módulo raiz), todos os unitários do domínio (`src/core`), todos os controllers (erros, `http.module`) ou todos os e2e (arquivo fora da tabela).
- `vitest related` em módulo compartilhado: os tipos de `card` alcançam 183 dos 242 arquivos unitários, e 65 módulos alcançam mais de 50, muitas vezes com a simulação de IA de 80 s junto.
- `take-party-action` tem 26 arquivos e2e, rodados sem separar por tema.
- Agentes, `/checar` e revisão podiam repetir os mesmos testes.

Nenhum hook, setting ou script do `package.json` dispara testes sozinho.

## Decisões

- A `/testar` é a fonte única: 11 regras aprovadas pelo autor, mapa por tipo de mudança, segundo plano e formato da saída. Os outros arquivos apontam para ela.
- **Paralelismo:** cada arquivo e2e tem schema próprio no Postgres e porta livre. O limite é a carga da máquina (devlogs 081, 283, 294), por isso os e2e rodam depois dos unitários e do build, com `--maxWorkers=2`.
- **Segundo plano:** a saída vai para `.vitest/*.log`, já ignorado pelo Git, porque o `scope-guard` só deixa ler dentro do projeto.
- **Docker:** a regra não mudou. Sem o Postgres no ar, os unitários rodam, o agente pede o banco ao autor e a tarefa fica aberta.
- **Simulação de IA:** só quando a mudança a afeta ou a pedido do autor.
- **`AGENTS.md`:** recebeu a regra completa em uma frase, sem apontar para a `/testar`, porque ele proíbe o Codex de ler instruções de outros assistentes.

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
- Alterados: `.claude/skills/` (`testar`, `checar`, `tarefa`, `contrato`, `retorno-frontend`), `.claude/agents/` (`domain-dev`, `infra-dev`, `spec-reviewer`, `test-writer`), `CLAUDE.md`, `AGENTS.md`, `docs/devlog/README.md`, `docs/devlog/tempo.html`, `.claude/tempo.jsonl`.

## Como verificar

Em uma sessão nova, na próxima `/tarefa`: só os testes novos rodam durante o TDD; os afetados rodam uma vez, no fim, em segundo plano; a resposta traz o total e as falhas.

## Problemas

O fluxo em segundo plano ainda não foi exercitado: os comandos da `/testar` §4 serão usados pela primeira vez na próxima tarefa.

## Checks

Testes, tipos e build não foram executados: só instruções. O Prettier ignora `docs`, `CLAUDE.md` e `.claude`; `AGENTS.md` está formatado no conteúdo, mas o `prettier --check` o acusa na cópia local por misturar fins de linha CRLF e LF, o que já ocorria antes desta etapa.

## Ponte com o frontend

Nada a levar.

## Commit sugerido

`chore/run only affected tests`
