# 145 — T-144: contrato da FEAT-35

- **ID** — T-144 · **Data** — 2026-12-01 · **Status** — concluída · **Contrato** — v1.38 → v1.41 · **Roadmap** — v1.30 → v1.32 · **Spec** — v1.37 → v1.39

## Objetivo
Propor ao frontend a seção FEAT-35 (imagens do conteúdo) no CONTRATO, com a situação `proposto (BE)`.

## Decisões
- D-173 (aprovada pelo autor em 2026-12-01): código novo `AVATAR_NOT_FOUND` (404); `GET /lab/content/avatars` no editor; mensagem própria de `CONTENT_REFERENCED` nas rotas de assets.
- O `id` do asset é o SHA-256 do conteúdo + a extensão; o `Cache-Control` é `immutable`.
- O export sempre sai na versão 2 e o import aceita as versões 1 e 2.
- Os ids exatos dos arquivos de teste (`<red>`, `<blue>`) serão publicados junto com o `implementado (BE)`.
- `CONTRACT_VERSION` continua em 1.37 e só sobe no `implementado (BE)`.

## Passos
1. Li REQ-206 a REQ-211, D-167 a D-172 e as seções FEAT-31 e FEAT-34 do contrato.
2. Escrevi a seção FEAT-35, o glossário §2.20, os 4 códigos novos em §4 e a linha do histórico.
3. Atualizei a spec: D-173, REQ-209 e o histórico.

## Arquivos
- `docs/CONTRATO.md`, `docs/SPEC-BACKEND.md`

## Como verificar
Leia a seção FEAT-35 do `docs/CONTRATO.md`. Nenhum código mudou.

## Ponte com o frontend
AVISO DE FRONTEND — FEAT-35 (CONTRATO v1.39, `proposto (BE)`). A T-145 começa depois do `acordado`.

## Commit sugerido
`docs/t-144 feat-35 contract proposed (be)`

## Retorno do frontend (2026-12-01)
- A v1.40 do FE fez dois pedidos: um limite e o erro `413 IMPORT_TOO_LARGE` no import, e o glossário §2.19 alinhado à §2.20. Os dois foram aceitos.
- O BE definiu o limite em 50 MB, só na rota do import, com a mensagem "O arquivo de importação passa de 50 MB." (D-173).
- FEAT-35 `acordado` (CONTRATO v1.41, ROADMAP v1.32). A T-144 está `[x]`.
- Commit sugerido: `docs/t-144 feat-35 contract agreed`
