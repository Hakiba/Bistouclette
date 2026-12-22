import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { parseEdition, VeloError } from 'App/domain/velo/edition'
import * as Editions from 'App/drivers/velo/edition-repository'
import { MAX_MEDIA_BYTES, readMedia, saveMedia } from 'App/drivers/velo/media-storage'

type Guards = {
  requireAdmin: (request: FastifyRequest, reply: FastifyReply) => Promise<unknown>
  sendError: (reply: FastifyReply, cause: unknown) => FastifyReply
}

function editionId(request: FastifyRequest): number {
  const id = Number((request.params as { id: string }).id)
  if (!Number.isInteger(id) || id <= 0) {
    throw new VeloError('EDITION_NOT_FOUND', 'Cette édition est introuvable.', 404)
  }
  return id
}

export async function registerVeloRoutes(
  parent: FastifyInstance,
  { requireAdmin, sendError }: Guards
) {
  // Portée isolée : l'erreur et le corps binaire ne concernent que ces routes.
  await parent.register(async (app) => {
    app.setErrorHandler((cause, _request, reply) => {
      // Erreurs de Fastify (corps trop gros, JSON invalide) : statut conservé.
      const status = (cause as { statusCode?: number }).statusCode
      if (status === 413) {
        return reply
          .code(413)
          .send({ message: 'Ce fichier est trop lourd (10 Mo maximum).', code: 'TOO_LARGE' })
      }
      if (status && status < 500) {
        return reply.code(status).send({ message: 'Requête invalide.', code: 'INVALID_REQUEST' })
      }
      return sendError(reply, cause)
    })
    app.addContentTypeParser(
      ['image/jpeg', 'application/gpx+xml'],
      { parseAs: 'buffer' },
      (_request, content, done) => done(null, content)
    )

    app.get('/api/velo', async (request) => {
      const editions = await Editions.listEditions(true)
      const wanted = (request.query as { edition?: string }).edition
      const target = wanted
        ? editions.find((edition) => String(edition.year) === wanted)
        : editions[0]
      if (wanted && !target) {
        throw new VeloError('EDITION_NOT_FOUND', 'Cette édition est introuvable.', 404)
      }
      return {
        edition: target ? await Editions.findEdition(target.id) : null,
        editions: editions.map(({ year, title }) => ({ year, title })),
      }
    })

    app.get('/api/velo/media/:name', async (request, reply) => {
      const { content, type } = await readMedia((request.params as { name: string }).name)
      return reply
        .header('Cache-Control', 'public, max-age=31536000, immutable')
        .header('X-Content-Type-Options', 'nosniff')
        .type(type)
        .send(content)
    })

    // onRequest : un visiteur est refusé avant que le corps soit lu en mémoire.
    const admin = { onRequest: requireAdmin }

    app.get('/api/admin/velo/editions', admin, async () => ({
      editions: await Editions.listEditions(false),
    }))
    app.get('/api/admin/velo/editions/:id', admin, async (request) => ({
      edition: await Editions.findEdition(editionId(request)),
    }))
    app.post('/api/admin/velo/editions', admin, async (request, reply) => {
      const edition = await Editions.createEdition(parseEdition(request.body))
      return reply.code(201).send({ message: `Édition ${edition.year} créée.`, edition })
    })
    app.post('/api/admin/velo/restore-2023', admin, async () => {
      const edition = await Editions.restoreEdition2023()
      return { message: 'Édition 2023 d’origine rétablie et publiée.', edition }
    })
    app.put('/api/admin/velo/editions/:id', admin, async (request) => {
      const edition = await Editions.updateEdition(editionId(request), parseEdition(request.body))
      return { message: `Édition ${edition.year} enregistrée.`, edition }
    })
    app.delete('/api/admin/velo/editions/:id', admin, async (request) => {
      const edition = await Editions.deleteEdition(editionId(request))
      return { message: `Édition ${edition.year} supprimée.` }
    })
    app.post(
      '/api/admin/velo/media',
      { ...admin, bodyLimit: MAX_MEDIA_BYTES },
      async (request, reply) => {
        if (!Buffer.isBuffer(request.body)) {
          throw new VeloError('INVALID_MEDIA', 'Aucun fichier reçu.', 415)
        }
        return reply.code(201).send({ src: await saveMedia(request.body) })
      }
    )
  })
}
