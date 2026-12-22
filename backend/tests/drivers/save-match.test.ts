import '../../src/infra/load-env'
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import Database from '../../src/drivers/mysql/mysql'
import { removeMatch, saveMatch, settleMatch } from '../../src/drivers/five/pronostic-service'

// Test d'intégration : il a besoin d'une vraie base (backend/.env). La CI n'en a pas, il s'ignore.
const skip = !process.env.MYSQL_DB_NAME && 'aucune base MySQL configurée'

const input = { kickoffAt: '2020-01-02T20:30', home: 'Essai A', away: 'Essai B' }

after(async () => {
  if (!skip) await Database.close()
})

test(
  'modifier un match terminé garde son score, le repasser à venir l’efface',
  { skip },
  async (t) => {
    const { match } = await saveMatch(input)
    t.after(() => removeMatch(match.id))
    await settleMatch(match.id, 3, 1)

    const edited = await saveMatch({ ...input, id: match.id, venue: 'Stade', status: 'finished' })
    assert.deepEqual([edited.match.scoreHome, edited.match.scoreAway], [3, 1])

    const reopened = await saveMatch({ ...input, id: match.id, status: 'scheduled' })
    assert.deepEqual([reopened.match.scoreHome, reopened.match.scoreAway], [null, null])
  }
)
