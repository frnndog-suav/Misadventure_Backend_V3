# 301 — T-254 — FEAT-52 — Reforço de ataque

2026-12-28 · concluída no backend · SPEC-BACKEND v1.141 · CONTRATO v1.174 · ROADMAP v1.144 · Horas a preencher

## Objetivo e decisões

Implementar README 19.3 e B.34 (AH1 e AH5), conforme o acordo v1.173. REQ-317 a REQ-319 e D-239. A prévia calcula sobre uma cópia do jogador após o descarte. No ataque o mesmo cálculo alimenta apenas o golpe atual. A atribuição das sinérgicas compara as alternativas mantendo contagens por atributo até cinco e o total de principais. O save antigo recebe os padrões pelo grupo numérico de combate, sem migração.

## Arquivos

- Domínio de campanha em src/domain/campaign/enterprise, módulos combat (boost.ts, boost.test.ts, index.ts e payment.ts), effect-payment/hand-payment.ts, effective-modifiers, entities/party e party-action. Aplicação em take-party-action.
- Configuração em src/domain/lab/enterprise/value-objects/game-config/defaults.ts. Em src/infra/http, presenter party-presenter, controller e E2E de combate em take-party-action, contract-version.ts e E2E de health.
- client.http, docs/SPEC-BACKEND.md, docs/CONTRATO.md, docs/ROADMAP.md (preservada a v1.143 recebida), docs/devlog/README.md e esta entrada.

## Verificação

Com PostgreSQL disponível, o runner sobe o Nest em processo e usa schema isolado. Na raiz em Git Bash, executar:

```bash
cd /d/Github/Misadventure_Backend_V3
npm test
npm run test:e2e -- index.combat.controller.e2e-spec.ts get-lab-config reset-lab-config update-lab-config health/index.controller.e2e-spec.ts
npm run typecheck
```

O SWC exigiu acesso fora do sandbox. Após ajustar a coleção temporária para quatro especializações, os cinco testes iniciais falharam como esperado (campo ausente, 404 na prévia, 400 no ataque). Resultado final de 3.220 unitários aprovados, um ignorado, 49 E2E aprovados em nove arquivos, TypeScript e ESLint dos arquivos alterados sem erros.

1. Guerreiro ativo com Força, Força, Resistência, Sabedoria e Sorte retorna três principais e uma secundária na ordem.
2. Uma, duas, três, cinco e dez Força dão 20, 60, 110, 195 e 245%. Dupla mista dá 60%. A prévia preserva a linha inteira, inclusive RNG.
3. Cinco Força e cinco Resistência dão 320% brutos e 300% com teto.
4. Ataque 6,6 e Sabedoria dão 6 e 7.
5. Duas Força dão 60%, dano 10 contra defesa zero, evento antes do dano, descarte no erro e no acerto, sem reposição ao terminar.
6. Sorte e cópia ausente dão 409. Duplicata dá 400 em boostCopyIds.1. Sem mutação nas duas rotas.
7. Trava não cumprida retorna lista vazia.
8. Campo omitido e lista vazia dão dano 6 sem evento de Reforço.

Bordas adicionais cobrem sinérgica escolhida como secundária, principais primeiro, limites de configuração e teto zero.

## Ponte e retomada

Levar CONTRATO e ROADMAP inteiros ao frontend. Os IDs dos testes são temporários. Para integração usar os IDs do combate real como no fim de client.http. Aguardar os oito resultados contra a API real antes de fechar a FEAT-52. FEAT-51 segue pendente e requer autorização própria.

Commit sugerido `feat/add attack boosts (feat-52 t-254)`.
