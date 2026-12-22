# 260 — FEAT-44 a FEAT-47 — Planejamento da melhoria da IA

2026-12-22 · concluída · SPEC-BACKEND v1.106 · ROADMAP v1.98 · horas a preencher

## Objetivo e decisões

O autor pediu uma IA mais inteligente para os ajudantes de IA, para os inimigos e para os chefes. A IA atual é gulosa: escolhe uma ação de cada vez, sem plano entre turnos. Ela ordena as ações pela ordem lexicográfica das prioridades (D-156), e os inimigos seguem a tabela do README 19.6. Ao ler o README, apareceu que o II.7 já define a IA de jogador como onisciente.

Decisões do autor (2026-12-22):
- A IA continua onisciente, sem níveis de informação.
- A ordem de prioridades continua, com uma faixa de tolerância (B.30 a, ainda a aprovar).
- A tabela 19.6 continua como padrão, com critérios extras configuráveis (B.30 b).
- Chefes ganham fases por vida e ataque anunciado (B.30 c).

O planejamento foi dividido em quatro FEATs:
- **FEAT-44:** só backend, sem contrato nem migração.
- **FEAT-45 a 47:** dependem do README e do contrato.

## Arquivos e verificação

- `docs/SPEC-BACKEND.md`: REQ-277 a REQ-292, D-221 a D-227, T-218 a T-236.
- `docs/ROADMAP.md`: linhas das FEAT-44 a FEAT-47 e histórico.
- `docs/devlog/README.md`: índice.

Conferido que nenhum ID novo colide com os existentes. Sem código nem testes nesta etapa.

## Ponte e pendências

Levar o ROADMAP v1.98 ao frontend. Nada a implementar lá agora. A FEAT-44 começa pela T-218 (linha de base da simulação). As FEAT-45 a 47 abrem com proposta de README e de contrato pelo backend.

Commit sugerido: `docs/plan ai improvement feats 44 to 47`
