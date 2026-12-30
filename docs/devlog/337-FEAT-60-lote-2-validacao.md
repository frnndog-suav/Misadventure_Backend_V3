# 337 — FEAT-60 — Retorno da validação do lote 2

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.167 · CONTRATO 1.203 · ROADMAP 1.174 · só documentação

## Resultado

O frontend confirmou os nove cenários da T-438 na API real (health 1.202), com o MSW desligado (devlog 607 do frontend). Nada precisou de correção. A prévia do Reforço já inclui o bônus pelo tipo do alvo.

## O que o frontend não cobriu

- Pela tela, só o ataque do Necromante com Vigor 20, os limiares de fuga e o Novo jogo. As demais ações foram enviadas pelo cliente.
- O formulário do Editor no cenário 9, a tela da provação e a ficha com essas especializações.

## Campanhas de teste

As usadas na validação já não estão no estado inicial. `shadow-master`, `shadow-event` e `locked-shadow-master` continuam intactas. Para repetir as outras, `node test/prepare-feat-60.cjs lote-2` cria saves novos.

## Verificação

`docs/CONTRATO.md` e `docs/ROADMAP.md` comparados com as cópias do frontend: iguais. Nenhum código mudou, então nenhum teste rodou. `/health` continua em 1.202.

## Próximo passo

O lote 3 espera os textos e números aprovados pelo autor antes de o contrato ser proposto.

Commit: `docs/register feat-60 lot 2 validation (contract v1.203)`
