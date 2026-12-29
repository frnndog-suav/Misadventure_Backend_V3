---
name: validar-cartas
description: Valida um arquivo de cartas em content/ (ou test/fixtures/content/) contra o schema e as regras de integridade da spec - ids únicos, referências que existem, valores dentro das faixas do README, categorias e etiquetas conhecidas - e explica como corrigir cada problema. Use quando o autor pedir para validar, checar ou revisar cartas, ou depois de escrever ou alterar um arquivo de conteúdo.
argument-hint: caminho/do/arquivo.json
---

# /validar-cartas

Arquivo: **$ARGUMENTS** (vazio → pergunte e sugira os arquivos de `content/`).

## 1. Rodar
`npm run validate:content -- <arquivo>` (sai com código 1 só quando há erro).
Nunca valide "de olho": se o comando não rodar, diga isso e pare.

## 2. Interpretar
Agrupe por carta (id); separe **erros** (bloqueiam) de **avisos**. Para cada um, dê a causa provável e a correção. Os textos do validador estão em `src/infra/content/content-messages.ts`.

## 3. Regras
- Carta que não cabe no modelo: **não force** com gambiarra no dado. Descreva o caso de forma genérica e sugira **/mudar-spec**.
- Termos devem seguir o glossário (CONTRATO §2 e README 2.2).
- Só corrija o arquivo se o autor pedir; por padrão, relate.
- Se algo foi corrigido, faça o commit local (`CLAUDE.md`, Convenções, "Commits").
