import Database from 'App/drivers/mysql/mysql'
import {
  firstImage,
  mediaNames,
  VeloError,
  type EditionInput,
  type EditionStatus,
} from 'App/domain/velo/edition'
import { removeMedia } from 'App/drivers/velo/media-storage'
import { EDITION_2023 } from 'App/domain/velo/edition-2023'

export type Edition = EditionInput & { id: number; updatedAt: string }
/** `cover` : première photo de l'édition, pour la reconnaître dans la liste. */
export type EditionSummary = Omit<Edition, 'blocks'> & { cover: string | null }

let ensured: Promise<void> | null = null

async function rows(sql: string, bindings: unknown[] = []): Promise<any[]> {
  const [found] = await Database.rawQuery(sql, bindings)
  return found as any[]
}

/** Crée la table au premier usage et y reprend l'édition 2023, une seule fois. */
export function ensureVeloSchema(): Promise<void> {
  if (!ensured) {
    ensured = (async () => {
      const existing = await rows(
        `SELECT TABLE_NAME AS name FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'velo_editions'`
      )
      // Table déjà là : on ne reprend rien, 2023 a pu être supprimée volontairement.
      if (existing.length > 0) return

      await Database.rawQuery(`
        CREATE TABLE IF NOT EXISTS velo_editions (
          id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
          year INT NOT NULL,
          title VARCHAR(255) NOT NULL,
          status VARCHAR(16) NOT NULL DEFAULT 'draft',
          blocks MEDIUMTEXT NOT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY velo_editions_year_unique (year)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `)
      // IGNORE : deux processus Passenger peuvent démarrer en même temps.
      await Database.rawQuery(
        'INSERT IGNORE INTO velo_editions (year, title, status, blocks) VALUES (?, ?, ?, ?)',
        [
          EDITION_2023.year,
          EDITION_2023.title,
          EDITION_2023.status,
          JSON.stringify(EDITION_2023.blocks),
        ]
      )
    })().catch((error) => {
      ensured = null
      throw error
    })
  }

  return ensured
}

const base = (row: any): Omit<Edition, 'blocks'> => ({
  id: Number(row.id),
  year: Number(row.year),
  title: row.title,
  status: row.status as EditionStatus,
  updatedAt: new Date(row.updated_at).toISOString(),
})

const full = (row: any): Edition => ({ ...base(row), blocks: JSON.parse(row.blocks) })

const summary = (row: any): EditionSummary => ({
  ...base(row),
  cover: firstImage(JSON.parse(row.blocks)),
})

export async function listEditions(onlyPublished: boolean): Promise<EditionSummary[]> {
  await ensureVeloSchema()
  const found = await rows(
    `SELECT id, year, title, status, updated_at, blocks FROM velo_editions
     ${onlyPublished ? "WHERE status = 'published'" : ''} ORDER BY year DESC`
  )
  return found.map(summary)
}

export async function findEdition(id: number): Promise<Edition> {
  await ensureVeloSchema()
  const [row] = await rows('SELECT * FROM velo_editions WHERE id = ?', [id])
  if (!row) throw new VeloError('EDITION_NOT_FOUND', 'Cette édition est introuvable.', 404)
  return full(row)
}

function rethrowDuplicate(error: unknown, year: number): never {
  if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
    throw new VeloError('YEAR_TAKEN', `Une édition ${year} existe déjà.`, 409)
  }
  throw error
}

export async function createEdition(input: EditionInput): Promise<Edition> {
  await ensureVeloSchema()
  try {
    const [result] = await Database.rawQuery(
      'INSERT INTO velo_editions (year, title, status, blocks) VALUES (?, ?, ?, ?)',
      [input.year, input.title, input.status, JSON.stringify(input.blocks)]
    )
    return await findEdition(Number((result as any).insertId))
  } catch (error) {
    return rethrowDuplicate(error, input.year)
  }
}

/**
 * Supprime les fichiers que cette édition n'utilise plus, sauf si une autre
 * s'en sert : un même fichier envoyé deux fois n'est stocké qu'une fois.
 */
async function cleanMedia(before: Edition, after: EditionInput['blocks']) {
  const kept = new Set(mediaNames(after))
  for (const name of mediaNames(before.blocks).filter((item) => !kept.has(item))) {
    try {
      const used = await rows('SELECT id FROM velo_editions WHERE blocks LIKE ? LIMIT 1', [
        `%${name}%`,
      ])
      if (used.length === 0) await removeMedia(name)
    } catch (error) {
      // L'édition est déjà enregistrée : un fichier resté en trop n'est pas un échec.
      console.error('Fichier vélo non supprimé', name, error)
    }
  }
}

export async function updateEdition(id: number, input: EditionInput): Promise<Edition> {
  const before = await findEdition(id)
  try {
    await Database.rawQuery(
      'UPDATE velo_editions SET year = ?, title = ?, status = ?, blocks = ? WHERE id = ?',
      [input.year, input.title, input.status, JSON.stringify(input.blocks), id]
    )
  } catch (error) {
    rethrowDuplicate(error, input.year)
  }
  await cleanMedia(before, input.blocks)
  return findEdition(id)
}

/** Remet la page d'origine, qu'elle ait été modifiée, dépubliée ou supprimée. */
export async function restoreEdition2023(): Promise<Edition> {
  const editions = await listEditions(false)
  const existing = editions.find((edition) => edition.year === EDITION_2023.year)
  return existing ? updateEdition(existing.id, EDITION_2023) : createEdition(EDITION_2023)
}

export async function deleteEdition(id: number): Promise<Edition> {
  const edition = await findEdition(id)
  await Database.rawQuery('DELETE FROM velo_editions WHERE id = ?', [id])
  await cleanMedia(edition, [])
  return edition
}
