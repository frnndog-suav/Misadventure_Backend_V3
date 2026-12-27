import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { Party } from '@/domain/campaign/enterprise/entities/party'
import { PartyMember } from '@/domain/campaign/enterprise/entities/party-member'
import { makeParty, makePlayerState } from './factories/make-party'
import { fixedClock } from './fakes/fixed-clock'

/**
 * Dimensões dos cenários da FEAT-49 (CONTRATO, seção FEAT-49). Uma coleção tem
 * no máximo uma Carta de Dimensão, então duas coleções se chamam "Ártico".
 */
export const FEAT_49_COLLECTIONS = [
  { id: 'arctic', name: 'Ártico' },
  { id: 'arctic-peak', name: 'Ártico' },
  { id: 'woods', name: 'Bosque' },
] as const
export const FEAT_49_DIMENSIONS = [
  { id: 'arctic.valley', collectionId: 'arctic', name: 'Vale' },
  { id: 'arctic-peak.peak', collectionId: 'arctic-peak', name: 'Cume' },
  { id: 'woods.abyss', collectionId: 'woods', name: 'Abismo' },
] as const

// Milissegundos diferentes no mesmo segundo: S2 e S3 empatam em 90 s.
const SAVES = [
  {
    name: 'Ordem 1',
    minute: 1,
    dimension: 'arctic.valley',
    members: ['Bia', 'Zeca'],
    round: 2,
    elapsedMs: 600_000,
    completed: 10,
  },
  {
    name: 'Ordem 2',
    minute: 2,
    dimension: 'woods.abyss',
    members: ['Ávila'],
    round: 10,
    elapsedMs: 90_900,
    completed: 2,
  },
  {
    name: 'Ordem 3',
    minute: 3,
    dimension: 'arctic-peak.peak',
    members: ['bia', 'Ana'],
    round: 2,
    elapsedMs: 90_100,
    completed: 0,
  },
  // Congelados: rodada e tempo guardados não podem entrar na ordem.
  {
    name: 'Ordem 4',
    minute: 4,
    dimension: 'arctic.valley',
    members: ['Caio'],
    round: 1,
    elapsedMs: 5_000,
    completed: 2,
    frozen: true,
  },
  {
    name: 'Ordem 5',
    minute: 4,
    dimension: 'woods.abyss',
    members: ['Caio'],
    round: 99,
    elapsedMs: 900_000,
    completed: 2,
    frozen: true,
  },
  {
    name: 'Outro',
    minute: 5,
    dimension: 'woods.abyss',
    members: ['Davi'],
    round: 1,
    elapsedMs: 0,
    completed: 0,
  },
]

const uuid = (block: number, n: number) =>
  `00000000-0000-4000-8000-${String(block * 100 + n).padStart(12, '0')}`

/** S1 a S6; o `id` de S4 vem antes do de S5. */
export function makeFeat49Saves(): Party[] {
  return SAVES.map((save, index) => {
    const members = save.members.map((characterName, position) =>
      PartyMember.create(
        { characterName, kind: 'human', player: makePlayerState() },
        new UniqueEntityID(uuid(index + 1, position + 1))
      )
    )
    const turnOrder = members.map(({ id }) => id)
    const savedAt = fixedClock(`2026-12-27T10:0${save.minute}:00.000Z`).now()
    return makeParty(
      {
        name: save.name,
        members,
        hostMemberId: turnOrder[0],
        status: save.frozen ? 'frozen' : 'idle',
        dimension: {
          ...makeParty().dimension,
          dimensionCardId: save.dimension,
        },
        turnOrder,
        turn: { round: save.round, memberId: turnOrder[0], actionPoints: 3 },
        playTime: { elapsedMs: save.elapsedMs, markedAt: null },
        completedDimensions: Array.from({ length: save.completed }, (_, n) => ({
          dimensionCardId: `past.dimension-${n}`,
          name: `Passada ${n}`,
          completedAt: '2026-12-01T10:00:00.000Z',
        })),
        createdAt: savedAt,
        savedAt,
      },
      new UniqueEntityID(uuid(0, index + 1))
    )
  })
}

/** Tabela do contrato: ordem dos cinco saves de `q=ordem`, pelo número do save. */
export const FEAT_49_ORDERS = [
  ['dimension', '', [3, 1, 2, 4, 5]],
  ['dimension', 'asc', [3, 1, 2, 4, 5]],
  ['dimension', 'desc', [2, 1, 3, 4, 5]],
  ['members', '', [2, 3, 1, 4, 5]],
  ['members', 'asc', [2, 3, 1, 4, 5]],
  ['members', 'desc', [4, 5, 1, 3, 2]],
  ['round', '', [3, 1, 2, 4, 5]],
  ['round', 'asc', [3, 1, 2, 4, 5]],
  ['round', 'desc', [2, 3, 1, 4, 5]],
  ['playTimeSeconds', '', [3, 2, 1, 4, 5]],
  ['playTimeSeconds', 'asc', [3, 2, 1, 4, 5]],
  ['playTimeSeconds', 'desc', [1, 3, 2, 4, 5]],
  ['completedDimensionCount', '', [3, 4, 5, 2, 1]],
  ['completedDimensionCount', 'asc', [3, 4, 5, 2, 1]],
  ['completedDimensionCount', 'desc', [1, 4, 5, 2, 3]],
] as const
