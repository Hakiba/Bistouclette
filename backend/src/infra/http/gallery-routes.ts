import type {
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
  onRequestAsyncHookHandler,
} from 'fastify'
import type { CreateAlbumInput } from 'App/application/use-cases/create-album.use-case'
import type { UpdateAlbumInput } from 'App/application/use-cases/update-album.use-case'
import { GalleryError, detectImageType } from 'App/domain/gallery/gallery-rules'
import { MAX_MEDIA_BYTES } from 'App/drivers/velo/media-storage'
import type { AuthUser } from 'App/infra/auth'
import type { GalleryUseCases } from 'App/infra/composition/gallery-use-cases'
import {
  serializeAlbum,
  serializeAlbumSummary,
  serializeAlbumWithPhotos,
  serializePhoto,
} from 'App/infra/http/gallery-payload'

/** Fournit les cas d'usage à la demande : les tests y branchent des fakes, sans base ni disque. */
export type GalleryUseCasesProvider = () => Promise<GalleryUseCases>

/** Gardes d'accès fournies par l'appelant : les tests y branchent de fausses gardes, sans base. */
export type GalleryGuards = { requireAdmin: onRequestAsyncHookHandler }

export type RequestWithUser = FastifyRequest & { user?: AuthUser }

/** Traduit une erreur en réponse `{ message, code }` ; les erreurs inattendues ne fuient pas. */
export function sendGalleryError(reply: FastifyReply, cause: unknown) {
  if (cause instanceof GalleryError) {
    return reply.code(cause.status).send({ message: cause.message, code: cause.code })
  }
  // Erreurs levées par Fastify avant la route : corps trop gros, JSON ou type refusé.
  const status = (cause as { statusCode?: number } | null)?.statusCode
  if (status === 413) {
    return reply
      .code(413)
      .send({ message: 'Ce fichier est trop lourd (10 Mo maximum).', code: 'FILE_TOO_LARGE' })
  }
  if (status && status < 500) {
    return reply.code(status).send({ message: 'Requête invalide.', code: 'INVALID_REQUEST' })
  }
  console.error(cause)
  return reply.code(500).send({
    message: "Une erreur est survenue, l'opération n'a pas été enregistrée.",
    code: 'INTERNAL_ERROR',
  })
}

export async function registerGalleryRoutes(
  parent: FastifyInstance,
  useCases: GalleryUseCasesProvider,
  guards: GalleryGuards
) {
  // Portée isolée : l'erreur et le corps binaire ne concernent que ces routes.
  await parent.register(async (app) => {
    app.setErrorHandler((cause, _request, reply) => sendGalleryError(reply, cause))
    app.addContentTypeParser(
      ['image/jpeg', 'image/png', 'image/webp'],
      { parseAs: 'buffer' },
      (_request, content, done) => done(null, content)
    )

    app.get('/api/gallery/files/:name', async (request, reply) => {
      try {
        const { name } = request.params as { name: string }
        const content = await (await useCases()).storage.read(name)
        const type = content && detectImageType(content)
        if (!type) {
          throw new GalleryError('PHOTO_NOT_FOUND', 'Cette photo est introuvable.', 404)
        }
        // Un nom de fichier ne change jamais de contenu : le cache peut être très long.
        return reply
          .header('Cache-Control', 'public, max-age=31536000, immutable')
          .header('X-Content-Type-Options', 'nosniff')
          .type(type === 'jpg' ? 'image/jpeg' : `image/${type}`)
          .send(content)
      } catch (cause) {
        return sendGalleryError(reply, cause)
      }
    })

    app.get('/api/gallery/:section', async (request, reply) => {
      try {
        const { section } = request.params as { section: string }
        const gallery = await useCases()
        const albums = await gallery.listAlbums.execute(section)
        return reply.code(200).send({ albums: albums.map(serializeAlbumSummary) })
      } catch (cause) {
        return sendGalleryError(reply, cause)
      }
    })

    app.get('/api/gallery/albums/:id', async (request, reply) => {
      try {
        const { id } = request.params as { id: string }
        const gallery = await useCases()
        const album = await gallery.getAlbum.execute(id)
        return reply.code(200).send({ album: serializeAlbumWithPhotos(album) })
      } catch (cause) {
        return sendGalleryError(reply, cause)
      }
    })

    app.post(
      '/api/admin/gallery/albums',
      { onRequest: guards.requireAdmin },
      async (request, reply) => {
        try {
          const { section, title, matchId } = (request.body ?? {}) as Partial<CreateAlbumInput>
          const gallery = await useCases()
          const album = await gallery.createAlbum.execute({ section, title, matchId })
          return reply.code(201).send({ message: 'Album créé.', album: serializeAlbum(album) })
        } catch (cause) {
          return sendGalleryError(reply, cause)
        }
      }
    )

    app.put(
      '/api/admin/gallery/albums/:id',
      { onRequest: guards.requireAdmin },
      async (request, reply) => {
        try {
          const { id } = request.params as { id: string }
          const changes = (request.body ?? {}) as UpdateAlbumInput
          const gallery = await useCases()
          const album = await gallery.updateAlbum.execute(id, changes)
          return reply
            .code(200)
            .send({ message: 'Album mis à jour.', album: serializeAlbum(album) })
        } catch (cause) {
          return sendGalleryError(reply, cause)
        }
      }
    )

    app.delete(
      '/api/admin/gallery/albums/:id',
      { onRequest: guards.requireAdmin },
      async (request, reply) => {
        try {
          const { id } = request.params as { id: string }
          const gallery = await useCases()
          await gallery.deleteAlbum.execute(id)
          return reply.code(200).send({ message: 'Album supprimé.' })
        } catch (cause) {
          return sendGalleryError(reply, cause)
        }
      }
    )

    app.post(
      '/api/admin/gallery/albums/:id/photos',
      // onRequest : un visiteur est refusé avant que la photo soit lue en mémoire.
      { onRequest: guards.requireAdmin, bodyLimit: MAX_MEDIA_BYTES },
      async (request: RequestWithUser, reply) => {
        try {
          const { id } = request.params as { id: string }
          if (!request.user) {
            return reply
              .code(401)
              .send({ message: 'Authentification requise.', code: 'NOT_AUTHENTICATED' })
          }
          if (!Buffer.isBuffer(request.body)) {
            return reply.code(400).send({ message: 'Aucun fichier reçu.', code: 'FILE_REQUIRED' })
          }
          const gallery = await useCases()
          const photo = await gallery.addPhoto.execute({
            albumId: id,
            content: request.body,
            uploadedBy: request.user.id,
          })
          return reply.code(201).send({ message: 'Photo ajoutée.', photo: serializePhoto(photo) })
        } catch (cause) {
          return sendGalleryError(reply, cause)
        }
      }
    )

    app.delete(
      '/api/admin/gallery/photos/:id',
      { onRequest: guards.requireAdmin },
      async (request, reply) => {
        try {
          const { id } = request.params as { id: string }
          const gallery = await useCases()
          await gallery.deletePhoto.execute(id)
          return reply.code(200).send({ message: 'Photo supprimée.' })
        } catch (cause) {
          return sendGalleryError(reply, cause)
        }
      }
    )
  })
}
