import { useCallback, useState } from "react";
import styled from "styled-components";
import { errorMessage } from "../../lib/api";
import { galleryApi } from "../../lib/gallery";
import { useResource } from "../../lib/useResource";
import { mediaUrl } from "../../lib/velo";
import { Confirm, FileDrop, IconButton, Loader, Message, Photo, TextLink, color, desktop, radius } from "../ds";

const Grid = styled.ul`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    border: 1px solid ${color.border};
    border-radius: ${radius.sm};
    background: ${color.surface};
    overflow: hidden;
  }

  img {
    height: auto;
    aspect-ratio: 4 / 3;
  }

  li > div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 46px;
    padding-left: 10px;
    font-size: 16px;
    font-weight: 600;
  }

  ${desktop} {
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  }
`;

interface AlbumPhotosProps {
  /** `null` tant que l'album n'existe pas ; `create` le fabrique au premier envoi. */
  id: number | null;
  create?: () => Promise<number>;
  /** Appelé quand le nombre de photos ou la couverture change. */
  onChange: () => void | Promise<void>;
}

/** Photos d'un album : envoi, choix de la couverture et suppression. */
export function AlbumPhotos({ id, create, onChange }: AlbumPhotosProps) {
  const load = useCallback(() => galleryApi.album(id ?? 0).then((result) => result.album), [id]);
  const { data: album, error: loadError, reload } = useResource(id === null ? null : load);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);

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
    await Promise.all([reload(), onChange()]);
    setBusy(false);
    setProgress(null);
    return done;
  };

  const addPhotos = (files: File[]) =>
    run(async () => {
      const target = id ?? (await create?.());
      if (!target) return;
      for (let index = 0; index < files.length; index++) {
        setProgress(`Envoi de la photo ${index + 1} sur ${files.length}…`);
        await galleryApi.uploadPhoto(target, files[index]);
      }
    });

  return (
    <>
      <FileDrop
        label='Ajouter des photos'
        hint='Plusieurs à la fois, depuis le téléphone ou en les glissant ici'
        accept='image/*'
        multiple
        disabled={busy}
        onFiles={(files) => void addPhotos(files)}
      />
      {progress && <Loader>{progress}</Loader>}
      {(error || loadError) && removing === null && <Message tone='error'>{error ?? loadError}</Message>}
      {id !== null && !album && !loadError && <Loader>Chargement des photos…</Loader>}
      {album && album.photos.length > 0 && (
        <Grid>
          {album.photos.map((photo, index) => (
            <li key={photo.id}>
              <Photo src={mediaUrl(photo.url)} alt={photo.caption || `Photo ${index + 1}`} loading='lazy' />
              <div>
                {album.coverPhotoId === photo.id ? (
                  <span>Couverture</span>
                ) : (
                  <TextLink
                    as='button'
                    type='button'
                    disabled={busy}
                    aria-label={`Choisir la photo ${index + 1} comme couverture`}
                    onClick={() => run(() => galleryApi.updateAlbum(album.id, { coverPhotoId: photo.id }))}
                  >
                    Couverture
                  </TextLink>
                )}
                <IconButton
                  type='button'
                  disabled={busy}
                  aria-label={`Supprimer la photo ${index + 1}`}
                  onClick={() => setRemoving(photo.id)}
                >
                  ✕
                </IconButton>
              </div>
            </li>
          ))}
        </Grid>
      )}
      {removing !== null && (
        <Confirm
          title='Supprimer cette photo ?'
          message='Elle disparaîtra du site pour tout le monde. On ne peut pas revenir en arrière.'
          confirmLabel='Supprimer'
          busy={busy}
          error={error}
          onConfirm={async () => {
            if (await run(() => galleryApi.deletePhoto(removing))) setRemoving(null);
          }}
          onCancel={() => {
            setError(null);
            setRemoving(null);
          }}
        />
      )}
    </>
  );
}
