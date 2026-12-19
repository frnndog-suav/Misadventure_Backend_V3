# 238 · T-204 · FEAT-43 · 2026-12-19

Status: aguardando revisão · Spec 1.91 · Contrato 1.109 (`acordado`, sem mudança) · Horas 2,75 (auto, 15:12–17:45).

## Objetivo
Lista global de habilidades fora das coleções (REQ-259, REQ-260, REQ-263 só no tipo/schema): tipos, `content/abilities.json`, sete casos de uso, `ABILITY_NOT_FOUND`, rotas `/lab/content/abilities`, filtros e `fit*`.

## Decisões (spec)
- D-207 (arquivo `abilities.json` na raiz, `{ ability, status, updatedAt }`), **D-211** (compatibilidade: critério de classe junta classes e especializações, etiqueta sem caixa/acento; filtros `classId/slot/tag/rarity` casam com as restrições da própria habilidade; `fit*` sem `fitHolder` = `player`; ordem por nome normalizado e id) e **D-212** (`usedBy`/`usedByCount` vazios e `DELETE` sem `CONTENT_IN_USE` até a T-206; `specializationRestriction` opcional no tipo e preenchido com `[]` pelo Zod; `name` de especialização só na saída).
- Rename de rascunho pelo `PUT` numa só gravação: `saveAbility(entry, replacedId)`.

## Passos e comandos
Sem dependência nova. Pool do Vitest: neste ambiente o padrão falha com "reading 'config'" (também no HEAD limpo); use `--pool=vmForks`.
```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run --pool=vmForks                       # unitários
npx vitest run --config vitest.config.e2e.ts --pool=vmForks create-ability list-editor-abilities   # exige Postgres no ar
npx tsc --noEmit && node .claude/hooks/domain-guard.mjs --all && npm run build
npm run validate:content -- test/fixtures/content
```

## Arquivos
- Novos: `enterprise/value-objects/library-ability`, `enterprise/library-ability` (regras e `satisfiesEquipmentRestriction`), `repositories/ability-input-parser`, `use-cases/{create,get-editor,replace,publish,duplicate,delete}-ability` e `list-editor-abilities`, `_errors/ability-not-found-error`, `_shared/editor-ability`; infra: `content/abilities-file.ts`, `content/zod-ability-input-parser.ts`, 7 controllers, `presenters/editor-ability-presenter`; testes e `test/fixtures/content/abilities.json` (`fixture.flame-cut`, `fixture.shatter`, `fixture.sword-only`), `test/factories/make-library-ability.ts`, `test/fakes/fake-ability-input-parser.ts`.
- Alterados: `catalog-integrity` (extraída `checkAbility` e `abilityRuleIssues`), tipos de carta e conteúdo, `card-schemas`, `load-content` (lê/valida `abilities.json`, `content.abilities`), `file-content-store`, `ContentStore`, `content-messages`, módulos Nest, `domain-error-status`, fake do store; testes `load-content` e `zod-card-input-parser` (formato novo: `abilities: []`, `specializationRestriction: []`).

## Como verificar
`GET /lab/content/abilities?pageSize=25` → 200 com 3 itens em ordem de nome; `?pageSize=30` → 400 `CONTENT_INVALID` em `pageSize`; `?fitHolder=player&fitSlot=weapon&fitTag=Espada` → `fixture.flame-cut` e `fixture.sword-only`; `POST` → 201 `draft`.

## Problemas
- Contrato (cenário "Compatível") usa `fitSlot=armor`, que não é `EquipmentSlot`; testes usam `torso`. Pendente com o autor.
- `delete`+`save` no rename não era atômico; corrigido com `replacedId`.
- e2e: 49 testes já falhavam no HEAD limpo (fixture mudou); mesmos 49 antes e depois.

## Checks
Unitários 211 arquivos / 2714 testes verdes; e2e novos 13 verdes; `tsc`, ESLint e Prettier limpos nos arquivos alterados; `domain-guard` OK; `build` OK; `validate:content` fixture OK. `spec-reviewer` não rodado (revisão do diff feita à mão).

## Ponte com o frontend
Nenhum aviso. Sugerir correção de `armor` → slot real no cenário (CONTRATO, via `/contrato`).

## Commit sugerido
`feat/global ability list endpoints (t-204)`
