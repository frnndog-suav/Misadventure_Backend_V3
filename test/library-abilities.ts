import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

type TStoredEntry = {
  ability: Record<string, unknown> & { id: string }
  status: string
  updatedAt: string
}

/**
 * FEAT-43 (D-208): numa cópia da fixture, acrescenta à lista global
 * (`abilities.json`) variações de uma habilidade que já existe nela. As
 * cartas passam a citar a variação por `abilityIds`.
 */
export async function addLibraryVariants(
  root: string,
  baseId: string,
  variants: (Record<string, unknown> & { id: string })[]
): Promise<Record<string, unknown>> {
  const path = join(root, 'abilities.json')
  const list = JSON.parse(await readFile(path, 'utf8')) as TStoredEntry[]
  const base = list.find(({ ability }) => ability.id === baseId)
  if (!base) throw new Error(`habilidade ${baseId} fora da fixture`)
  list.push(
    ...variants.map((variant) => ({
      ...base,
      ability: { ...base.ability, ...variant },
    }))
  )
  await writeFile(path, JSON.stringify(list))
  return base.ability
}
