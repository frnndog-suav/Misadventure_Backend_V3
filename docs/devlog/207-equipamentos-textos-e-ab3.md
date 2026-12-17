# 207 — Textos de habilidades e efeitos de equipamento e conferência da AB3

2026-12-17 · Spec 1.81 · Contrato 1.100

## Objetivo
Correção de conteúdo, sem FEAT, a pedido do frontend (AVISO DE BACKEND de 2026-12-17). Reescrever os `text` de habilidades e efeitos de equipamento de todas as coleções conforme o `PROMPT-GERACAO-DE-CARTAS.md` §5.2 (versão de 2026-12-17) e conferir no motor a README B.27 AB3 (jogador vulnerável a elemento).

## Decisões
- **Só o `text` muda.** Ativações, durações, `mark`, custos e IDs ficam iguais. Substituição direta no JSON, sem regravar o arquivo, para preservar a formatação e os `artAssetId` ainda fora do commit.
- **Sujeito pelo `target`:** `self` → "Você…"; `opponent` → "O alvo…"; `allOpponents` → "Cada oponente…". Nenhuma habilidade usa `ally`.
- **Ataques:** "O alvo recebe um ataque (Ataque + Poder N)"; projétil: "um disparo"; Área: "Atinge todos os oponentes; cada um recebe metade do dano do ataque (Ataque + Poder N)."
- **Passivos da carta e passivas:** "Enquanto equipado…". Efeitos de zona (`onEnterZoneFilter` + `whileInThisZone`): "Enquanto equipado, numa zona X: +N de Y."
- **Tempo em combate:** "ciclo(s)" e "turnos seus" (`forOwnCombatTurns`).
- **`mark`:** todos os efeitos com duração já tinham `buff`/`debuff` (incluindo a redução de custo como `buff`). Os efeitos `immediate` ficam com `mark: null`: o contrato (FEAT-11) recusa `mark` nessa duração.
- **Estouro Terapêutico:** o pedido sugeria "remove 1 debuff", mas a ativação é `removeDebuffs` (remove todos). O texto segue a ativação: "Você recupera 8 de vida e remove todos os seus debuffs."
- **Coleções de teste** (`t192-*`, `teste123`, `base`) também foram reescritas. `mesa` não tem efeitos nem habilidades de equipamento.

## AB3 (motor)
- Status ativo com `elementVulnerability` no jogador já conta como vantagem elemental no dano recebido (`elementalDefense` + `resolveCombatDamage`, `target.vulnerable`). Sem mudança.
- **Lacuna encontrada (não corrigida):** o dano no jogador lê resistência, imunidade e vulnerabilidade só de `player.statuses`. Efeitos passivos da carta em uso (`whileSourceActive`) e habilidades passivas não entram. Afeta a Caixa de Papelão Tática Militar (vulnerabilidade a Fogo) e as resistências passivas (Capa de Pele de Lobo, Cortina de Banheiro do Arquimago, Smoking de Pinguim Aristocrata, Amuleto do Coração Congelado, Couraça de Escamas de Dragão, Sudário de Cinzas Vulcânicas). Exige mudança de comportamento: começa pela spec (`/mudar-spec`), com teste.

## Arquivos
- `content/123-123-123/equipment.json`, `content/base/equipment.json`, `content/t192-defense-mxamiv37/equipment.json`, `content/t192-healing/equipment.json`, `content/teste123/equipment.json`.

## Como verificar
```bash
cd /d/Github/Misadventure_Backend_V3
npm run validate:content -- content/123-123-123/equipment.json
grep -ci "usuário" content/*/equipment.json
```
Saídas esperadas: `Conteúdo válido … 362 carta(s).` e `0` em cada arquivo.

## Checks (2026-12-17)
| Check | Resultado |
|---|---|
| `validate:content` nos 5 arquivos | válidos |
| "usuário" nos textos | 0 |
| Trocas de texto | 167 (mais 4 ajustes de passivos da carta) |
| Testes | não rodados: nenhum código mudou |

## Ponte com o frontend
Sem mudança de contrato. O catálogo lê `CONTENT_DIR` no boot: reiniciar o backend para ver os textos novos.

## Commit sugerido
`content/rewrite equipment ability and effect texts`
