import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { FileStorage } from 'App/application/ports/file-storage'
import { uploadsPath } from 'App/drivers/velo/media-storage'

const FILENAME = /^[0-9a-f-]{36}\.(?:jpg|png|webp)$/

/**
 * Photos des albums, dans le même dossier que les fichiers vélo. Chaque envoi a
 * son propre nom (UUID) : supprimer une photo ne touche jamais une autre page.
 */
export class DiskFileStorage implements FileStorage {
  constructor(private readonly dir = uploadsPath()) {}

  async save(content: Buffer, extension: string) {
    const filename = `${randomUUID()}.${extension}`
    // Créé à l'envoi et non au démarrage : un disque en erreur ne bloque pas le site.
    await mkdir(this.dir, { recursive: true })
    await writeFile(join(this.dir, filename), content)
    return filename
  }

  async read(filename: string) {
    if (!FILENAME.test(filename)) return null
    try {
      return await readFile(join(this.dir, filename))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    }
  }

  async remove(filename: string) {
    await unlink(join(this.dir, filename))
  }
}
