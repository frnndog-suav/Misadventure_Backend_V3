# 340 — AMBIENTE-TESTE — Ambiente de teste compartilhado

2026-12-30 · concluída por aceite do autor · SPEC-BACKEND 1.172 (D-260) · CONTRATO 1.206 · Decisão D-211 e tarefa T-441 na spec do frontend

## Objetivo

Registrar o ambiente de teste descartável criado no repositório do frontend e preparar o uso dele a partir daqui. Um ambiente só, um script só.

## Decisões

- Regras do autor e lista do que o ambiente espera deste repositório: **D-260**.
- O script não é copiado nem alterado aqui. Daqui só se executam os três comandos dele.
- O script fica fora desta pasta, e a guarda de escopo bloqueava a execução. O autor autorizou em 2026-12-30: os três comandos, com o texto exato, e a leitura do repositório do frontend quando for necessária. Escrever lá continua proibido e bloqueado.
- O `sweep` roda sozinho, em segundo plano, ao abrir ou retomar uma sessão de trabalho aqui (autorizado pelo autor em 2026-12-30).
- Pela leitura do script, o `sweep` não apaga uma build em andamento: ele para se houver um contêiner ligado com o nome do ambiente, e o que gera as builds tem esse nome. Resta uma janela curta no começo do `on`, antes de esse contêiner subir.

## Conferência da lista com o commit `a9d7da0`

| Item | Resultado |
|---|---|
| `Dockerfile` | Confere: `WORKDIR /app`, `content` copiado para `/app/content`, sem migração na subida |
| Imagens | Confere: 703 arquivos commitados em `content/assets`; as 351 imagens de `assets.json` têm arquivo |
| Migrações | Confere: `0000` a `0006`, na ordem do `_journal.json`. A `0002` apaga os saves existentes, sem efeito num banco vazio |
| Postgres | Confere: `postgres:17-alpine` no `docker-compose.yml` |
| Variáveis | Confere. Só `DATABASE_URL` é obrigatória. Existe também `CONTENT_DIR`, opcional, com o padrão `content` |
| Rotas | Confere: as quatro existem. `/health` responde `contractVersion` 1.206, igual ao contrato. `/lab/config` exige `LAB_ENABLED=true` |

O conteúdo dos efeitos do lote 3 da FEAT-60 ainda não está em `content/` (D-259), então não aparece no ambiente.

## Arquivos

- Alterados: `docs/SPEC-BACKEND.md`, `docs/devlog/README.md`, `docs/devlog/tempo.html` e as instruções de trabalho locais.
- Criado: esta entrada.

## Como verificar

Só a pedido do autor:

```
node D:/Github/Misadventure_Frontend_V3/scripts/test-env.mjs on
node D:/Github/Misadventure_Frontend_V3/scripts/test-env.mjs off
```

O `on` mostra a URL (http://localhost:8090), os commits e os avisos. O `off` confere que nada sobrou.

## Checks

- Testes da guarda de escopo: 43 verdes, sem executar o script. Cobrem os três comandos liberados, a leitura do frontend e o bloqueio de variações do comando, escrita, cópia, exclusão, git e segredos lá.
- Nenhum teste do produto: o código do backend não mudou.
- O ambiente não foi ligado, atualizado nem desligado.

## Validação por aceite do autor

Em 2026-12-30, o autor aceitou a limpeza automática e encerrou a pendência. A configuração do `sweep` foi conferida apenas na forma. O disparo automático não foi verificado em execução. O aceite também encerrou a T-441 no frontend (devlog 609), sem executar o ciclo real de ligar, desligar e reiniciar o PC.

Commit sugerido: `chore/register shared test environment`
