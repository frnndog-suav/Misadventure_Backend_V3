import { UniqueEntityID } from '@/core/entities/unique-entity-id'
import type { Party } from '@/domain/campaign/enterprise/entities/party'
import { PartyMember } from '@/domain/campaign/enterprise/entities/party-member'
import { makeParty, makePlayerState } from './factories/make-party'
import { fixedClock } from './fakes/fixed-clock'
import {
  completedOf,
  FEAT_49_SAVES,
  feat49Uuid,
  savedAtOf,
} from './prepare-feat-49.cjs'

// Os dados dos cenários moram no preparador (T-245), que o autor roda sem compilar.
export {
  FEAT_49_COLLECTIONS,
  FEAT_49_DIMENSIONS,
  prepareFeat49Content,
} from './prepare-feat-49.cjs'

/** S1 a S6; o `id` de S4 vem antes do de S5. */
export function makeFeat49Saves(): Party[] {
  return FEAT_49_SAVES.map((save, index) => {
    const members = save.members.map((characterName, position) =>
      PartyMember.create(
        { characterName, kind: 'human', player: makePlayerState() },
        new UniqueEntityID(feat49Uuid(index + 1, position + 1))
      )
    )
    const turnOrder = members.map(({ id }) => id)
    const savedAt = fixedClock(savedAtOf(save)).now()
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
        completedDimensions: completedOf(save),
        createdAt: savedAt,
        savedAt,
      },
      new UniqueEntityID(feat49Uuid(0, index + 1))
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
