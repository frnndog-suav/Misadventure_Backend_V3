# 297 — T-252 — Cartas de revelação e dicas

2026-12-28 · Aguardando revisão do autor · SPEC-BACKEND v1.139 · CONTRATO v1.169 · Horas a preencher

## Objetivo e decisões

Após a T-251 e a confirmação da T-364 com MSW (ROADMAP v1.138), aplicar REQ-312, REQ-315 e REQ-316 ao conteúdo. A coleção `123-123-123` contém a única dimensão com requisitos de conclusão. As dicas de O Reino em Obras usam pistas dos eventos e missões que entregam as três provas.

## Arquivos e revisão

- Em `content/123-123-123/item.json`, Giz de Vistoria revela modificadores, Ampulheta de Turno revela fases e Laudo em Branco revela modificadores e habilidades de um inimigo.
- Em `content/123-123-123/equipment.json`, Pêndulo de Obra revela Vigor de todos os inimigos vivos por 2 de Vigor. Luva do Inspetor concede Golpe de Sondagem de `content/abilities.json`. Se o golpe errar, nenhuma habilidade é revelada.
- Em `content/123-123-123/dimension.json`, conferir as pistas de raízes, carroças e trilhos nos requisitos do anel, selo e placa. A dimensão mantém o estado publicado. As cinco cartas novas e a habilidade ficam em rascunho, fora dos baralhos.
- Atualizados `docs/PROMPT-GERACAO-DE-CARTAS.md` e `docs/devlog/README.md`. Criada esta entrada.

## Verificação e problemas

```bash
cd /d/Github/Misadventure_Backend_V3
npm.cmd run validate:content
git diff --check -- content docs
```

A primeira gravação parcial manteve a contagem em 779. Corrigidas a codificação e a inserção no fim das listas. Validação final aprovada com 8 coleções e 784 cartas. Conferência direta em Node dos seis rascunhos, vínculo da luva, titular da habilidade e cinco combinações de informações. Dicas com 62, 73 e 77 caracteres. Sem erros de espaços no diff.

## Ponte e retomada

Contrato inalterado. Aguardar revisão do autor. Próxima etapa mediante autorização, T-253 para entrega e preparação da T-365 na API real.

## Commit sugerido

`feat/add enemy reveal cards and objective hints (t-252)`
