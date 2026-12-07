# 185 — `whileSourceActive` fora das habilidades

- **Data** 2026-12-07 · **T-162** · **REQ-226**, **D-182** · README §13, §13.4 · CONTRATO v1.70 (`implementado (BE)`) → v1.71 (`validado`)

## Objetivo
Recusar `whileSourceActive` na duração dos efeitos de habilidade e na duração da habilidade Contínua (jogador e inimigo). O passivo da carta segue aceito.

## Decisões
- A recusa fica em `checkAbilityDurations` (`effect-rules`), chamada por `checkAbilities` (`catalog-integrity`). Esse único ponto cobre equipamento, encantamento, montaria e inimigo. `combatExecutionFields` reaproveita a recusa pelo `checkCombatEvent`, com os caminhos `enemies.N…`.
- O motivo é `unknownEffectKind` («Variação de efeito desconhecida.»); nenhum código novo (D-182 a). `COMBAT_DURATIONS` não muda (D-182 b).

## Arquivos
- `src/domain/catalog/enterprise/effect-rules/index.ts`: `checkAbilityDurations`.
- `src/domain/catalog/enterprise/catalog-integrity/index.ts`: a chamada.
- `src/domain/catalog/enterprise/effect-rules/while-source-active.test.ts`: 8 testes de domínio.
- `src/infra/http/controllers/import-collection/batch.e2e-spec.ts`: e2e cobrindo criar, Contínua, inimigo, editar e publicar rascunho antigo, importar, passivo aceito, lote (prévia e gravação).

## Inventário (D-182 c)
Varredura recursiva de `content/` (inclui os rascunhos do editor, que ficam nos JSON com `status: 'draft'`) e de `test/fixtures/content/`: 0 habilidades com `whileSourceActive`. Nenhum dado alterado.

## Checks
Guarda, tipos, formatação e build OK. Os 517 testes do domínio do catálogo e os 11 e2e de lote passam. Prova de red: sem a chamada, o e2e falha. Pendências anteriores fora do diff: há 119 erros de lint em outros arquivos, e as pastas `test/fixtures/content/123teste` e `xxx-123` (de 2026-12-01) quebram 5 testes de `file-content-store` e `load-content`.

## Ponte com o frontend
CONTRATO v1.70: a seção passa a `implementado (BE)`, com o formato dos caminhos.

## Commit sugerido
`feat/reject whileSourceActive in abilities (t-162)`

## Fechamento (2026-12-07)
O frontend validou o aditivo contra a API real (devlog FE 273): 14 conferências HTTP, com caminhos e mensagem exatos. O CONTRATO v1.71 foi copiado do frontend, com a seção marcada `validado`. `CONTRACT_VERSION` do `/health` passou de 1.66 para 1.71, com o e2e de health ajustado e verde.
