import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import Fastify from 'fastify'
import { MAX_MEDIA_BYTES } from '../../src/drivers/velo/media-storage'
import { registerVeloRoutes } from '../../src/infra/http/velo-routes'

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])

test('routes des fichiers vélo', async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'bistouclette-'))
  process.env.UPLOAD_DIR = directory
  const app = Fastify()
  // Même contrat que requireAdmin et error de routes.ts, sans base de données.
  await registerVeloRoutes(app, {
    requireAdmin: async (request, reply) => {
      if (request.headers.authorization !== 'Bearer admin') {
        return reply.code(request.headers.authorization ? 403 : 401).send({ message: 'Refusé' })
      }
    },
    sendError: (reply, cause) =>
      reply.code((cause as { status?: number }).status ?? 500).send({ message: String(cause) }),
  })
  context.after(async () => {
    await app.close()
    delete process.env.UPLOAD_DIR
    await rm(directory, { recursive: true })
  })
  const send = (payload: Buffer, authorization?: string, type = 'image/jpeg') =>
    app.inject({
      method: 'POST',
      url: '/api/admin/velo/media',
      payload,
      headers: { 'content-type': type, ...(authorization ? { authorization } : {}) },
    })

  await context.test('un visiteur ou un joueur ne peut rien envoyer', async () => {
    assert.equal((await send(JPEG)).statusCode, 401)
    assert.equal((await send(JPEG, 'Bearer player')).statusCode, 403)
    assert.deepEqual(await readdir(directory), [])
  })

  await context.test('un fichier invalide ou trop lourd est refusé', async () => {
    assert.equal((await send(Buffer.from('<svg/>'), 'Bearer admin')).statusCode, 415)
    assert.equal((await send(JPEG, 'Bearer admin', 'text/html')).statusCode, 415)
    const heavy = Buffer.alloc(MAX_MEDIA_BYTES + 1)
    assert.equal((await send(heavy, 'Bearer admin')).statusCode, 413)
    assert.deepEqual(await readdir(directory), [])
  })

  await context.test('une photo envoyée est servie à tous avec un cache long', async () => {
    const uploaded = await send(JPEG, 'Bearer admin')
    assert.equal(uploaded.statusCode, 201)
    const photo = await app.inject(uploaded.json().src)
    assert.equal(photo.statusCode, 200)
    assert.deepEqual(photo.rawPayload, JPEG)
    assert.equal(photo.headers['content-type'], 'image/jpeg')
    assert.equal(photo.headers['x-content-type-options'], 'nosniff')
    assert.match(String(photo.headers['cache-control']), /immutable/)
  })

  await context.test('on ne sort pas du dossier d’envoi', async () => {
    for (const path of ['..%2F..%2Fpackage.json', '..%2F.env', 'inconnu.jpg']) {
      assert.equal((await app.inject(`/api/velo/media/${path}`)).statusCode, 404)
    }
  })
})
