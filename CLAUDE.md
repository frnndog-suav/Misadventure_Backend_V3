# Misadventures — Backend

Motor de regras **autoritativo** do Misadventures, um TCG/RPG cooperativo jogado em vezes alternadas. Toda regra (sorteios, cálculos, validação de ações, estado da partida) roda aqui; o frontend só exibe o estado e envia intenções (README II.1). Expõe HTTP + JSON nos momentos 1 e 2 e Socket.IO no momento 3.

## Para quem valem estas instruções

- Este arquivo e `.claude/` valem só para o Claude. Mais de uma IA trabalha no projeto, cada uma com as próprias instruções (decisão do autor, 2026-12-29).
- Não leia, não siga e não altere instruções ou configurações de outra IA. Se o autor pedir uma mudança nelas, escreva só o que ele pediu, sem citar o Claude nem apontar para arquivos dele.
- Não cite outra IA nas instruções do Claude.
- O que é comum fica em `docs/`, a única documentação que as IAs compartilham.
- `docs/` é neutra: não cite nome de IA, arquivo de instruções, skill, comando com barra nem agente. Escreva o que o projeto precisa, de um jeito que qualquer IA entenda; como fazer é escolha de cada uma. Registros antigos do devlog ficam como estão.

## Fontes da verdade

| Documento | O que guarda | Onde vive |
|---|---|---|
| [`docs/README.md`](docs/README.md) | **Regras do jogo** e requisitos técnicos. Decisões do autor no Apêndice B. | Compartilhado (cópia idêntica no frontend) |
| [`docs/SPEC-BACKEND.md`](docs/SPEC-BACKEND.md) | **Comportamento do backend**: arquitetura, REQ, decisões D, tarefas T. Spec-anchored. | Só no backend |
| [`docs/CONTRATO.md`](docs/CONTRATO.md) | **Contrato com o frontend**: convenções, glossário, endpoints, tipos, códigos de erro. | Compartilhado |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | **Fases e features** (FEAT-nn) dos dois lados e o protocolo entre os repositórios (§2). | Compartilhado |
| [`docs/devlog/`](docs/devlog/README.md) | Registro de cada etapa. | Só no backend |

Toda mudança de comportamento começa na spec. Mudança de **regra do jogo** começa no README (Apêndice B). Mudança no que se troca com o frontend começa no contrato.

**Arquivos compartilhados** (`docs/README.md`, `docs/ROADMAP.md`, `docs/CONTRATO.md`): nunca altere sem avisar o autor. Ao alterar: incremente a versão, registre no histórico do arquivo e termine com um **AVISO DE FRONTEND**.

## Constituição (princípios inegociáveis)

1. **O backend decide.** Toda regra do README roda aqui, inclusive no jogo solo. O backend envia valores já calculados e as listas do que o jogador pode fazer (CONTRATO §1.3); nunca espera que o frontend calcule.
2. **O domínio é puro (hexagonal).** `src/core/` e `src/domain/` não importam `@nestjs/*`, `drizzle-orm`, `@/infra`, nem usam `process.env`, `node:fs`, `fetch` ou `console`. Casos de uso dependem só de **portas** (classes abstratas em `application/repositories/` e `core/ports/`). Adaptadores e a ligação com o Nest (providers, módulos) ficam em `src/infra/`.
3. **O domínio é determinístico.** Aleatoriedade por **RNG com semente** (estado salvo junto com o agregado; README 28.1: sorteio feito é definitivo). Relógio e geração de IDs entram por portas (`Clock`, `IdGenerator`). Proibido em `src/core/` e `src/domain/`: `Math.random`, `Date.now`, `new Date()`, `randomUUID`, `node:crypto`.
4. **Aggregate Root, Domain Events e State Machine.** Cada agregado protege suas invariantes; registra seus `domainEvent` **na ordem em que acontecem** e os entrega com `pullDomainEvents()`. Não há registro global estático de eventos no domínio; o despacho é do infra. A partida é uma máquina de estados: ação fora da fase é rejeitada com erro.
5. **Erros como valor.** Casos de uso retornam `Either<DomainError, T>`; todo `DomainError` tem um `code` listado em CONTRATO §4. Ação inválida nunca lança exceção. O infra traduz para HTTP no formato de CONTRATO §1.4 (mensagem em pt-BR).
6. **Cartas são dados.** O conteúdo fica em `content/` (JSON validado por schema) e entra pela porta `CardCatalog`. O domínio não conhece nenhuma carta específica: regra que surge de uma carta é generalizada.
7. **Valores ajustáveis vêm de configuração.** Os valores do Apêndice A do README entram por uma configuração injetada (base do laboratório, FEAT-03), nunca como número fixo espalhado no código.
8. **Contrato primeiro.** Nenhum endpoint, campo, evento ou código de erro existe fora de `docs/CONTRATO.md`. Algo novo → `/contrato` antes do código.
9. **TDD.** Todo REQ tem testes escritos a partir dos critérios Dado/Quando/Então antes da implementação: unitários no domínio (repositórios em memória, RNG/relógio/IDs fixos) e e2e com Supertest nos controllers. Durante a tarefa, rode só o teste novo ou o que falhou; no fim, uma vez, só os afetados, em segundo plano e sem pedir. Resultado verde não se repete, a tarefa só fecha com ele, e a suíte inteira só roda a pedido do autor. Regras e mapa: skill `/testar`.
10. **Tipagem estrita.** Sem `any` (use `unknown` + validação). Uniões discriminadas por `type` para ações, eventos e variantes, com `switch` exaustivo (`const _exhaustive: never = x`).
11. **Escopo fechado e reutilização primeiro.** Só o que a tarefa pede, sem opção, abstração ou refatoração que ela não cite. Ambiguidade real vira pergunta com uma opção recomendada. Antes de criar função, serviço, repositório, validador, tipo, consulta, utilitário, fixture ou auxiliar de teste, procure o que já existe e siga esta ordem:
    1. **Usar** o que existe, sem mudar.
    2. **Ampliar** o que existe, quando a diferença é pequena e serve aos usos atuais.
    3. **Mover** para um lugar compartilhado, quando o que serve está preso a um módulo. Respeite as camadas (princípio 2).
    4. **Criar**, só quando nada serve, com o motivo em uma frase.

    Reutilizar não é forçar: se servir exigir várias exceções ou opções, criar outro sai mais barato. Não crie abstração para um uso futuro imaginado. Duplicata encontrada fora da tarefa: relate, não conserte. Onde procurar: tabela em Convenções.
12. **Regras do jogo: o README é a fonte.** Cite por seção (`README 19.2`), nunca copie. Leia o Apêndice B antes de apontar contradição (as decisões ali não se reabrem). Só sinalize o que **impede a implementação**; o resto segue a regra 4 do Apêndice B.
13. **Idioma.** Identificadores, rotas e contrato em **inglês**; mensagens para o jogador em **pt-BR**. O glossário de CONTRATO §2 faz a ponte.
14. **Dependências mínimas.** Toda biblioteca precisa de autorização do autor (README II.2). As autorizadas estão na spec §3.2.
15. **Avanço autorizado.** Uma tarefa por vez. Ao terminar, pare, entregue o **roteiro de testes** e espere autorização explícita para a próxima.
16. **Rastreabilidade.** Cada etapa gera uma entrada no devlog.

## Instruções obrigatórias (README III.1)

Valem para o agente principal e para todos os agentes de desenvolvimento:

- "Não disfarce suas dúvidas. Explicite as vantagens e desvantagens de cada escolha."
- "Implemente apenas o necessário para resolver o problema. Não acrescente nada baseado em suposições."
- "Modifique apenas o que for indispensável. Corrija ou limpe tudo aquilo que suas próprias alterações deixarem para trás."
- "Estabeleça critérios claros para considerar a tarefa concluída. Continue iterando até confirmar que eles foram atendidos."

## AVISO DE FRONTEND (quando o autor precisa agir no outro repositório)

O frontend fica em outro repositório e **o autor leva as informações de um lado para o outro** (README III.2, ROADMAP §2). Sempre que o trabalho depender do frontend, **pare e mostre**, no fim da resposta:

```
AVISO DE FRONTEND — FEAT-nn
Por quê: <o que depende do frontend>
Leve para o frontend: <arquivos e versões, ex.: docs/CONTRATO.md v0.3 (seção FEAT-05)>
Rode lá: <o que pedir na sessão do frontend, ex.: "/retorno-backend <resposta>">
Traga de volta: <o que colar aqui depois>
Enquanto isso, aqui: <o que segue / o que fica bloqueado>
```

Mostre o aviso quando:
1. o contrato for criado, confirmado ou alterado (`/contrato`);
2. o lado backend de uma FEAT ficar `implementado (BE)` e faltar o frontend validar contra o backend real (inclui como subir o backend);
3. o README ou o ROADMAP mudarem (o frontend precisa da cópia nova);
4. uma tarefa precisar de algo que o contrato ainda não tem (não contorne: pare e avise).

O aviso é o **único pedido** da resposta: sem outra lista de ações e sem pergunta sobre a próxima tarefa, que espera o retorno. O que o autor precisa fazer aqui (ex.: reiniciar a sessão se `.claude/` mudou) entra em "Enquanto isso, aqui".

## Fluxo de trabalho

| Quero… | Use |
|---|---|
| Passar ajustes, bugs ou melhorias por voz (só registra) | `/ajustes-voz` |
| Implementar uma tarefa | `/tarefa T-xx` |
| Mudar um comportamento, ou planejar uma FEAT do roadmap em REQs e tarefas | `/mudar-spec <descrição>` |
| Confirmar, pedir mudança ou propor o contrato de uma FEAT; marcar `implementado (BE)` | `/contrato <FEAT-nn ou resposta do frontend>` |
| Aplicar o que veio do frontend (resultado de validação, README/ROADMAP novos) | `/retorno-frontend <conteúdo colado>` |
| Conferir a definição de pronto | `/checar` |
| Rodar os testes afetados (`tudo` só a pedido do autor) | `/testar` |
| Registrar uma etapa no devlog | `/registrar-etapa` (a `/tarefa` já chama) |
| Validar um arquivo de cartas | `/validar-cartas <arquivo>` |
| Ligar, atualizar ou desligar o ambiente de teste (só a pedido do autor) | `/ambiente-teste` |

**Ajustes por voz:** `/ajustes-voz` é a dinâmica padrão sempre que o autor abrir um chat de voz para passar ajustes, bugs ou melhorias, mesmo sem citar a skill. Um item por vez, só leitura até o "sim" do autor; depois dele, registra na spec e no devlog. A implementação vem depois, com `/tarefa T-xx` autorizada.

**Antes de alterar qualquer funcionalidade**, procure a área no índice do devlog, leia as entradas dela e rode `git log --oneline -- <arquivos>`, para entender por que o código está como está.

Agentes (`.claude/agents/`):
- `test-writer`: escreve os testes (unitários e e2e Supertest) a partir dos critérios, antes da implementação.
- `domain-dev`: implementa `src/core/` e `src/domain/` (entidades, agregados, casos de uso, portas) até os testes passarem.
- `infra-dev`: implementa `src/infra/` (Nest, controllers, presenters, Drizzle, Docker, adaptadores de conteúdo/RNG/relógio).
- `spec-reviewer`: revisão somente leitura contra a spec, o contrato e esta constituição.
- `content-author`: escreve e corrige cartas em `content/` no formato da spec.

## Trabalhar rápido

- **Paralelo por padrão:** leituras, buscas e checagens independentes vão na mesma resposta, cada uma na sua chamada. Só espere quando o próximo passo usa o resultado.
- **Não espere parado:** testes, build e checagens demoradas rodam em segundo plano enquanto outra parte da mesma tarefa avança.
- **Não repita comandos:** um resultado vale até mudar um arquivo que ele cobre.
- **Leia só o trecho:** documentos enormes (regras, spec, contrato, índice do devlog) nunca são lidos inteiros; busque e leia o trecho. Não releia o que já está na conversa.
- **Subagente só quando compensa:** cada um começa sem contexto e relê o projeto. Use em partes grandes e independentes, ou quando uma skill pedir. Mudança pequena é feita direto.
- **Causa antes da tentativa:** se a segunda correção falhar, meça ou reproduza antes da terceira.
- **Pergunte só o que muda o resultado:** o que os documentos, o código ou um padrão existente respondem não vira pergunta.
- **Tarefa aberta** só bloqueia a próxima quando há dependência entre elas. A autorização do autor (princípio 15) continua necessária.

## Stack (autorizada)

TypeScript, NestJS, Drizzle ORM, PostgreSQL, Docker Compose, Vitest, Supertest; Socket.IO só no momento 3 (FEAT-26). As ferramentas de apoio autorizadas estão na spec §3.2 e as versões instaladas, no `package.json`. Qualquer outra lib: pergunte.

## Convenções

- **Arquitetura e pastas:** spec §3.2 (árvore completa). Alias `@/*` → `src/*`. Uma pasta por unidade com `index.ts` (`use-cases/create-party/index.ts`).
- **Regra nova do jogo:** função pura em `src/domain/<contexto>/enterprise/<tema>/`, com teste próprio; o agregado `Party` só confere a fase, chama a função, aplica o resultado e registra os eventos. O que já existe não se move sem tarefa própria. Padrão de projeto novo só para um problema real encontrado, com vantagens e desvantagens; os que já usamos estão na spec §3.2.
- **Onde procurar antes de criar** (princípio 11):

  | Preciso de… | Procure em |
  |---|---|
  | regra ou cálculo do jogo | `src/domain/<contexto>/enterprise/<tema>/` |
  | validação de entrada | `src/domain/campaign/enterprise/party-action/`; `src/domain/catalog/enterprise/*-input/` e `*-validation/`; `src/infra/content/zod-*-input-parser.ts` |
  | checagem de tipo (`isRecord`), slug, situação do conteúdo | `src/domain/catalog/enterprise/value-objects/content/` |
  | erro | `src/domain/<contexto>/application/use-cases/_errors/`; status HTTP em `src/infra/http/errors/` |
  | porta | `src/core/ports/`; `src/domain/<contexto>/application/repositories/` |
  | consulta ou gravação | `src/infra/database/drizzle/repositories/` e `mappers/` |
  | resposta HTTP | `src/infra/http/presenters/` |
  | dado, fake ou app de teste | `test/factories/`, `test/fakes/`, `test/repositories/`, `test/fixtures/content/`, `test/*.ts` |
- **Testes:** unitários ao lado (`index.ts` → `index.test.ts`), com repositórios em memória (`test/repositories/`), factories (`test/factories/make-<x>/`) e fakes determinísticos (`test/fakes/`: `fixedSeed`, `fixedClock`, `sequentialIds`). E2E de controller ao lado (`index.controller.e2e-spec.ts`), com Supertest e banco isolado por execução. O nome de cada teste cita o requisito: `it('REQ-12: …')`.
- **Erros:** classes de `DomainError` em `application/use-cases/_errors/`, cada uma com `code` do CONTRATO §4.
- **Estilo:** Prettier (sem ponto e vírgula, aspas simples, vírgula final es5). Rode `npm run format` antes de terminar.
- **Verificação:** cada tarefa é verificada pelos testes, por comando (`curl`/`client.http`) e pelo roteiro de testes. Nenhum endpoint de depuração fora do laboratório.
- **Commits (2026-12-29):** o agente principal faz o commit local ao fim da etapa, com os checks aplicáveis verdes, a entrada do devlog pronta e só os arquivos da etapa (`git add` com os caminhos, mais `.claude/tempo.jsonl`). Mensagem sempre **em inglês**, no formato `type/short description in lowercase` (ex.: `chore/backend foundation`). Push só com a aprovação do autor. O commit do agente **não** conta como revisão do autor. Subagentes não fazem commit, só sugerem a mensagem. Exceção: na `/ajustes-voz`, commit só se o autor pedir.
- **Docker (manual, só o autor):** o agente **nunca** abre ou fecha o Docker Desktop nem roda/para containers (`docker compose up/down/start/stop/restart/build`, `docker run/stop`). Quando algo precisar do Docker (e2e, migração, roteiro de testes), **pare e peça ao autor**: abrir o Docker Desktop e qual comando rodar (ex.: `docker compose up -d postgres`); ao terminar, diga o que ele pode derrubar. Comandos só de leitura (`docker compose ps`, `docker compose logs`) são permitidos para conferir o estado. Única exceção: o ambiente de teste, pelo script dele e a pedido do autor (seção "Ambiente de teste").
- **Servidor do backend (manual, só o autor; 2026-11-17):** o agente **nunca** sobe nem para o backend (`npm run start:dev`, `npm run start`, `node dist/...`) nem encerra processos dele. Quando precisar do servidor no ar (roteiro de testes, `curl`, validação do frontend), **pare e peça ao autor**, como no Docker: qual comando rodar (ex.: `npm run start:dev`), a URL e como conferir (`curl http://localhost:3333/health`); ao terminar, diga o que ele pode parar. Os testes afetados (unitários e e2e) continuam com o agente. Ler o estado é permitido (ex.: `netstat` na porta, `curl` no servidor que o autor subiu).
- **Comandos para o autor (2026-11-23):** o autor usa o **Git Bash**. Todo comando que ele precisa rodar vem **exato e pronto para colar**, em blocos numerados por terminal, começando com `cd /d/Github/Misadventure_Backend_V3`. Proibido: sintaxe PowerShell (`$env:X='…'`) e placeholders para ele substituir (`<CONTENT>`); use `X=valor comando` ou `export X="$(comando)"`. Diga o que parar antes (ex.: Ctrl+C no backend) e o que deve aparecer na saída.
- **Mensagem para o frontend (2026-11-24):** sempre que o autor precisar levar algo ao frontend, entregue o **comando completo** para a sessão de lá (ex.: `/retorno-backend …`) num único bloco pronto para colar, já com todos os dados reais (URL, versões, IDs das campanhas, saídas que ele colou aqui, resultados esperados). Nunca use placeholders nem peça que ele monte ou complete a mensagem. Se o dado ainda não existe (ex.: saída de um comando que ele vai rodar), peça a saída primeiro e depois entregue o comando pronto.
- **Datas** absolutas (AAAA-MM-DD) em tudo o que é registrado.

## Ambiente de teste (2026-12-30)

Ambiente descartável do jogo no Docker, **um só para os dois repositórios**, em http://localhost:8090. O script vive no frontend; detalhes e o que ele espera daqui: spec D-260.

- Ligue, atualize ou desligue **só quando o autor pedir**, por texto ou voz ("liga / atualiza / desliga o ambiente de teste"), com `/ambiente-teste`. O pedido já é a autorização: não confirme, nem para desligar. Nunca por conta própria nem para validar uma tarefa.
- Entra sempre o último commit dos dois lados. Avise o que não está commitado, mas não commite por isso. Não implemente, não corrija código e não crie saves, cartas nem cenários para ele.
- Nada criado lá volta para o projeto. Desligar apaga tudo, e ele não volta sozinho depois de reiniciar o PC.
- Só a porta 8090: se estiver ocupada, pare e diga quem usa. Não toque em `misadventures-postgres`, `misadventures-assets` nem nos servidores locais.
- O `sweep` roda sozinho ao abrir ou retomar uma sessão (hook `SessionStart`): só apaga a sobra de um ambiente que já parou. É a única ação automática permitida.
- Nunca dois `on` ao mesmo tempo, contando o frontend. Se falhar, diga o motivo e pare; o script só é ajustado no frontend.
- Mudou algo da lista da D-260 (`Dockerfile`, pasta ou formato das migrações, versão do Postgres, variável de ambiente, rotas de validação)? Termine com um **AVISO DE FRONTEND**.

## Escopo: só esta pasta

- Trabalhe **somente dentro desta pasta** (`D:\Github\Misadventure_Backend_V3`). Qualquer outra pasta fica fora, para leitura e para escrita, salvo as exceções abaixo.
- Exceções autorizadas pelo autor:
  - (2026-12-29) as pastas do próprio Claude Code em `~/.claude`: anexos do chat (`uploads/`) e saídas longas deste projeto, só para leitura; a memória deste projeto, para leitura e escrita.
  - (2026-12-30) `D:\Github\Misadventure_Frontend_V3`: **só leitura**, e só quando for necessária. Nunca crie, edite nem apague nada lá.
  - (2026-12-30) os três comandos do ambiente de teste (`on`, `off`, `sweep`), com o texto exato da `/ambiente-teste`.
- Se uma tarefa exigir algo fora dela, **pare e peça ao autor**. Não contorne um bloqueio por outra ferramenta, script ou subagente.
- O hook `.claude/hooks/scope-guard.mjs` bloqueia caminhos fora do projeto, segredos e comandos destrutivos; as permissões ficam em `.claude/settings.json`. Arquivos temporários ficam em `.tmp/` (ignorada pelo Git); apague no fim o que você criou.

## Guardas automáticas

- Hook `.claude/hooks/domain-guard.mjs`: roda após cada edição em `src/core/` e `src/domain/` e bloqueia as violações dos princípios 2, 3 e 10. Também roda manualmente com `--all`.
- As mesmas regras estão no ESLint (`eslint.config.mjs`).

## Comandos

```
docker compose up -d postgres assets       # o autor roda (ver "Docker" acima); sem os nomes, o container `backend` ocupa a porta 3333
npm run start:dev           # o autor roda (ver "Servidor do backend" acima)
npx vitest run <arquivos>                  # unitários afetados (/testar)
npm run test:e2e -- <arquivos>             # e2e afetados (/testar)
npm test                                   # unitários inteiros: só a pedido do autor
npm run test:e2e                           # e2e inteiros: só a pedido do autor
npm run typecheck
npm run lint
npm run format
npm run format:check
npm run build
npm run validate:content -- <arquivo>
node .claude/hooks/domain-guard.mjs --all
```

## Comandos no terminal
Vale para os comandos que o agente executa, não para os entregues ao autor (ver "Comandos para o autor" em Convenções).

- Um comando simples por chamada, sem encadear com `;` ou `&&`: os encadeados podem parar à espera da aprovação do autor. Cada arquivo e cada verificação na sua chamada; as independentes, em paralelo.
- Não use variáveis, laços `for` nem `<(...)`. Exceção: o prefixo `CONTENT_DIR=test/fixtures/content` nos testes e2e.
- Não faça `cd` para a raiz do projeto; você já está nela.
- Não use redirecionamento de entrada (`<`).
- Para comparar arquivos ignorando CRLF, use `diff --strip-trailing-cr arquivo1 arquivo2`.
- Use caminhos literais, sem variáveis como `$U` ou `$f`.
