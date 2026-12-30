# 330 — FEAT-60 — Planejamento dos efeitos das especializações

2026-12-30 · SPEC-BACKEND 1.159 · CONTRATO 1.194 · ROADMAP 1.166 · README B.39 · Horas `null` · só documentação

## Objetivo

Fazer as especializações funcionarem. Das 48, só o Ferreiro Arcano tinha efeito, como regra própria no código do ferreiro.

## Levantamento

- A partida lê efeitos de dimensão, zona, inventário, equipamento e montaria, nunca de especialização.
- Das outras 47: 5 cabem no motor atual, 4 usam gatilho ou condição do catálogo que não é executado e 38 pedem regra nova.
- Hoje o ferreiro não considera a raridade. Na `123-123-123`, 15 de 105 equipamentos passariam do teto com os slots de efeito cheios, e 5 já passam só com o que vem impresso.

## Decisões do autor

- Lotes 0 a 9, com um commit por tarefa e os testes uma vez no fim do lote. Exceção só desta demanda (D-249).
- Números na especialização, com força notável para começar (D-250).
- Variantes dos efeitos no lote em que a regra nasce, quando fizer sentido.
- Aliados: o efeito vale também para o próprio jogador, e efeitos iguais não se somam.
- Ajudantes de IA: efeitos automáticos e regras simples nas escolhas.
- Teto de efeitos e habilidades pelo nível da raridade, sem contar o elemento.
- Lote 9: revisar a coleção sem criar cartas, com tabela de antes, depois e motivo aprovada antes de editar.
- Efeitos próprios das 12 classes ficam para depois.
- O lote 7 leva ao frontend referências de tela: uma janela única de escolha, com origem e usos visíveis, sem voltar atrás depois da revelação.

## Arquivos

`docs/README.md`, `docs/SPEC-BACKEND.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/devlog/README.md` e esta entrada.

## Verificação

Conferência documental. Nenhum código, conteúdo ou teste mudou.

## Ponte com o frontend

Falta o frontend confirmar a FEAT-60 do contrato 1.194. Depois do acordo e da autorização do autor, começa a T-271.
