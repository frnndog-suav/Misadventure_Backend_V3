# 331 — FEAT-60 — Efeitos das especializações: base e Guerreiro

2026-12-30 · SPEC-BACKEND 1.161 (T-271 a T-278) · CONTRATO 1.197 · ROADMAP 1.169 · Horas `null`

## Objetivo

Fazer a especialização valer na partida: a base que lê os efeitos (lote 0) e as quatro do Guerreiro (lote 1). O frontend avisou que aceita os formatos novos, o que liberou a gravação no conteúdo.

## O que foi feito

| Tarefa | Resultado | Commit |
|---|---|---|
| T-271 | Especialização ativa como fonte de passivos e gatilhos | `f6d442b` |
| T-272 | Ferreiro Arcano pelo efeito `extraEnchantment`; o id fixo saiu do código | `2378af9` |
| T-273 | Coluna "Executa" do catálogo de efeitos conferida no código | `2cc5db8` |
| T-274 | Condições de vida em % e de equipamento em uso | `eedb404` |
| T-275 | Aura de combate para o dono e os aliados | `57f67fc` |
| T-276 | Limite de uso, ataque básico, fim de ciclo e status que cresce | `e0b58d4` |
| T-277 | Regras por fonte no Editor e efeitos do Guerreiro no conteúdo | `fd8e1b3` |
| T-278 | Testes do lote, e2e dos cenários, campanhas e entrega | `7e6771c`, `b53a878` e o desta entrada |

## Decisões

- **Nome e efeitos vêm do catálogo a cada uso.** O save guarda só a classe, a especialização e a trava. Pró: sem migração, e corrigir o conteúdo vale para saves antigos. Contra: quem lê o save direto precisa carregar o catálogo antes.
- **Fim de ciclo em grupo.** O ciclo espera as reações de cada jogador antes de virar, na fila que as reações de área já usavam.
- **`whileAttributeInHand` em montaria** segue sem execução, como antes.

## Problemas

- O repositório em memória dos testes guardava os efeitos, o que o banco não faz. Agora descarta, como o banco.
- O commit `7e6771c` levou um erro de tipo em um teste, corrigido em `b53a878`.
- Os e2e precisam de `CONTENT_DIR=test/fixtures/content`. Sem ele, o conteúdo real entra e os cenários da fixture falham.
- A revisão achou um travamento no combate em grupo: com dois efeitos juntos em quem não era o dono da vez de campanha, a escolha saía no nome errado e ninguém conseguia resolver. A falha já existia para equipamentos. Agora a escolha é de quem reagiu, com testes para o ajudante e para o jogador.
- O nocaute retomado de um save antigo não lia os efeitos da especialização. Agora lê.
- Fica registrado, sem mudança: um custo igual ao maior ou menor modificador não conta a aura recebida em combate. Nenhuma carta usa esse custo hoje.
- O ferreiro só oferece o extra na lista quando nenhum slot do tipo serve, nem depois de refinar. É a regra da FEAT-17 e não mudou. Na Espada Longa do Escudeiro, o extra aparece para encantamentos de efeito; para os de elemento, a lista mostra o caminho pelo refino.

## Como verificar

`node test/prepare-feat-60.cjs`, com a API no ar, cria uma campanha por situação e confere os modificadores. `FEAT60_API_URL` muda o endereço. As requisições estão em `client.http`.

## Verificação

- Unitários do lote: 3171 passaram e 3 falharam por ajustes nos próprios testes; depois das correções, campanha, banco e HTTP rodaram de novo, verdes.
- E2e afetados: verdes, com um teste por cenário do contrato em `take-party-action/feat-60.e2e-spec.ts`.
- Tipos, guarda do domínio e lint de `src`: verdes.
- Fora do escopo, sem mudança: erros antigos de lint em `test/prepare-feat-14.cjs` e `test/prepare-feat-33.cjs`; formatação em `content/123-123-123/equipment.json`, `content/abilities.json` e `take-party-action/index.deck.controller.e2e-spec.ts`.

## Ponte com o frontend

Lotes 0 e 1 `implementado (BE)`. Falta a validação na API real (T-436 do frontend). Os lotes 2 a 9 só começam depois de detalhados e aprovados pelo autor.
