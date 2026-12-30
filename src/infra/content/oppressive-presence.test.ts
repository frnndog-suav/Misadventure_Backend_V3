import { expect, it } from 'vitest'
import { loadContent } from './load-content'

it('REQ-340: só os cinco inimigos aprovados impedem o Reforço', async () => {
  const loaded = await loadContent('content')
  if (!loaded.ok) throw new Error('conteúdo inválido')
  const enemies = loaded.content.cards.flatMap(({ card }) => {
    if (card.type === 'combatEvent') return card.enemies
    if (card.type === 'dimension')
      return card.completion?.finalBoss?.enemies ?? []
    if (card.type === 'zoneQuest')
      return card.stages.flatMap((stage) =>
        stage.type === 'combatEvent' ? stage.combat.enemies : []
      )
    return []
  })
  const forbids = enemies.filter(({ abilities }) =>
    abilities.some(
      (ability) =>
        ability.id !== undefined &&
        ability.effects.some(({ activation }) =>
          activation.some(({ kind }) => kind === 'forbidAttackBoost')
        )
    )
  )
  expect(
    forbids
      .map(({ name, enemyCategory, abilities }) => [
        name,
        enemyCategory,
        abilities.length,
      ])
      .sort()
  ).toEqual([
    ['Castelão de Mithril', 'boss', 2],
    ['Esfinge Solar', 'elite', 2],
    ['Matriarca da Caldeira', 'elite', 2],
    ['Medusa de Tempestade', 'elite', 2],
    ['Rei das Catacumbas', 'boss', 2],
  ])
})
