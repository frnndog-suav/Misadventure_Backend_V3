# 312 — FEAT-55 — Modelos 3D pontuais registrados e adiados

2026-12-29 · aguardando revisão · SPEC-BACKEND v1.146 · CONTRATO v1.181 (sem mudança)

## Objetivo

Trazer do frontend o README (B.35 e B.36), o ROADMAP v1.153 e o `docs/GUIA-MODELOS-3D.md`, e registrar a FEAT-55 como adiada. Só documentação.

## Decisões

- FEAT-55 adiada pelo autor nos dois lados. Consta no §1 da spec, em "Fora do escopo agora", sem REQ, decisão nem tarefa.
- A comparação mostrou que o README também trazia a B.35 (assistir à vez dos outros pelo mapa), que o pedido não citava. Ela trata do que a tela mostra a quem assiste; nada foi alterado no backend nem no contrato.

## Contexto para quando o autor retomar

- O backend vai receber, validar, guardar, versionar, listar e excluir os GLB. Arquivo fora das regras é recusado, sem gravar nada.
- Limites iniciais: 2.000 triângulos, texturas de 256 × 256 px e 1 MB por arquivo.
- Modelo global ou de uma coleção. A exportação de coleção não leva os modelos, por enquanto.
- Versão nova vale para todos os saves, com opção de voltar à anterior. Modelo em uso não pode ser excluído.
- O servidor de arquivos precisará liberar CORS para os GLB.
- O contrato será proposto pelo frontend.

## Passos e comandos

1. `diff --strip-trailing-cr` entre as cópias daqui e os anexos: nenhum conteúdo existia só aqui.
2. O autor copiou os arquivos com `cp`, porque o `scope-guard` bloqueia a cópia a partir da pasta de anexos.

## Arquivos

- Criados: `docs/GUIA-MODELOS-3D.md` e esta entrada.
- Alterados: `docs/README.md`, `docs/ROADMAP.md`, `docs/SPEC-BACKEND.md`, `docs/devlog/README.md`, `docs/devlog/311-AJUSTES-VOZ-skill.md` (status), `docs/devlog/tempo.html`, `.claude/tempo.jsonl`.

## Como verificar

`git diff --stat` lista só documentos e o registro de tempo. O ROADMAP v1.153 mostra a FEAT-55 `adiado` nas duas colunas.

## Problemas

O guia não veio no primeiro envio; o autor o anexou depois.

## Checks

README e ROADMAP idênticos aos anexos. Testes, tipos e build não foram executados: só documentação.

## Ponte com o frontend

Levar a confirmação das cópias: README B.36, ROADMAP v1.153, CONTRATO v1.181.

## Commit sugerido

`docs/register deferred 3d models (feat-55)`
