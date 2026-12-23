# T-225 — Tolerância da IA e proposta da FEAT-45

2026-12-23 · Concluída · SPEC-BACKEND v1.109 · CONTRATO v1.138 · Horas _____

## Objetivo e decisões

Após a entrada 268, o autor aprovou B.30 (a) com padrão de 5% e limites inclusivos de 0% a 50%. REQ-285 e D-223 definem a comparação das notas. REQ-286 fixa o valor por campanha e preserva 0% nos saves sem a chave. D-225 reserva as partes (b) e (c) para suas respectivas tarefas.

## Passos e arquivos

Atualizados docs/README.md (revisão, Apêndice A, II.7 e B.30), docs/CONTRATO.md (§3 e §5) e docs/devlog/README.md. Criada esta entrada. Sem mudanças de código.

## Verificação

```bash
cd /d/Github/Misadventure_Backend_V3
git diff --check -- docs/README.md docs/CONTRATO.md docs/devlog/README.md
```

Sem erros de espaços. Conferidos o JSON de LabConfig e os quatro cenários documentados na FEAT-45. Na borda, diferença de 0,05 com 5% empata e passa à prioridade seguinte. Testes de execução ficam para T-226.

## Ponte e retomada

O frontend aceitou a proposta v1.137 sem alterar o formato ou os quatro cenários. Copiados docs/CONTRATO.md v1.138 e docs/ROADMAP.md v1.102 do frontend. Os dois hashes SHA-256 coincidiram com as origens. Seção FEAT-45 em `acordado`. Registrada a conclusão em docs/SPEC-BACKEND.md. Próxima tarefa T-226, após autorização do autor.

Commit sugerido `docs/feat-45 contract agreed (t-225, contract v1.138)`
