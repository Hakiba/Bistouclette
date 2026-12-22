import assert from 'node:assert/strict'
import test from 'node:test'
import { firstImage, mediaNames, parseEdition } from '../../src/domain/velo/edition'
import { EDITION_2023 } from '../../src/domain/velo/edition-2023'

const edition = (blocks: unknown[], status = 'draft') => ({
  year: 2026,
  title: 'Édition',
  status,
  blocks,
})
const gallery = (src: string) => ({ id: 'a', type: 'gallery', title: '', images: [{ src }] })

test('l’édition 2023 reprise au démarrage respecte le format', () => {
  assert.deepEqual(parseEdition(EDITION_2023), EDITION_2023)
})

test('les champs inconnus ne sont pas conservés', () => {
  const parsed = parseEdition(
    edition([{ id: 'a', type: 'text', title: ' Col ', text: 'x', html: '<b>' }])
  )
  assert.deepEqual(parsed.blocks, [{ id: 'a', type: 'text', title: 'Col', text: 'x' }])
})

test('seules les photos envoyées ou livrées avec le site sont acceptées', () => {
  const uploaded = `/api/velo/media/${'a'.repeat(40)}.jpg`
  assert.equal(parseEdition(edition([gallery(uploaded)])).blocks.length, 1)
  for (const src of ['https://exemple.fr/a.jpg', 'javascript:alert(1)', '/api/logout', '']) {
    assert.throws(() => parseEdition(edition([gallery(src)])), /adresse invalide/)
  }
})

test('une édition invalide est refusée', () => {
  const block = { id: 'a', type: 'text', title: '', text: '' }
  assert.throws(() => parseEdition(null), /illisible/)
  assert.throws(() => parseEdition({ ...edition([]), year: 'abc' }), /année/)
  assert.throws(() => parseEdition({ ...edition([]), title: ' ' }), /obligatoire/)
  assert.throws(() => parseEdition(edition([{ ...block, type: 'video' }])), /type inconnu/)
  assert.throws(() => parseEdition(edition([block, block])), /même identifiant/)
})

test('un brouillon peut être vide, pas une édition publiée', () => {
  assert.equal(parseEdition(edition([])).blocks.length, 0)
  assert.throws(() => parseEdition(edition([], 'published')), /au moins un bloc/)
})

test('seuls les fichiers envoyés sont candidats à la suppression', () => {
  const name = `${'a'.repeat(40)}.jpg`
  const { blocks } = parseEdition(
    edition([
      gallery(`/api/velo/media/${name}`),
      { ...gallery(`/api/velo/media/${name}`), id: 'b' },
      { ...gallery('/dos.png'), id: 'c' },
    ])
  )
  assert.deepEqual(mediaNames(blocks), [name])
})

test('la couverture est la première photo dans l’ordre de la page', () => {
  assert.equal(firstImage(EDITION_2023.blocks), '/trace.png')
  assert.equal(firstImage([...EDITION_2023.blocks].reverse()), '/dos.png')
  assert.equal(firstImage([]), null)
})

test('une section de cartes peut porter une photo, facultative', () => {
  const cards = { id: 'a', type: 'cards', title: '', items: [{ title: 'Col', text: '' }] }
  const [without] = parseEdition(edition([cards])).blocks
  assert.equal('image' in without && without.image, null)
  const [withPhoto] = parseEdition(edition([{ ...cards, image: { src: '/dos.png' } }])).blocks
  assert.deepEqual('image' in withPhoto && withPhoto.image, { src: '/dos.png', alt: '' })
})

const track = {
  title: 'Deux étapes',
  relief: `/api/velo/media/${'b'.repeat(40)}.jpg`,
  size: [1880, 1160],
  focus: [100, 0, 983, 1160],
  stages: [
    {
      from: 'A',
      to: 'B',
      start: 0,
      distance: 12,
      highest: 800,
      path: 'M1 2L3 4M5 6L7 8',
      badge: [3, 4],
      profile: [400, 800],
    },
  ],
  places: [
    { name: 'A', kind: 'town', x: 1, y: 2, dx: 0, dy: -20, anchor: 'end', at: [45.7, 3.08] },
  ],
}
const route = (changes = {}) => ({
  id: 'r',
  type: 'route',
  title: '',
  track: { ...track, ...changes },
})

test('la carte d’un parcours est conservée, et son relief compte comme fichier utilisé', () => {
  const { blocks } = parseEdition(edition([route()]))
  assert.deepEqual('track' in blocks[0] && blocks[0].track, track)
  assert.deepEqual(mediaNames(blocks), [`${'b'.repeat(40)}.jpg`])
  assert.equal(firstImage(blocks), track.relief)
})

test('une carte de parcours illisible est refusée', () => {
  const stage = track.stages[0]
  assert.throws(() => parseEdition(edition([route({ relief: 'https://exemple.fr/a.jpg' })])))
  assert.throws(() => parseEdition(edition([route({ stages: [] })])), /aucune étape/)
  assert.throws(() => parseEdition(edition([route({ stages: [{ ...stage, path: 'url(#a)' }] })])))
  assert.throws(() => parseEdition(edition([route({ stages: [{ ...stage, distance: null }] })])))
  assert.throws(() => parseEdition(edition([route({ size: [1, 'x'] })])), /illisible/)
})
