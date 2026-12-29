# 314 — REUTILIZACAO — Reutilização primeiro, trabalho mais rápido e instruções separadas

2026-12-29 · aguardando revisão · SPEC-BACKEND v1.147 (só redação) · CONTRATO v1.181 (sem mudança) · Horas 0,25 (auto, 17:41–17:50)

## Objetivo

Trazer para o backend três mudanças que o autor já aprovou no frontend: procurar o que existe antes de criar, trabalhar mais rápido e separar as instruções de cada IA. Só instruções e documentação: nenhum código, teste, regra do jogo ou contrato mudou.

## Decisões

- **Instruções separadas:** cada IA do projeto lê só as próprias instruções. `docs/` é a única documentação comum e usa texto neutro: não cita nome de IA, arquivo de instruções nem comando de uma ferramenta.
- **Histórico preservado:** entradas antigas do devlog, linhas de histórico e tarefas concluídas ficam como estão. Só o texto vivo foi reescrito.
- **Reutilização primeiro:** antes de criar função, serviço, repositório, validador, tipo, consulta, utilitário, fixture ou auxiliar de teste, a ordem é usar, ampliar, mover para um lugar compartilhado e, só então, criar, com o motivo em uma frase. Duplicar sem justificativa bloqueia a revisão. Reutilizar não é forçar: se exigir várias exceções, criar outro sai mais barato.
- **Trabalho mais rápido:** leituras e checagens independentes em paralelo; nada de repetir um resultado que continua válido; documentos grandes lidos por trecho; uma tarefa aberta só bloqueia a próxima quando há dependência entre elas.
- **Conferência final:** guarda do domínio, tipos, lint, formatação, build e unitários afetados rodam em paralelo. Os e2e afetados continuam depois, sozinhos, porque falham por tempo quando dividem a máquina (devlogs 081, 283, 294).
- **Roteiro de verificação:** só se repete à mão o que os testes não cobrem.

Continuam iguais: testes primeiro, contrato primeiro, regras do jogo só no README, autorização do autor entre tarefas e guardas de segurança.

## Arquivos

- Criado: esta entrada.
- Alterados: instruções de trabalho e bloqueios de acesso, `.prettierignore`, `docs/SPEC-BACKEND.md`, `docs/EFEITOS-CATALOGO.md` (§0), `docs/devlog/README.md`, `docs/devlog/313-TESTES-AFETADOS-instrucoes.md`, `docs/devlog/tempo.html`.

## Duplicações encontradas (não corrigidas)

Funções com corpo idêntico, contadas por comparação de texto em `src/` e `test/`. Cada caso vira tarefa própria, se o autor autorizar.

| Função | Arquivos | Onde |
|---|---|---|
| `isRecord` e `isPlainObject` (mesma checagem) | 7 cópias locais, além da `isRecord` exportada em `src/domain/catalog/enterprise/value-objects/content/index.ts` | `enemy-blocks`, `create-party`, `game-config`, `migrate-abilities.ts` e, em `drizzle/mappers/`, `ability-renames.ts`, `one-enemy-per-block.ts` e `drizzle-game-config-mapper.ts` |
| `sameRef` | 2 | `list-editor-abilities`, `library-ability` |
| `isIntegerBetween` | 2 | `blacksmith-content`, `catalog-integrity` |
| `exists` | 2 | `load-content.ts`, `migrate-abilities.ts` |
| `main` | 7 | `test/prepare-*.cjs` |
| `loadDatabaseUrl` | 6 | `test/prepare-*.cjs` |
| `notAllowed` | 6 | e2e de `take-party-action` |
| `issuesOf` | 5 | testes de `party-action` |
| `invalid` | 4 | e2e de `take-party-action` |
| `problems` | 4 | testes de `catalog-integrity` e `effect-rules` |
| `published` | 4 | testes de `src/infra/content` |
| `messages` | 3 | testes de `src/infra/content` |
| `scriptedRng` | 3 | testes de `booster`, `market-trade`, `markets` |
| `fieldsOf` | 3 | testes `req-208`, `req-228`, `req-230` |
| `setup` | 3 | testes de `lab-config-presenter` |
| `visit`, `inv` | 3 cada | e2e de `take-party-action` |

Outros 10 auxiliares de teste aparecem em 2 arquivos cada. Há também auxiliares com o mesmo nome e corpo diferente, não comparados um a um: `playerOf` (15 definições), `partyOf` (14) e `prepareContent` (13).

## Como verificar

1. `git diff --stat`: só instruções, `.prettierignore` e documentos.
2. Na próxima tarefa, a resposta diz o que foi reutilizado e o motivo de cada criação.

## Problemas

- O `docs/ROADMAP.md` v1.154, com o protocolo de avisos em texto neutro, chegou depois do pedido. Comparado com a v1.153 daqui, só mudavam a versão, o parágrafo de avisos e o histórico; aplicado em 2026-12-29.
- As menções a ferramentas de trabalho em `docs/README.md` (III.1 e III.2), `docs/CONTRATO.md` (§3) e `docs/ROADMAP.md` (§2 e FEAT-00) saíram com as cópias do frontend de 2026-12-29. A introdução de `docs/CONTEUDO-CLASSES.md` continua na v1.0: a v1.1 foi anunciada, mas o arquivo não chegou.
- `docs/PROMPT-AGENTES-E-SKILLS.md` era um guia dedicado a uma IA. O README III.1 deixou de citá-lo (B.37), e o autor decidiu apagá-lo daqui em 2026-12-29. A entrada 000 ainda o menciona; o conteúdo está no histórico do Git.

## Checks

- `npm run format:check` acusa 5 arquivos que esta etapa não tocou: `content/123-123-123/equipment.json`, `content/123-123-123/item.json`, `content/abilities.json`, `src/domain/campaign/enterprise/entities/party/index.test.ts` e `src/infra/http/controllers/take-party-action/index.deck.controller.e2e-spec.ts`. O Prettier ignora `docs/` e as instruções de trabalho.
- Testes, tipos e build não foram executados: só instruções e documentação.

## Ponte com o frontend

Recebidos e aplicados: README B.37, ROADMAP v1.155 (inclui a v1.154) e CONTRATO v1.182, só com mudança de redação. `docs/GUIA-MODELOS-3D.md` recebido é igual à cópia daqui. Falta receber `docs/CONTEUDO-CLASSES.md` v1.1.

## Commit sugerido

`chore/prioritize reuse and keep ai instructions separate`
