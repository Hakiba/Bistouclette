import {
  SCORING,
  averagePoints,
  gradeOf,
  isOpenForPronostics,
  outcomeOf,
  successRate,
} from 'App/domain/pronostics/pronostic-rules'
import type {
  MatchRecord,
  PlayerRow,
  PronosticRecord,
  PronosticWithPlayer,
} from '../../drivers/five/five-repository'

/*
|--------------------------------------------------------------------------
| Sérialisation des réponses API
|--------------------------------------------------------------------------
|
| Un seul endroit décide de la forme des objets envoyés au front : dates en
| ISO, et informations dérivées (issue, ouverture des pronostics, taux de
| réussite) calculées côté serveur pour que toutes les vues s'accordent.
|
*/

export type MatchStats = { pronosticsCount: number; byOutcome: Record<string, number> }

export function serializeMatch(match: MatchRecord, stats?: MatchStats) {
  const hasScore = match.scoreHome !== null && match.scoreAway !== null

  return {
    id: match.id,
    kickoffAt: match.kickoffAt.toISOString(),
    home: match.home,
    away: match.away,
    venue: match.venue,
    summary: match.summary,
    coefficient: match.coefficient,
    status: match.status,
    score: hasScore ? { home: match.scoreHome, away: match.scoreAway } : null,
    outcome: hasScore ? outcomeOf(match.scoreHome!, match.scoreAway!) : null,
    open: isOpenForPronostics(match),
    stats: stats || { pronosticsCount: 0, byOutcome: { home: 0, draw: 0, away: 0 } },
  }
}

export function serializePronostic(pronostic: PronosticRecord) {
  return {
    id: pronostic.id,
    matchId: pronostic.matchId,
    scoreHome: pronostic.scoreHome,
    scoreAway: pronostic.scoreAway,
    outcome: outcomeOf(pronostic.scoreHome, pronostic.scoreAway),
    points: pronostic.points,
    grade: pronostic.points === null ? null : gradeOf(pronostic.points, pronostic.coefficient),
    createdAt: pronostic.createdAt.toISOString(),
    settledAt: pronostic.settledAt ? pronostic.settledAt.toISOString() : null,
  }
}

/**
 * Page publique d'un match. Les pronostics de chacun ne sont dévoilés qu'une
 * fois le résultat saisi : avant, ils donneraient des idées aux autres joueurs.
 */
export function serializeMatchPage(match: MatchRecord, pronostics: PronosticWithPlayer[]) {
  const revealed = match.status === 'finished' ? pronostics : []

  return {
    match: serializeMatch(match),
    pronostics: revealed
      .map((item) => ({
        userId: item.userId,
        player: item.displayName,
        scoreHome: item.scoreHome,
        scoreAway: item.scoreAway,
        points: item.points,
        grade: serializePronostic(item).grade,
      }))
      .sort((a, b) => (b.points ?? 0) - (a.points ?? 0) || a.player.localeCompare(b.player, 'fr')),
  }
}

export function serializePlayer(row: PlayerRow, rank: number) {
  return {
    rank,
    userId: row.userId,
    username: row.username,
    displayName: row.displayName,
    points: row.points,
    played: row.played,
    exact: row.exact,
    outcome: row.outcome,
    missed: row.missed,
    pending: row.pending,
    successRate: successRate(row),
    averagePoints: averagePoints(row),
  }
}

export function serializeLeaderboard(board: PlayerRow[]) {
  return board.map((row, index) => serializePlayer(row, index + 1))
}

export function serializeRules() {
  return {
    exactScore: SCORING.exactScore,
    correctOutcome: SCORING.correctOutcome,
    maxGoals: SCORING.maxGoals,
    maxCoefficient: SCORING.maxCoefficient,
  }
}
