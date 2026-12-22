import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../../lib/api";
import { galleryApi, type AlbumWithPhotos } from "../../lib/gallery";
import { useSession } from "../../lib/session";
import { useResource } from "../../lib/useResource";
import { mediaUrl } from "../../lib/velo";
import { Button, Confirm, Field, Loader, Message, Row, Stack, Text, TextLink } from "../ds";
import { InlineForm } from "./AlbumGrid";
import { PhotoGrid } from "./PhotoGrid";

type Removal = { kind: "album" } | { kind: "photo"; id: number };

/** Outils d'un administrateur : renommer, ajouter des photos, choisir la couverture, supprimer. */
function useAlbumTools(album: AlbumWithPhotos | null, reload: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** Renvoie `true` si l'action a réussi. */
  const run = async (action: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    let done = true;

    try {
      await action();
    } catch (cause) {
      setError(errorMessage(cause));
      done = false;
    }

    // Relu même après un échec : une partie des photos a pu être envoyée.
    await reload();
    setBusy(false);
    setProgress(null);
    return done;
  };

  const addPhotos = (files: File[]) =>
    run(async () => {
      for (let index = 0; album && index < files.length; index++) {
        setProgress(`Envoi de la photo ${index + 1} sur ${files.length}…`);
        await galleryApi.uploadPhoto(album.id, files[index]);
      }
    });

  return { busy, progress, error, setError, setBusy, run, addPhotos };
}

interface AlbumViewProps {
  id: number;
  onTitle?: (title: string) => void;
  onDeleted: () => void;
}

/** Photos d'un album, visibles par tous et gérées sur place par les administrateurs. */
export function AlbumView({ id, onTitle, onDeleted }: AlbumViewProps) {
  const load = useCallback(() => galleryApi.album(id).then((result) => result.album), [id]);
  const { data: album, error: loadError, reload } = useResource(load);
  const { isAdmin } = useSession();
  const tools = useAlbumTools(album, reload);
  const [title, setTitle] = useState("");
  const [removal, setRemoval] = useState<Removal | null>(null);

  useEffect(() => {
    if (album) {
      setTitle(album.title);
      onTitle?.(album.title);
    }
  }, [album, onTitle]);

  if (!album) {
    return loadError ? <Message tone='error'>{loadError}</Message> : <Loader>Chargement des photos…</Loader>;
  }

  const confirmRemoval = async () => {
    if (removal?.kind === "photo") {
      if (await tools.run(() => galleryApi.deletePhoto(removal.id))) setRemoval(null);
      return;
    }

    tools.setBusy(true);
    tools.setError(null);

    try {
      await galleryApi.deleteAlbum(id);
      onDeleted();
    } catch (cause) {
      tools.setError(errorMessage(cause));
      tools.setBusy(false);
    }
  };

  return (
    <Stack $gap={5}>
      {isAdmin && (
        <>
          <InlineForm
            label='Titre de l’album'
            submitLabel='Renommer'
            value={title}
            onChange={setTitle}
            disabled={tools.busy || title.trim() === album.title}
            onSubmit={() => tools.run(() => galleryApi.updateAlbum(id, { title }))}
          />
          <div style={{ maxWidth: 640 }}>
            <Field
              label='Ajouter des photos'
              type='file'
              accept='image/*'
              multiple
              disabled={tools.busy}
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                if (files.length > 0) void tools.addPhotos(files);
              }}
            />
          </div>
        </>
      )}
      {tools.progress && <Loader>{tools.progress}</Loader>}
      {(tools.error || loadError) && !removal && <Message tone='error'>{tools.error ?? loadError}</Message>}

      {album.photos.length === 0 ? (
        <Text>Pas encore de photo dans cet album.</Text>
      ) : (
        <PhotoGrid
          lead={!isAdmin && album.photos.length > 4}
          images={album.photos.map((photo, index) => ({
            src: mediaUrl(photo.url),
            alt: photo.caption || `${album.title}, photo ${index + 1}`,
          }))}
          actions={
            isAdmin
              ? (index) => {
                  const photo = album.photos[index];
                  const isCover = album.coverPhotoId === photo.id;

                  return (
                    <Row $between $gap={2}>
                      <TextLink
                        as='button'
                        type='button'
                        disabled={tools.busy || isCover}
                        aria-label={`Choisir la photo ${index + 1} comme couverture`}
                        onClick={() => tools.run(() => galleryApi.updateAlbum(id, { coverPhotoId: photo.id }))}
                      >
                        {isCover ? "Couverture actuelle" : "En couverture"}
                      </TextLink>
                      <TextLink
                        as='button'
                        type='button'
                        disabled={tools.busy}
                        aria-label={`Supprimer la photo ${index + 1}`}
                        onClick={() => setRemoval({ kind: "photo", id: photo.id })}
                      >
                        Supprimer
                      </TextLink>
                    </Row>
                  );
                }
              : undefined
          }
        />
      )}

      {isAdmin && (
        <div>
          <Button type='button' $variant='danger' disabled={tools.busy} onClick={() => setRemoval({ kind: "album" })}>
            Supprimer l’album
          </Button>
        </div>
      )}

      {removal && (
        <Confirm
          title={removal.kind === "photo" ? "Supprimer cette photo ?" : "Supprimer cet album ?"}
          message={
            removal.kind === "photo"
              ? "Elle disparaîtra du site pour tout le monde. On ne peut pas revenir en arrière."
              : "L’album et toutes ses photos disparaîtront du site. On ne peut pas revenir en arrière."
          }
          confirmLabel='Supprimer'
          busy={tools.busy}
          error={tools.error}
          onConfirm={confirmRemoval}
          onCancel={() => {
            tools.setError(null);
            setRemoval(null);
          }}
        />
      )}
    </Stack>
  );
}
