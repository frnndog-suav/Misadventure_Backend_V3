# 315 — INSTRUCOES — Auditoria das instruções de trabalho

2026-12-29 · aguardando revisão · SPEC-BACKEND v1.147 (sem mudança) · CONTRATO v1.182 (sem mudança) · Horas 0,5 (auto, 17:51–18:20)

## Objetivo

Comparar as instruções de trabalho daqui com as do frontend, o projeto mais atualizado, e adaptar o que faltava. O autor aprovou todas as mudanças propostas. Nenhum código de produção, teste do produto, regra do jogo ou contrato mudou.

## Decisões do autor

- **Commits:** o commit local passa a ser feito ao fim da etapa por quem a executou, com os checks verdes e só os arquivos dela. Push só com aprovação. Esse commit não conta como revisão: a entrada do devlog só vira `concluída` com o aval do autor.
- **Aviso ao frontend:** quando existe, é o único pedido da resposta.
- **Permissões:** o que as regras já proibiam (subir ou parar containers e o servidor) agora também é negado pela configuração. Só as ferramentas usadas no projeto rodam por `npx` sem aprovação.

## O que mudou

- **Integridade e desempenho:** regras novas para a infra (trava do save, recibos, `revision`, versão do save, migrações, validação na entrada, consultas em laço, índices, cache só medido). A revisão confere os dois temas.
- **Onde procurar antes de criar:** tabela curta por tipo de necessidade. Regra nova do jogo nasce como função pura no tema, e o agregado `Party` só orquestra.
- **Testes:** três situações novas no mapa do que rodar (avanço das vezes, fila de escrita do editor, `nginx/`) e quando usar unitário, e2e de repositório ou e2e de controller.
- **Referências corrigidas:** as instruções citavam `fixedRng`, a porta `Rng`, pipes e factories com banco, que não existem. O correto é `fixedSeed`, `SeededRng` e `SeedGenerator`.
- **Docker:** o comando é `docker compose up -d postgres assets`. Sem os nomes, o container `backend` ocupa a porta 3333, a mesma do servidor de desenvolvimento.
- **Repetições:** regras copiadas em vários arquivos viraram referência a um só.
- **Guarda de escopo:** ganhou testes próprios, sem biblioteca nova.
- **Temporários:** ficam em `.tmp/`, ignorada pelo Git.

## Encontrado e não alterado

- `docs/SPEC-BACKEND.md` §3.1 e §3.2 e a mensagem de `eslint.config.mjs` ainda citam `Rng` como porta. A §3.2 também cita `fixedRng` e a pasta `pipes/`.
- `src/domain/campaign/enterprise/entities/party/index.ts` tem 10.342 linhas.
- A lista de saves lê todos os saves e pagina em memória. Não foi medida.

## Arquivos

- Criados: esta entrada e os testes da guarda de escopo.
- Alterados: instruções de trabalho, permissões, mensagem da guarda do domínio, `.gitignore`, `docs/devlog/README.md`, `docs/devlog/tempo.html`.

## Como verificar

`node --test .claude/hooks/scope-guard.test.mjs` → 27 testes passando.

## Checks

- Testes da guarda de escopo: 27 passando. Guarda do domínio: OK.
- Testes do produto, tipos e build não foram executados: nada que eles cobrem mudou.

## Ponte com o frontend

Nada a levar.

## Commit

`chore/align working instructions with frontend`
