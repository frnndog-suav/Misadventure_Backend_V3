# 273 — docs — Spec, roadmap e índice alinhados ao que já foi entregue

2026-12-23 · aguardando revisão · SPEC-BACKEND v1.111 · CONTRATO v1.140 (sem mudança) · ROADMAP v1.106

## Objetivo

Corrigir situações desatualizadas. Só documentos: nenhum código, regra ou contrato mudou.

## Correções e evidências

| Documento | Correção | Evidência |
|---|---|---|
| SPEC-BACKEND | T-214 e T-215 `[x]`; saiu o "Bloqueada" da T-215 | devlogs 253 e 254 |
| SPEC-BACKEND | T-218 a T-224 `[x]` | devlogs 261 a 264 e 266 a 268 |
| SPEC-BACKEND | T-226 `[x]` | devlog 270 |
| ROADMAP | FEAT-44, BE: `a fazer` → `pronto` | aceite no devlog 268 |
| ROADMAP | FEAT-11: aditivo da mão `validado` nos dois lados | CONTRATO v1.132 e ROADMAP v1.95 (devlog 257) |
| Índice do devlog | Entradas `aguardando revisão` já em commit → `concluída` | `git ls-files docs/devlog` (regra da `/registrar-etapa`) |

## Decisão

A FEAT-44 fica `pronto`, não `validado`: a T-224 prevê que o autor confira jogando, e não há registro dessa conferência.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
grep -n '^- \[ \]' docs/SPEC-BACKEND.md | cut -c1-80
grep -nE '^\| FEAT-(11|44) ' docs/ROADMAP.md
```

A primeira lista deve ter só T-228 a T-236.

## Ponte com o frontend

Levar `docs/ROADMAP.md` v1.106. Não há nada para implementar ou validar lá.

## Commit sugerido

`docs/align spec, roadmap and devlog status`
