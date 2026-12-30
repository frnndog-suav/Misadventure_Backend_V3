# 329 — FEAT-57 validada e preparo do cenário 5 da FEAT-59

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.158 · CONTRATO 1.192 · ROADMAP 1.164 · Horas 0,25

O frontend validou o cenário 4 da FEAT-57 e a recusa `attributeNotInDiscard` na API real (health 1.191), sem MSW. A FEAT-57 e o aditivo da busca estão `validado` nos dois lados. O caso de mão com limite ativo continua coberto só pelos testes do backend. O registro do frontend é o devlog 593 de lá.

**Arquivos:** `docs/CONTRATO.md` e `docs/ROADMAP.md` ficaram iguais às cópias recebidas. O formato não mudou, então `GET /health` continua anunciando 1.191.

**FEAT-59, cenário 5 (pendente):** falta revelar as habilidades de um inimigo em jogo. Laudo em Branco, Luva do Inspetor e Golpe de Sondagem são rascunhos, e publicar depende do autor. `test/prepare-feat-59.cjs` ganhou `--reveal`, que cria um combate contra o Rei das Catacumbas com dois Laudos em Branco no inventário. A opção para com erro se a carta não estiver publicada. Só a sintaxe foi conferida; a campanha ainda não foi criada.

**Como verificar, depois da publicação e com a API no ar:**

```bash
cd /d/Github/Misadventure_Backend_V3
node test/prepare-feat-59.cjs --reveal
```

A saída traz o id da campanha, `revealedInfo: []`, `boostTargetIds: []` e o efeito do Laudo com o inimigo em `targetIds`.

**Commit:** `docs/record discard validation and prepare reveal campaign (feat-57 feat-59)`

## Revisão 2026-12-30 — Laudo em Branco publicado

O autor aprovou a publicação de Laudo em Branco. Ela foi feita por `POST /lab/content/cards/123-123-123.laudo-em-branco/publish`. Em `content/123-123-123/item.json`, só essa carta mudou de situação. Giz de Vistoria e Ampulheta de Turno continuam rascunhos; a regravação apenas os reordenou e preencheu os campos padrão. O arquivo passou em `validate:content`.

**Conferido na API real (health 1.191), contra o Rei das Catacumbas:**

| Passo | Resultado |
|---|---|
| Atacar com Reforço antes de revelar | 409 `boostForbidden` |
| Usar o Laudo | 200, `revealedInfo: ["modifiers", "abilities"]`, uma cópia gasta, mesmo turno, `combatEffectActivated` e depois `combatEnemyInfoRevealed` |
| GET seguinte | Mesmo estado |
| Atacar com Reforço depois | 409 `boostForbidden`, com mão, ataque e vida do inimigo iguais |

A campanha desse teste foi apagada. A do frontend é `c03dc71d-1c71-48d3-9d18-5326ae66b1c5`, sem nenhuma ação feita. Falta a validação na tela.

**Atenção:** `validate:content` recompila `dist`, usado pelo servidor. A API continuou respondendo depois disso.

**Commit:** `content/publish blank report for ability reveal (feat-59)`
