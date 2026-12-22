import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { readMedia, saveMedia } from '../../src/drivers/velo/media-storage'

test('stockage des fichiers envoyés', async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'bistouclette-'))
  process.env.UPLOADS_DIR = directory
  context.after(async () => {
    delete process.env.UPLOADS_DIR
    await rm(directory, { recursive: true })
  })
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])

  await context.test('le même fichier n’est stocké qu’une fois et se relit', async () => {
    const src = await saveMedia(jpeg)
    assert.equal(await saveMedia(jpeg), src)
    assert.equal((await readdir(directory)).length, 1)
    const media = await readMedia(src.split('/').pop()!)
    assert.deepEqual(media.content, jpeg)
    assert.equal(media.type, 'image/jpeg')
  })

  await context.test('un GPX est reconnu, le HTML et le SVG sont refusés', async () => {
    const src = await saveMedia(Buffer.from('<?xml version="1.0"?>\n<gpx version="1.1"></gpx>'))
    assert.match(src, /\.gpx$/)
    await assert.rejects(saveMedia(Buffer.from('<html><script></script>')), /acceptés/)
    await assert.rejects(saveMedia(Buffer.from('<?xml version="1.0"?><svg/>')), /acceptés/)
  })

  await context.test('un nom inconnu ou piégé est introuvable', async () => {
    await assert.rejects(readMedia('../../.env'), /introuvable/)
    await assert.rejects(readMedia(`${'a'.repeat(40)}.jpg`), /introuvable/)
  })
})
