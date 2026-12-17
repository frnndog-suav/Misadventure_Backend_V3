# 208 — AB3 — Defesas elementais passivas do jogador

2026-12-17 · concluída · Spec 1.82 · Contrato 1.100 · Horas ___

## Objetivo e decisões

Fechar a lacuna do devlog 207 conforme o complemento aprovado de REQ-120 (README §§16.1 e 19.2). Reutilizar as fontes vigentes de combate, inclusive montaria conforme REQ-157. Combinar resistência, imunidade e vulnerabilidade por presença, sem duplicar multiplicadores nem gravar passivas nos status. Preservar os status considerados no início do golpe. Reavaliar as passivas no dano de efeito após quebra de equipamento.

## Arquivos

- `docs/SPEC-BACKEND.md`, este registro e `docs/devlog/README.md`.
- `src/domain/campaign/enterprise/entities/party/index.ts` seleciona as fontes.
- `src/domain/campaign/enterprise/combat/index.ts` calcula a defesa por elemento sem novas dependências, sorteios ou acesso ao relógio.
- `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts` cobre o turno inimigo.

## Verificação

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts -t AB3
npm test -- src/domain
npm run typecheck
./node_modules/.bin/eslint src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts src/domain/campaign/enterprise/combat/index.ts src/domain/campaign/enterprise/entities/party/index.ts
npm test
```

Antes da correção, 10 falhas e 9 controles aprovados. Após a primeira correção, um novo teste reproduziu a imunidade indevida após quebra no mesmo golpe. Resultado final no domínio com 1.875 testes aprovados, incluindo os 20 de AB3. Tipos, ESLint dos arquivos alterados e git diff --check passaram.

Com 8 de dano de Fogo e defesa zero, verificar 4 com resistência, 0 com imunidade e 10 com vulnerabilidade. Se o ataque quebrar a fonte de imunidade e depois causar 4 de dano de efeito, uma resistência ativa remanescente reduz esse dano para 2.

## Pendências e ponte

Suíte completa com 2.544 aprovados e 6 falhas em assets-root, file-content-store e load-content. Os testes pressupõem uma coleção única ou criam assets, mas HEAD já inclui 123teste, xxx-123 e assets em test/fixtures/content. Tratar separadamente. Sem mudança de contrato ou dependência de frontend. Mantida a pausa do ROADMAP §3.

Commit sugerido `fix/apply passive elemental defenses to incoming damage (ab3 req-120)`
