# T-232 — Fases por vida, ataque anunciado e proposta da FEAT-47

2026-12-23 · Concluída · SPEC-BACKEND v1.116 · CONTRATO v1.146 · Horas 0.25 (auto, 12:15–12:23)

## Objetivo e decisões

O autor aprovou o texto de README B.30 (c). As decisões dele, com os contras, estão em D-227 (a) a (e). O contrato da FEAT-47 foi proposto a partir de REQ-290 a REQ-292.

Três restrições nasceram no contrato e não estão no README. Precisam de confirmação no acordo, D-227 (f) a (h):

- `telegraphed` só com `holder: enemy`.
- Canalizada não pode ser anunciada.
- As listas de critérios da fase recusam vazio e repetição.

## Arquivos

docs/README.md (revisão, 18.1, 19.6 e B.30 c), docs/CONTRATO.md (§2, §3 e §5), docs/SPEC-BACKEND.md (FEAT-47, D-227, histórico), índice do devlog e tempo.html. Sem código. `CONTRACT_VERSION` continua 1.143, a versão implementada.

## Verificação

```bash
cd /d/Github/Misadventure_Backend_V3
git diff --check
```

Sem erros de espaços. As mensagens de recusa já existentes foram conferidas em `content-messages.ts` e `card-schemas.ts`. Duas são novas: ordem dos limites e `telegraphed`. Nenhum teste rodou, porque não há código.

## Ponte e retomada

Levar README (B.30 c) e CONTRATO v1.145 ao frontend. T-232 fica `[ ]` até a seção voltar `acordado`; o ROADMAP muda no acordo, como na T-228. Depois, T-233 com autorização.

Commit sugerido `docs/propose feat-47 boss phases and announced attacks (t-232)`

## Revisão 2026-12-23

O frontend devolveu a FEAT-47 `acordado` (CONTRATO v1.146, ROADMAP v1.111), sem mudança de formato nem de cenários. Confirmou D-227 (f) a (h) e corrigiu a referência de `domainEvents` para a FEAT-21. Os dois arquivos foram copiados inteiros. T-232 concluída.

Restrição até o alinhamento do frontend: não gravar `phases` nem `telegraphed: true` em conteúdo real. O cliente atual recusa a resposta com um `CombatUpdate` novo, e o Editor de lá apaga os dois campos.
