# 285 — T-243 — Entrega da FEAT-48 (modo de jogo e tempo da partida)

2026-12-27 · Concluída · SPEC-BACKEND v1.131 · CONTRATO v1.161 · ROADMAP v1.129 · Horas 0,5 (auto, 21:24–17:32 e 17:38–18:52)

## Objetivo

Dar ao autor e ao frontend um preparador dos doze cenários do contrato, conferi-los no servidor real e marcar a FEAT-48 como `implementado (BE)`.

## Decisões

- O conteúdo dos cenários mora em `test/prepare-feat-48.cjs`, e `test/feat-48-content.ts` só o reexporta. Assim os e2e conferem o mesmo conteúdo que o preparador gera.
- A "Dimensão de Teste" termina com um Fragmento no Porto Cinzento, a zona inicial, e não com três na Mina Velha como na FEAT-19: o grupo conclui sem andar.
- `content rascunho` deixa a `fixture-next` como rascunho, para o fim do cenário 1 e para o cenário 11.
- `CONTRACT_VERSION` foi de 1.156 para 1.160.

## Arquivos

- Criados: `test/prepare-feat-48.cjs` e `test/prepare-feat-48.d.cts`.
- Alterados: `test/feat-48-content.ts`, `src/infra/http/contract-version.ts` e o e2e do `health`.
- Documentos: contrato, roadmap, spec e devlog.

## Como verificar

Terminal 1 (backend):

```bash
cd /d/Github/Misadventure_Backend_V3
docker compose up -d postgres
export CONTENT_DIR="$(node test/prepare-feat-48.cjs content)"
LAB_ENABLED=true npm run start:dev
```

Terminal 2 (campanhas `solo`, `concluir` e `ajudantes`):

```bash
cd /d/Github/Misadventure_Backend_V3
curl -s http://localhost:3333/health; echo
DATABASE_URL=postgresql://docker:docker@localhost:5432/misadventures node test/prepare-feat-48.cjs campaigns
```

Para o cenário 11, pare o backend e repita os dois terminais com `content rascunho`.

## Problemas

- Com os arquivos de e2e em paralelo e o servidor local no ar, um ou dois testes estouram os 5 s, e o teste que falha muda a cada execução. Em sequência (`--no-file-parallelism`), os 24 passaram em 13 s. Causa exata não investigada; nenhum teste foi alterado.
- No Git Bash, o Vitest voltou a falhar com "failed to find the runner" (devlog 284). No PowerShell rodou.

## Checks

- Servidor real, com tempos reais: cenários 1 a 10 e 12 com o resultado do contrato. No 4, a espera foi de 61,5 s, a mesma do 5, e não de 5 min. Nos 8 a 10, o tempo somado foi de 5 s, e não de 40 s.
- Não conferidos no servidor real: o cenário 11 e o fim do cenário 1 (`fixture-next` em rascunho). Os dois dependem de reiniciar o backend com `content rascunho`. O 11 passa no e2e; no 1, o e2e usa outra coleção em rascunho.
- E2E da FEAT-48 e do `health`: 24 passaram, em sequência. Typecheck, domain-guard, ESLint e Prettier dos arquivos da tarefa sem erros. O `npm run build` não foi repetido no fim, para não apagar o `dist` do servidor do autor: o `start:dev` recompilou e respondeu 1.160.
- Só testes, versão e documentos mudaram: diff revisado pelo próprio agente, sem o `spec-reviewer`.

## Ponte com o frontend

Levar CONTRATO v1.160 e ROADMAP v1.127. Falta o frontend validar os doze cenários.

**Retorno parcial (2026-12-27).** O frontend informou que os cenários 1 (duas dimensões publicadas) a 10 e 12 passaram na API real. Faltam o 11 e a parte do 1 com a `fixture-next` em rascunho, que dependem de o autor reiniciar o backend com `content rascunho`, no mesmo banco. O `campaigns` não é repetido: o cenário 11 usa a campanha `28182509-cf50-446b-b3c0-a80841d078d2`, já criada. `docs/ROADMAP.md` v1.128 aplicado (junta as duas v1.127). A FEAT-48 continua `implementado (BE)`.

## Commit sugerido

`feat/deliver feat-48 with scenario preparer (t-243)`

## Revisão 2026-12-27 — validação do frontend

O frontend informou que os doze cenários passaram contra a API real (health 1.160), inclusive o 1 e o 11 com a `fixture-next` em rascunho.

Copiados do frontend `docs/CONTRATO.md` v1.161 e `docs/ROADMAP.md` v1.129 (só situação, versão e histórico). Atualizados `docs/SPEC-BACKEND.md` v1.131, o índice, `tempo.html` e esta entrada. `CONTRACT_VERSION` continua 1.160, a versão implementada, porque formato e código não mudaram. Testes não foram rodados de novo.

O servidor ainda respondia com o conteúdo `rascunho` neste registro. Para voltar a `fixture-next` publicada, o autor reinicia o backend com o comando `content` sem `rascunho` (ver "Como verificar"), no mesmo banco e sem repetir o `campaigns`.

Commit sugerido `docs/close feat-48 after integrated validation (t-243)`
