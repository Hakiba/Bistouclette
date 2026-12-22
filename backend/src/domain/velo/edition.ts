/*
|--------------------------------------------------------------------------
| Éditions vélo
|--------------------------------------------------------------------------
|
| Une édition est une liste ordonnée de blocs prédéfinis. Ce module est la
| seule source de vérité du format : tout ce qui est écrit en base passe par
| `parseEdition`, qui ne garde que les champs connus.
|
*/

export const LIMITS = {
  blocks: 40,
  items: 24,
  short: 160,
  long: 10000,
  stages: 20,
  places: 60,
  profile: 400,
  path: 40000,
} as const

export const STAT_ICONS = ['distance', 'elevation', 'days', 'people'] as const
export type StatIcon = (typeof STAT_ICONS)[number]

export type EditionImage = { src: string; alt: string }

/** Parcours dessiné sur le relief, préparé par l'administration à partir du GPX. */
export type EditionTrack = {
  title: string
  relief: string
  size: number[]
  focus: number[]
  stages: {
    from: string
    to: string
    start: number
    distance: number
    highest: number
    path: string
    badge: number[]
    profile: number[]
  }[]
  places: {
    name: string
    kind: 'town' | 'place' | 'summit'
    x: number
    y: number
    dx: number
    dy: number
    anchor: 'start' | 'middle' | 'end'
    at: number[]
  }[]
}

export type EditionBlock = { id: string } & (
  | { type: 'hero'; title: string; text: string; image: EditionImage | null }
  | { type: 'stats'; items: { icon: StatIcon; value: string }[] }
  | { type: 'text'; title: string; text: string }
  | { type: 'gallery'; title: string; images: EditionImage[] }
  | {
      type: 'media'
      title: string
      text: string
      image: EditionImage | null
      side: 'left' | 'right'
    }
  | {
      type: 'cards'
      title: string
      image: EditionImage | null
      items: { title: string; text: string }[]
    }
  | {
      type: 'route'
      title: string
      image: EditionImage | null
      gpx: { src: string; name: string } | null
      track?: EditionTrack | null
    }
)

export type EditionStatus = 'draft' | 'published'

export type EditionInput = {
  year: number
  title: string
  status: EditionStatus
  blocks: EditionBlock[]
}

export class VeloError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number = 400
  ) {
    super(message)
  }
}

// Fichiers envoyés par l'admin, ou fichiers historiques livrés avec le site.
// Toute autre adresse est refusée : pas d'image externe ni de `javascript:`.
const IMAGE_SOURCE = /^(?:\/api\/velo\/media\/[0-9a-f]{40}\.jpg|\/dos\.png|\/trace\.png)$/
const RELIEF_SOURCE = /^(?:\/api\/velo\/media\/[0-9a-f]{40}\.jpg|\/tracks\/bistouclette-2023\.jpg)$/
const GPX_SOURCE = /^(?:\/api\/velo\/media\/[0-9a-f]{40}\.gpx|\/BISTOUCLETTE_2023\.gpx)$/

/** Adresse de la première photo de l'édition, dans l'ordre de la page. */
export function firstImage(blocks: EditionBlock[]): string | null {
  for (const item of blocks) {
    if ('image' in item && item.image) return item.image.src
    if (item.type === 'gallery' && item.images.length > 0) return item.images[0].src
    if (item.type === 'route' && item.track) return item.track.relief
  }
  return null
}

/** Noms des fichiers envoyés par l'admin et utilisés par ces blocs. */
export function mediaNames(blocks: EditionBlock[]): string[] {
  const found = JSON.stringify(blocks).matchAll(/\/api\/velo\/media\/([0-9a-f]{40}\.(?:jpg|gpx))/g)
  return [...new Set([...found].map((match) => match[1]))]
}

type Raw = Record<string, unknown>

const invalid = (message: string) => new VeloError('INVALID_EDITION', message)

function record(value: unknown): Raw {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw invalid('Le contenu de l’édition est illisible.')
  }
  return value as Raw
}

function text(value: unknown, label: string, max: number): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw invalid(`Le champ « ${label} » doit être un texte.`)
  const trimmed = value.trim()
  if (trimmed.length > max) {
    throw invalid(`Le champ « ${label} » ne peut pas dépasser ${max} caractères.`)
  }
  return trimmed
}

function list(value: unknown, label: string, max: number): unknown[] {
  if (!Array.isArray(value)) throw invalid(`La liste « ${label} » est illisible.`)
  if (value.length > max) throw invalid(`« ${label} » est limité à ${max} éléments.`)
  return value
}

function image(value: unknown): EditionImage | null {
  if (value === undefined || value === null) return null
  const raw = record(value)
  const src = String(raw.src ?? '')
  if (!IMAGE_SOURCE.test(src)) throw invalid('Une photo a une adresse invalide.')
  return { src, alt: text(raw.alt, 'description de la photo', LIMITS.short) }
}

function gpx(value: unknown): { src: string; name: string } | null {
  if (value === undefined || value === null) return null
  const raw = record(value)
  const src = String(raw.src ?? '')
  if (!GPX_SOURCE.test(src)) throw invalid('Le fichier GPX a une adresse invalide.')
  return { src, name: text(raw.name, 'nom du fichier GPX', LIMITS.short) || 'parcours.gpx' }
}

function numbers(value: unknown, count: number, max = count): number[] {
  const found = list(value, 'coordonnées du parcours', max)
  if (found.length < count || !found.every((item) => Number.isFinite(item))) {
    throw invalid('Le tracé du parcours est illisible.')
  }
  return found as number[]
}

function track(value: unknown): EditionTrack | null {
  if (value === undefined || value === null) return null
  const raw = record(value)
  const relief = String(raw.relief ?? '')
  if (!RELIEF_SOURCE.test(relief)) throw invalid('La carte du parcours a une adresse invalide.')
  const stages = list(raw.stages, 'étapes', LIMITS.stages).map((item) => {
    const stage = record(item)
    const path = String(stage.path ?? '')
    if (path.length > LIMITS.path || !/^M[-\d.\sML]+$/.test(path)) {
      throw invalid('Le tracé du parcours est illisible.')
    }
    const [start, distance, highest] = numbers([stage.start, stage.distance, stage.highest], 3)
    return {
      from: text(stage.from, 'départ de l’étape', LIMITS.short),
      to: text(stage.to, 'arrivée de l’étape', LIMITS.short),
      start,
      distance,
      highest,
      path,
      badge: numbers(stage.badge, 2),
      profile: numbers(stage.profile, 2, LIMITS.profile),
    }
  })
  if (stages.length === 0) throw invalid('Le parcours n’a aucune étape.')

  return {
    title: text(raw.title, 'titre des étapes', LIMITS.short),
    relief,
    size: numbers(raw.size, 2),
    focus: numbers(raw.focus, 4),
    stages,
    places: list(raw.places, 'lieux de la carte', LIMITS.places).map((item) => {
      const place = record(item)
      const [x, y, dx, dy] = numbers([place.x, place.y, place.dx, place.dy], 4)
      return {
        name: text(place.name, 'nom du lieu', LIMITS.short),
        kind: place.kind === 'town' || place.kind === 'summit' ? place.kind : 'place',
        x,
        y,
        dx,
        dy,
        anchor: place.anchor === 'start' || place.anchor === 'end' ? place.anchor : 'middle',
        at: numbers(place.at, 2),
      }
    }),
  }
}

function block(value: unknown): EditionBlock {
  const raw = record(value)
  const id = String(raw.id ?? '')
  if (!/^[\w-]{1,64}$/.test(id)) throw invalid('Un bloc n’a pas d’identifiant valide.')
  const title = text(raw.title, 'titre', LIMITS.short)

  switch (raw.type) {
    case 'hero':
      return {
        id,
        type: 'hero',
        title,
        text: text(raw.text, 'texte', LIMITS.long),
        image: image(raw.image),
      }
    case 'text':
      return { id, type: 'text', title, text: text(raw.text, 'texte', LIMITS.long) }
    case 'media':
      return {
        id,
        type: 'media',
        title,
        text: text(raw.text, 'texte', LIMITS.long),
        image: image(raw.image),
        side: raw.side === 'right' ? 'right' : 'left',
      }
    case 'gallery':
      return {
        id,
        type: 'gallery',
        title,
        images: list(raw.images, 'photos', LIMITS.items)
          .map(image)
          .filter((item): item is EditionImage => item !== null),
      }
    case 'stats':
      return {
        id,
        type: 'stats',
        items: list(raw.items, 'chiffres clés', LIMITS.items).map((value) => {
          const item = record(value)
          if (!STAT_ICONS.includes(item.icon as StatIcon)) {
            throw invalid('Un chiffre clé a une icône inconnue.')
          }
          return {
            icon: item.icon as StatIcon,
            value: text(item.value, 'chiffre clé', LIMITS.short),
          }
        }),
      }
    case 'cards':
      return {
        id,
        type: 'cards',
        title,
        image: image(raw.image),
        items: list(raw.items, 'cartes', LIMITS.items).map((value) => {
          const item = record(value)
          return {
            title: text(item.title, 'titre de la carte', LIMITS.short),
            text: text(item.text, 'texte de la carte', LIMITS.long),
          }
        }),
      }
    case 'route':
      return {
        id,
        type: 'route',
        title,
        image: image(raw.image),
        gpx: gpx(raw.gpx),
        track: track(raw.track),
      }
    default:
      throw invalid('Un bloc a un type inconnu.')
  }
}

/** Valide une édition reçue de l'admin et la réduit aux seuls champs connus. */
export function parseEdition(value: unknown): EditionInput {
  const raw = record(value)
  const year = Number(raw.year)
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw invalid('L’année doit être comprise entre 1900 et 2100.')
  }

  const title = text(raw.title, 'titre de l’édition', LIMITS.short)
  if (!title) throw invalid('Le titre de l’édition est obligatoire.')

  if (raw.status !== 'draft' && raw.status !== 'published') {
    throw invalid('Le statut de l’édition est inconnu.')
  }

  const blocks = list(raw.blocks, 'blocs', LIMITS.blocks).map(block)
  if (new Set(blocks.map((item) => item.id)).size !== blocks.length) {
    throw invalid('Deux blocs portent le même identifiant.')
  }
  if (raw.status === 'published' && blocks.length === 0) {
    throw invalid('Ajoute au moins un bloc avant de publier.')
  }

  return { year, title, status: raw.status, blocks }
}
