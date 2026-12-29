# 300 — FEAT-51 a FEAT-54 — Acordo do contrato

2026-12-28 · concluída · SPEC-BACKEND v1.140 · CONTRATO v1.173 · ROADMAP v1.141 · Horas a preencher

## Revisão e ponte

Recebidos docs/README.md B.34 e docs/ROADMAP.md v1.141. Em docs/CONTRATO.md, aceitas as quatro propostas da v1.172 sem mudar os tipos ou cenários. Devolver o contrato inteiro v1.173 ao frontend. Atualizados este registro e docs/devlog/README.md.

## Verificação

Na raiz, `rg '^### FEAT-5[1-4] ' docs/CONTRATO.md` mostra quatro seções acordadas. `git diff --check -- docs` sem erros. Na FEAT-52, cinco Força e cinco Resistência somam 150 + 20 + 150 = 320%, limitado a 300%. Sem testes executáveis ou acesso ao banco nesta revisão documental.

## Retomada

Obter autorização para atualizar a spec, começando pela FEAT-51 (REQ-63 e REQ-64, dicas de conclusão). Verificar que none preserva a ordem e o RNG mesmo com vida e Vigor cheios. Pendentes implementação, testes e gravação das três dicas. Para FEAT-54, simular elites e chefes antes de gravar, copiar o conteúdo, registrar a aplicação única e preservar combates em andamento.
