import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export const SHARD_ID = 'fixture.shard'

/**
 * Conteúdo dos cenários da FEAT-48 sobre a cópia da fixture: a "Dimensão de
 * Teste" ganha conclusão (um Fragmento no Porto Cinzento) e a `fixture-next`,
 * a "Segunda Dimensão" publicada e um rascunho em outra coleção.
 */
export async function prepareFeat48Content(root: string): Promise<void> {
  const read = async (name: string) =>
    JSON.parse(
      await readFile(join(root, 'fixture', `${name}.json`), 'utf8')
    ) as Record<string, unknown>[]
  const write = (directory: string, name: string, value: unknown) =>
    writeFile(join(root, directory, `${name}.json`), JSON.stringify(value))

  const items = await read('item')
  const potion = items.find(({ id }) => id === 'fixture.healing-potion')
  await write('fixture', 'item', [
    ...items,
    {
      ...potion,
      id: SHARD_ID,
      name: 'Fragmento',
      effects: [],
      stockPrice: null,
      completionItem: true,
    },
  ])
  const zones = await read('zone')
  const harbor = zones.find(({ id }) => id === 'fixture.gray-harbor')
  const [dimension] = await read('dimension')
  await write('fixture', 'dimension', [
    {
      ...dimension,
      completion: {
        zoneTitle: harbor?.title,
        requirement: [{ cardId: SHARD_ID, count: 1 }],
        grandPrize: { cards: [], gold: 10 },
        finalBoss: null,
      },
    },
  ])

  const successor = async (
    collectionId: string,
    collectionName: string,
    name: string,
    releaseOrder: number,
    status: 'published' | 'draft'
  ) => {
    await mkdir(join(root, collectionId))
    await write(collectionId, 'collection', { name: collectionName })
    await write(collectionId, 'zone', [
      {
        id: `${collectionId}.city`,
        title: `Porto de ${name}`,
        location: 'Costa Nova',
        zoneType: 'urban',
        connectionArrows: 4,
        arrowLayout: null,
        zoneActions: ['startEvent', 'useVault', 'saveRespawnPoint'],
        effects: [],
      },
    ])
    await write(collectionId, 'dimension', [
      {
        id: `${collectionId}.next-dimension`,
        name,
        flavorText: null,
        releaseOrder,
        arrivalZoneTitle: `Porto de ${name}`,
        effects: [],
        status,
        rewardDecks: [],
      },
    ])
  }
  await successor(
    'fixture-next',
    'Coleção Sucessora',
    'Segunda Dimensão',
    2,
    'published'
  )
  await successor(
    'fixture-draft',
    'Coleção Rascunho',
    'Terceira Dimensão',
    3,
    'draft'
  )
}
