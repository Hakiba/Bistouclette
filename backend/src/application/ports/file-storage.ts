export interface FileStorage {
  /** Écrit le fichier et renvoie le nom stocké (généré, jamais celui du client). */
  save(content: Buffer, extension: string): Promise<string>

  /** Contenu du fichier, ou `null` si le nom est inconnu ou invalide. */
  read(filename: string): Promise<Buffer | null>

  /** Supprime le fichier. */
  remove(filename: string): Promise<void>
}
