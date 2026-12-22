import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { VeloError } from 'App/domain/velo/edition'

export const MAX_MEDIA_BYTES = 10 * 1024 * 1024

const TYPES = { jpg: 'image/jpeg', gpx: 'application/gpx+xml' } as const
type Extension = keyof typeof TYPES

/**
 * Le déploiement remplace backend/build et backend/public (rsync --delete) :
 * les fichiers envoyés vivent donc à côté, dans backend/uploads.
 */
export function uploadsPath(): string {
  if (process.env.UPLOAD_DIR) return process.env.UPLOAD_DIR
  const root = join(__dirname, '..', '..', '..')
  return join(basename(root) === 'build' ? dirname(root) : root, 'uploads')
}

/** Reconnaît le format au contenu : le type annoncé par le client ne prouve rien. */
export function detectExtension(content: Buffer): Extension | null {
  if (content.length > 3 && content[0] === 0xff && content[1] === 0xd8 && content[2] === 0xff) {
    return 'jpg'
  }
  if (/^\uFEFF?\s*<(?:\?xml|!--|gpx)/.test(content.toString('utf8', 0, 200))) {
    if (/<gpx[\s>]/.test(content.toString('utf8', 0, 5000))) return 'gpx'
  }
  return null
}

/** Nom tiré du contenu : renvoyer deux fois le même fichier n'en stocke qu'un. */
export async function saveMedia(content: Buffer): Promise<string> {
  const extension = detectExtension(content)
  if (!extension) {
    throw new VeloError('INVALID_MEDIA', 'Seuls les photos et les fichiers GPX sont acceptés.', 415)
  }

  const name = `${createHash('sha256').update(content).digest('hex').slice(0, 40)}.${extension}`
  const directory = uploadsPath()
  await mkdir(directory, { recursive: true })
  // Écriture puis renommage : un envoi interrompu ne laisse jamais une photo tronquée.
  const temporary = join(directory, `${name}.${process.pid}-${Date.now()}.tmp`)
  await writeFile(temporary, content)
  await rename(temporary, join(directory, name))
  return `/api/velo/media/${name}`
}

export async function removeMedia(name: string): Promise<void> {
  await rm(join(uploadsPath(), name), { force: true })
}

export async function readMedia(name: string): Promise<{ content: Buffer; type: string }> {
  const missing = new VeloError('MEDIA_NOT_FOUND', 'Ce fichier est introuvable.', 404)
  const match = name.match(/^[0-9a-f]{40}\.(jpg|gpx)$/)
  if (!match) throw missing
  try {
    return {
      content: await readFile(join(uploadsPath(), name)),
      type: TYPES[match[1] as Extension],
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw missing
    throw error
  }
}
