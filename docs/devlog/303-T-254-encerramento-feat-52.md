# 303 — T-254 — Encerramento da FEAT-52

2026-12-29 · concluída · SPEC-BACKEND v1.141 · CONTRATO v1.175 · ROADMAP v1.146 · Horas a preencher

## Retorno da T-384

O frontend confirmou 8/8 na API real v1.174, sem MSW ou divergências. Resumo pelo roteiro do contrato e pela confirmação conjunta recebida (REQ-317 a REQ-319, D-239).

| Cenário | Grupos | Verificação | Resultado |
| --- | --- | --- | --- |
| 1 | A | Três principais, uma secundária e Sorte excluída | Passou |
| 2 | A, B | Bônus de 20, 60, 110, 195 e 245% | Passou |
| 3 | C | Teto de 300% | Passou |
| 4 | D | Ataque de 6 para 7 | Passou |
| 5 | E, F | Descarte no acerto e erro, ordem dos eventos e fim do combate | Passou |
| 6 | A | Sorte recusada sem gasto | Passou |
| 7 | G | Trava impede Reforço | Passou |
| 8 | A | Ataque comum preservado | Passou |

O preparador do teste de combate usa o identificador como nome de fixture.wisdom-basic. A carta base.wisdom-basic já se chama Sabedoria em content/base/attribute.json. Mantidos os dados de teste e o catálogo base. O schema feat52_1229 permanece isolado.

## Arquivos e verificação

Copiados docs/CONTRATO.md e docs/ROADMAP.md integralmente, com hashes iguais aos do frontend. Atualizados este registro, docs/devlog/README.md, src/infra/http/contract-version.ts e o E2E abaixo (REQ-01, D-06). O teste falhou com 1.174 e passou após a atualização. A API real respondeu 200, status ok e versão 1.175.

Com PostgreSQL disponível para o E2E e API ativa para a consulta, reproduzir em Git Bash.

```bash
cd /d/Github/Misadventure_Backend_V3
npm run test:e2e -- src/infra/http/controllers/health/index.controller.e2e-spec.ts
curl -fsS http://localhost:3333/health
```

Este retorno resolve a pendência histórica da T-254 na spec e na entrada 302. Próxima etapa sugerida conforme entrada 300, FEAT-51, aguardando autorização.
