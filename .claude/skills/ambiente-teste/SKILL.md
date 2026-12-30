---
name: ambiente-teste
description: Liga, atualiza ou desliga o ambiente de teste descartável do jogo (Docker, porta 8090), compartilhado com o frontend. Use SOMENTE quando o autor pedir, por texto ou voz - "liga o ambiente de teste", "atualiza o ambiente de teste", "desliga o ambiente de teste" ou variação clara disso. Nunca por conta própria, nem para validar uma tarefa.
argument-hint: on | off
---

# /ambiente-teste

Pedido: **$ARGUMENTS**

O ambiente é um só, e o script dele vive no repositório do frontend. Não copie nem altere o script (ler pode, se precisar) e não crie outro ambiente. Regras: `CLAUDE.md`, "Ambiente de teste".

## Comandos

Um por chamada, no Bash, **exatamente** assim (sem `cd`, redirecionamento, encadeamento ou variável):

| Pedido do autor | Comando |
|---|---|
| "liga", "sobe", "atualiza" | `node D:/Github/Misadventure_Frontend_V3/scripts/test-env.mjs on` |
| "desliga", "derruba", "apaga" | `node D:/Github/Misadventure_Frontend_V3/scripts/test-env.mjs off` |

O `sweep` apaga a sobra de um ambiente que já parou. Ele já roda sozinho ao abrir a sessão; fora disso, só se o autor pedir.

O pedido já é a autorização: não peça confirmação, nem para desligar. Se não der para saber se é ligar ou desligar, pergunte. "Liga o backend" ou "sobe o banco" não é este ambiente.

## Ligar ou atualizar
1. Rode `git status --short`. O que não está commitado aqui não entra: anote para avisar, mas não commite por isso.
2. Rode o `on` em segundo plano, porque as builds demoram. Nunca dois ao mesmo tempo: se houver um `on` em andamento nesta sessão, espere. O script não tem trava, e daqui não dá para ver um `on` do frontend; se o autor disser que há um lá, não rode.
3. Quando terminar, responda em linguagem simples, só com o que a saída mostrou:
   - a URL do jogo (http://localhost:8090);
   - os commits no ar, do frontend e do backend;
   - os avisos, incluindo o que ficou de fora por não estar commitado.

## Desligar
Rode o `off` e diga se a saída confirmou que nada sobrou. Isso apaga também saves e cartas editadas no ambiente.

## Se falhar
- Diga o motivo em linguagem simples e **pare**. Não tente de novo, não corrija código, não commite e não rode Docker por fora.
- Porta 8090 ocupada: diga quem usa. Não encerre o programa nem troque a porta.
- Docker fechado: peça ao autor para abrir o Docker Desktop.
- Problema no script: o ajuste é feito no frontend. Entregue o AVISO DE FRONTEND com o erro real.
- Comando bloqueado pela guarda ou pela permissão: não contorne. Entregue ao autor o comando pronto para colar no Git Bash.
