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

O frontend aceitou os lotes 0 e 1 no contrato 1.195, sem mudar formato nem cenários (ROADMAP 1.167). Com a escolha delegada pelo autor, o contrato 1.196 responde às quatro perguntas:

1. Gladiador: um status só, que cresce até +4 (antes, um por ciclo). O valor final é o mesmo.
2. Espadachim e Gladiador geram `combatEffectActivated` com `cardId: null`. O motor já emite esse aviso em todo efeito disparado em combate.
3. Cavaleiro, Bárbaro e a Precisão do Espadachim aparecem só na composição dos modificadores.
4. CONTEUDO-CLASSES 1.3 com os textos aprovados do Guerreiro.

**Trava:** o cliente atual recusa a resposta inteira se vier um formato novo, inclusive em `GET /catalog/classes`. O código pode ser feito, mas `content/base/class.json` só recebe os efeitos (T-272 e T-277) depois do aviso do frontend.

No frontend, falta mostrar a `description` na escolha da provação, no resumo e na ficha do host e na ficha do ajudante. A arena do combate não lista status.

Falta a autorização do autor para a T-271.
