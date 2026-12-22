import assert from 'node:assert/strict'
import test from 'node:test'
import type { MatchRecord } from '../../src/drivers/five/five-repository'
import { serializeMatchPage } from '../../src/infra/http/five-payload'

const match = (status: MatchRecord['status']): MatchRecord => ({
  id: 'match-1',
  kickoffAt: new Date('2026-12-17T20:30:00'),
  home: 'Ball Lovers',
  away: 'AS Sancy',
  venue: '',
  summary: '',
  coefficient: 1,
  scoreHome: status === 'finished' ? 3 : null,
  scoreAway: status === 'finished' ? 2 : null,
  status,
})

const pronostic = (userId: number, displayName: string, points: number | null) => ({
  id: userId,
  userId,
  matchId: 'match-1',
  coefficient: 1,
  scoreHome: 3,
  scoreAway: 2,
  points,
  createdAt: new Date('2026-12-16T10:00:00'),
  settledAt: null,
  username: displayName.toLowerCase(),
  displayName,
})

test('les pronostics des autres restent cachés tant que le match n’est pas terminé', () => {
  for (const status of ['scheduled', 'live', 'cancelled'] as const) {
    assert.deepEqual(serializeMatchPage(match(status), [pronostic(1, 'Zoé', null)]).pronostics, [])
  }
})

test('les pronostics d’un match terminé sont triés par points, sans email ni pseudo', () => {
  const page = serializeMatchPage(match('finished'), [
    pronostic(1, 'Zoé', 0),
    pronostic(2, 'Léa', 3),
    pronostic(3, 'Abel', 0),
  ])

  assert.deepEqual(
    page.pronostics.map((item) => [item.player, item.grade]),
    [
      ['Léa', 'exact'],
      ['Abel', 'missed'],
      ['Zoé', 'missed'],
    ]
  )
  assert.deepEqual(Object.keys(page.pronostics[0]).sort(), [
    'grade',
    'player',
    'points',
    'scoreAway',
    'scoreHome',
    'userId',
  ])
})
