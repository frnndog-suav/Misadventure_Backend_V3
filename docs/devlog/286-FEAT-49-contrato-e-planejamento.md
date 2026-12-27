# 286 — FEAT-49 — Contrato e planejamento da ordenação da campanha

2026-12-27 · Aguardando revisão · SPEC-BACKEND v1.132 · CONTRATO v1.163 · ROADMAP v1.131

## Objetivo

Revisar a proposta do frontend para a FEAT-49 (CONTRATO v1.162) e planejar o lado do backend. Só documentos, sem código.

## Decisões

- Seção `acordado`, sem mudança de formato: `ListPartiesUseCase` já ordena em memória, recebe o catálogo e tem todos os valores pedidos.
- Esclarecimentos no contrato: `desc` não inverte o desempate, saves sem dimensão empatam entre si e a comparação usa os valores devolvidos.
- Cenários trocados por seis saves com valores e ordens exatas.
- `pageSize=7` era exemplo de valor inválido no aditivo FEAT-05 e passa a ser aceito. O exemplo virou `11`, e o tipo de `PartyPage.pageSize` foi ampliado.
- D-231: a regra da dimensão atual sai dos presenters para o domínio, para a ordem e a exibição usarem a mesma função.

## Arquivos

- Criado: esta entrada.
- Alterados: `docs/CONTRATO.md` e `docs/ROADMAP.md` (cópias do frontend v1.162 e v1.130, mais as mudanças acima), `docs/SPEC-BACKEND.md`, índice do devlog e `tempo.html`.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
git diff docs/CONTRATO.md docs/ROADMAP.md docs/SPEC-BACKEND.md
```

## Checks

Testes não rodados: nenhum código mudou. `CONTRACT_VERSION` continua 1.160, a versão implementada. As ordens da tabela de cenários foram conferidas por um script descartável com as regras do contrato.

## Ponte com o frontend

Levar CONTRATO v1.163 e ROADMAP v1.131. O frontend pode implementar com MSW. Aqui, o próximo passo é a T-244, com autorização do autor.

## Commit sugerido

`docs/agree and plan feat-49 campaign sorting (contract v1.163)`
