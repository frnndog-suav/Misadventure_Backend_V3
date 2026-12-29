---
name: checar
description: Roda a definição de pronto do backend - guarda do domínio, tipos, lint, formatação, testes afetados (/testar) e build - e confere spec, contrato, rastreabilidade e devlog. Use ao final de qualquer tarefa, antes de marcar [x], ou quando o autor perguntar se está tudo verde.
---

# /checar — definição de pronto

Rode os itens 1 a 6 **em paralelo**, cada um na sua chamada e os demorados em segundo plano. O item 7 vem depois que todos terminarem. **Não pare no primeiro erro** (colete tudo).
1. `node .claude/hooks/domain-guard.mjs --all`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run format:check`
5. `npm run build`
6. **/testar**: unitários afetados
7. **/testar**: e2e afetados, sozinhos (com outra carga, falham por tempo)

**Reaproveite:** resultado verde que nenhuma mudança posterior tocou não roda de novo; informe-o como reaproveitado. **Só documentação mudou** (`docs/**`, `*.md`, `.claude/**`): não rode testes nem build, salvo as exceções do mapa da `/testar`. **Só testes mudaram** (`*.test.ts`, `*.e2e-spec.ts`, `test/**`): pule o build, que não os inclui.

Testes em segundo plano ainda rodando → a definição de pronto está **pendente**, não verde.

Confira manualmente:
- **Spec atualizada:** decisões no diff que não estão na spec.
- **Contrato:** todo endpoint, campo, evento e código de erro do diff está em `docs/CONTRATO.md` numa seção `acordado` (ou adiante). Presenter devolve exatamente os nomes do contrato.
- **Rastreabilidade:** cada `REQ-xx` da tarefa aparece em pelo menos um nome de teste (Grep).
- **Camadas:** nada de `src/infra` importado por `src/core`/`src/domain`; nenhum `@Injectable` no domínio.
- **Devlog:** entrada da tarefa existe e está no índice.
- **Segredos:** `git status` não lista `.env`.

## Saída
| Check | Resultado |
|---|---|
| guarda do domínio | ✅ / ❌ (n violações) |
| tipos | … |
| lint | … |
| formatação | … |
| testes unitários (afetados) | x passando, y falhando |
| e2e (controllers afetados) | … / "nenhum afetado" |
| build | … |
| spec atualizada | … |
| contrato | … |
| rastreabilidade | … |
| camadas | … |
| devlog | … |
| segredos fora do Git | … |

Abaixo, a saída de cada falha (arquivo:linha e mensagem). **Não corrija nada automaticamente**; quem chamou decide (exceção: formatação).
