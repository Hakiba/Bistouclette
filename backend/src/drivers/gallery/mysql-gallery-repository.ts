import type { GalleryRepository } from 'App/application/ports/gallery-repository'
import type { GallerySection } from 'App/domain/gallery/gallery-rules'
import type {
  Album,
  AlbumChanges,
  AlbumSummary,
  NewAlbum,
  NewPhoto,
  Photo,
} from 'App/domain/gallery/types'
import Database from '../mysql/mysql'

type AlbumRow = {
  id: number
  section: Album['section']
  title: string
  cover_photo_id: number | null
  match_id: string | null
  created_at: Date
}

type PhotoRow = {
  id: number
  album_id: number
  filename: string
  caption: string
  uploaded_by: number | null
  created_at: Date
}

type AlbumSummaryRow = AlbumRow & {
  photo_count: number
  cover_filename: string | null
}

const ALBUM_COLUMNS = 'a.id, a.section, a.title, a.cover_photo_id, a.match_id, a.created_at'
const PHOTO_COLUMNS = 'id, album_id, filename, caption, uploaded_by, created_at'

async function select<T>(sql: string, bindings: unknown[] = []) {
  const [rows] = await Database.rawQuery(sql, bindings)
  return rows as T[]
}

async function insert(sql: string, bindings: unknown[] = []) {
  const [result] = await Database.rawQuery(sql, bindings)
  return (result as { insertId: number }).insertId
}

function mapAlbum(row: AlbumRow): Album {
  return {
    id: row.id,
    section: row.section,
    title: row.title,
    coverPhotoId: row.cover_photo_id,
    matchId: row.match_id,
    createdAt: row.created_at,
  }
}

function mapAlbumSummary(row: AlbumSummaryRow): AlbumSummary {
  return {
    ...mapAlbum(row),
    photoCount: Number(row.photo_count),
    coverFilename: row.cover_filename,
  }
}

function mapPhoto(row: PhotoRow): Photo {
  return {
    id: row.id,
    albumId: row.album_id,
    filename: row.filename,
    caption: row.caption,
    uploadedBy: row.uploaded_by,
    createdAt: row.created_at,
  }
}

/** Adaptateur secondaire : traduit le port de la galerie vers MySQL. */
export class MySqlGalleryRepository implements GalleryRepository {
  public async listAlbums(section: GallerySection): Promise<AlbumSummary[]> {
    const rows = await select<AlbumSummaryRow>(
      `SELECT ${ALBUM_COLUMNS},
         (SELECT COUNT(*) FROM gallery_photos WHERE album_id = a.id) AS photo_count,
         COALESCE(
           (SELECT filename FROM gallery_photos WHERE id = a.cover_photo_id),
           (SELECT filename FROM gallery_photos WHERE album_id = a.id ORDER BY id LIMIT 1)
         ) AS cover_filename
       FROM gallery_albums a
       WHERE a.section = ?
       ORDER BY a.created_at DESC, a.id DESC`,
      [section]
    )
    return rows.map(mapAlbumSummary)
  }

  public async createAlbum(input: NewAlbum): Promise<Album> {
    const id = await insert(
      'INSERT INTO gallery_albums (section, title, match_id) VALUES (?, ?, ?)',
      [input.section, input.title, input.matchId ?? null]
    )
    const album = await this.findAlbum(id)
    if (!album) {
      throw new Error("L'album vient d'être créé mais reste introuvable.")
    }

    return album
  }

  public async updateAlbum(id: number, changes: AlbumChanges): Promise<Album> {
    // Un seul UPDATE : les champs modifiés s'écrivent ensemble ou pas du tout. Les noms de
    // colonnes viennent de ce code, les valeurs passent toujours par des `?`.
    const assignments: string[] = []
    const values: unknown[] = []
    if (changes.title !== undefined) {
      assignments.push('title = ?')
      values.push(changes.title)
    }
    if (changes.coverPhotoId !== undefined) {
      assignments.push('cover_photo_id = ?')
      values.push(changes.coverPhotoId)
    }
    if (assignments.length > 0) {
      await Database.rawQuery(`UPDATE gallery_albums SET ${assignments.join(', ')} WHERE id = ?`, [
        ...values,
        id,
      ])
    }

    const album = await this.findAlbum(id)
    if (!album) {
      throw new Error("L'album vient d'être modifié mais reste introuvable.")
    }

    return album
  }

  public async findAlbum(id: number): Promise<Album | null> {
    const rows = await select<AlbumRow>(
      `SELECT ${ALBUM_COLUMNS} FROM gallery_albums a WHERE a.id = ? LIMIT 1`,
      [id]
    )
    return rows.length > 0 ? mapAlbum(rows[0]) : null
  }

  public async addPhoto(input: NewPhoto): Promise<Photo> {
    const id = await insert(
      'INSERT INTO gallery_photos (album_id, filename, uploaded_by) VALUES (?, ?, ?)',
      [input.albumId, input.filename, input.uploadedBy]
    )
    const rows = await select<PhotoRow>(
      `SELECT ${PHOTO_COLUMNS} FROM gallery_photos WHERE id = ? LIMIT 1`,
      [id]
    )
    if (rows.length === 0) {
      throw new Error("La photo vient d'être créée mais reste introuvable.")
    }
    return mapPhoto(rows[0])
  }

  public async findPhoto(id: number): Promise<Photo | null> {
    const rows = await select<PhotoRow>(
      `SELECT ${PHOTO_COLUMNS} FROM gallery_photos WHERE id = ? LIMIT 1`,
      [id]
    )
    return rows.length > 0 ? mapPhoto(rows[0]) : null
  }

  public async deletePhoto(id: number): Promise<void> {
    // cover_photo_id n'a pas de clé étrangère : on le remet à NULL nous-mêmes, dans la même
    // transaction que la suppression, pour ne jamais laisser de couverture orpheline.
    await Database.transaction(async (transaction) => {
      await transaction.rawQuery(
        'UPDATE gallery_albums SET cover_photo_id = NULL WHERE cover_photo_id = ?',
        [id]
      )
      await transaction.rawQuery('DELETE FROM gallery_photos WHERE id = ?', [id])
    })
  }

  public async listPhotos(albumId: number): Promise<Photo[]> {
    const photos = await select<PhotoRow>(
      `SELECT ${PHOTO_COLUMNS} FROM gallery_photos WHERE album_id = ? ORDER BY created_at ASC, id ASC`,
      [albumId]
    )
    return photos.map(mapPhoto)
  }

  public async deleteAlbum(id: number): Promise<void> {
    await Database.rawQuery('DELETE FROM gallery_albums WHERE id = ?', [id])
  }
}
