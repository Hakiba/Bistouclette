/** Entités de la galerie, indépendantes du framework et du stockage. */
import type { GallerySection } from './gallery-rules'

export type Album = {
  id: number
  section: GallerySection
  title: string
  coverPhotoId: number | null
  /** Match du Five raconté par l'album ; `null` pour un album libre. */
  matchId: string | null
  createdAt: Date
}

export type NewAlbum = Pick<Album, 'section' | 'title'> & Partial<Pick<Album, 'matchId'>>

/** Modifications d'un album : seuls les champs présents changent (`null` = couverture par défaut). */
export type AlbumChanges = Partial<Pick<Album, 'title' | 'coverPhotoId'>>

/**
 * Album tel qu'affiché dans la grille. La couverture est la photo choisie (`coverPhotoId`),
 * à défaut la plus ancienne photo de l'album ; `null` si l'album est vide.
 */
export type AlbumSummary = Album & {
  photoCount: number
  coverFilename: string | null
}

export type Photo = {
  id: number
  albumId: number
  filename: string
  caption: string
  uploadedBy: number | null
  createdAt: Date
}

export type NewPhoto = Pick<Photo, 'albumId' | 'filename' | 'uploadedBy'>

/** Album ouvert : ses photos, de la plus ancienne à la plus récente. */
export type AlbumWithPhotos = Album & { photos: Photo[] }
