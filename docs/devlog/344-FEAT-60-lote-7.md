# 344 — FEAT-60 — Lote 7

2026-12-30 · FEAT-60, lote 7 planejado (T-307 a T-313), sem validação do frontend.

T-307 a T-313 entregues, sem validação do frontend. Contrato 1.214. Campanhas de lote-7 em pares com e sem trava. Sanidade em custos e desconto Cósmico, prévia na antecipação, ordem de três cópias, reserva de D20 até o fim da vez, bloqueio por um ciclo e veneno renovável. A escolha do Oráculo exige três cartas e ocorre fora de combate. O evento usa D20 na fuga. A IA ignora consultas, usa o maior dado e silencia o primeiro inimigo com bônus.

A validação recusou nullifyAbilities sem filtro. Criado silenceEnemy. Dos 901 unitários, 900 passaram de início e a falha passou na repetição dos 406 afetados. Health e 57 e2e da FEAT-60 verdes. Tipos e build sem erros. ESLint sem erros nos arquivos alterados, JSON ignorado e validado pelo carregador. Sem revisão independente.

Roteiro: em oracle, reordene três cartas e verifique que a ação desaparece. Em spy, inicie evento e escolha o fundo. Em trickster, escolha um dado. Reutilizar a escolha resolvida com nova chave deve recusar staleEffectChoice.
