import { useCallback, useEffect, useState, type FormEvent } from "react";
import styled from "styled-components";
import { errorMessage } from "../lib/api";
import { AlbumSummary, AlbumWithPhotos, GallerySection, galleryApi } from "../lib/gallery";
import { mediaUrl } from "../lib/velo";
import UserCookie from "../utils/UserCookie";
import ConfirmDialog from "./ConfirmDialog";
import Lightbox from "./Lightbox";
import {
  Banner,
  Button,
  ButtonRow,
  EmptyState,
  Field,
  Input,
  Panel,
  PanelHeader,
  Spinner,
  shrinkable,
  theme,
} from "./ui";

const Stack = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
`;

const InlineForm = styled.form`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 10px;

  > label {
    flex: 1 1 240px;
    min-width: 0;
  }
`;

const Grid = styled.div<{ $min: string }>`
  display: grid;
  /* auto-fill : deux photos restent côte à côte au lieu de s'écarter. */
  grid-template-columns: repeat(auto-fill, minmax(min(${({ $min }) => $min}, 100%), 1fr));
  gap: 14px;
`;

const AlbumCard = styled.button`
  display: grid;
  gap: 8px;
  align-content: start;
  padding: 0 0 12px;
  border: 1px solid ${theme.border};
  border-radius: 18px;
  overflow: hidden;
  background: ${theme.surfaceSoft};
  color: ${theme.ink};
  text-align: left;
  cursor: pointer;
  ${shrinkable};

  img,
  .placeholder {
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    object-fit: cover;
    background: ${theme.border};
  }

  strong,
  span {
    padding: 0 12px;
  }

  span {
    color: ${theme.inkSoft};
    font-size: 0.9rem;
  }
`;

const PhotoItem = styled.div`
  display: grid;
  gap: 8px;
  align-content: start;
  min-width: 0;
`;

const PhotoThumb = styled.button`
  padding: 0;
  border: 0;
  border-radius: 14px;
  overflow: hidden;
  background: ${theme.border};
  cursor: zoom-in;

  &:focus-visible {
    outline: 3px solid ${theme.primary};
    outline-offset: 2px;
  }

  img {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
  }
`;

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

/* Photos servies par l'API : next/image n'optimiserait rien (unoptimized). */
/* eslint-disable @next/next/no-img-element */

type Confirmation = { kind: "album" } | { kind: "photo"; id: number } | null;

function AlbumView({ id, isAdmin, onBack }: { id: number; isAdmin: boolean; onBack: () => void }) {
  const [album, setAlbum] = useState<AlbumWithPhotos | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation>(null);
  const [opened, setOpened] = useState<number | null>(null);
  const closeLightbox = useCallback(() => setOpened(null), []);

  const load = useCallback(async () => {
    const result = await galleryApi.album(id);
    setAlbum(result.album);
    setTitle(result.album.title);
  }, [id]);

  useEffect(() => {
    load().catch((cause) => setError(errorMessage(cause)));
  }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);

    try {
      await action();
    } catch (cause) {
      setError(errorMessage(cause));
    }

    // Rechargé même après un échec : une partie des photos a pu être envoyée.
    try {
      await load();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
      setProgress(null);
      setConfirmation(null);
    }
  };

  const addPhotos = (files: File[]) =>
    run(async () => {
      for (let index = 0; index < files.length; index++) {
        setProgress(`Envoi ${index + 1}/${files.length}…`);
        await galleryApi.uploadPhoto(id, files[index]);
      }
    });

  const removeAlbum = async () => {
    setBusy(true);

    try {
      await galleryApi.deleteAlbum(id);
      onBack();
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
      setConfirmation(null);
    }
  };

  const photos = album?.photos ?? [];
  const alt = (index: number) => `Photo ${index + 1} de l’album ${album?.title ?? ""}`;

  return (
    <Panel>
      <PanelHeader>
        <h2>{album?.title ?? "Album"}</h2>
        {album && <span>{plural(photos.length, "photo")}</span>}
      </PanelHeader>

      <Stack>
        <ButtonRow>
          <Button type='button' $small $variant='secondary' disabled={busy} onClick={onBack}>
            ← Tous les albums
          </Button>
          {isAdmin && album && (
            <Button
              type='button'
              $small
              $variant='danger'
              disabled={busy}
              onClick={() => setConfirmation({ kind: "album" })}
            >
              Supprimer l’album
            </Button>
          )}
        </ButtonRow>

        {error && (
          <Banner $tone='danger' role='alert'>
            {error}
          </Banner>
        )}

        {isAdmin && album && (
          <>
            <InlineForm
              onSubmit={(event) => {
                event.preventDefault();
                run(() => galleryApi.updateAlbum(id, { title }));
              }}
            >
              <Field>
                Titre de l’album
                <Input value={title} maxLength={255} required onChange={(event) => setTitle(event.target.value)} />
              </Field>
              <Button type='submit' $variant='secondary' disabled={busy || title.trim() === album.title}>
                Renommer
              </Button>
            </InlineForm>
            <Field>
              Ajouter des photos
              <Input
                type='file'
                accept='image/*'
                multiple
                disabled={busy}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  if (files.length > 0) {
                    addPhotos(files);
                  }
                }}
              />
            </Field>
          </>
        )}

        {progress && (
          <ButtonRow role='status'>
            <Spinner aria-hidden='true' />
            <span>{progress}</span>
          </ButtonRow>
        )}

        {!album && !error && <Spinner role='status' aria-label='Chargement de l’album' />}
        {album && photos.length === 0 && <EmptyState>Aucune photo dans cet album pour le moment.</EmptyState>}

        <Grid $min='200px'>
          {photos.map((photo, index) => (
            <PhotoItem key={photo.id}>
              <PhotoThumb type='button' aria-label={`Agrandir la photo ${index + 1}`} onClick={() => setOpened(index)}>
                <img src={mediaUrl(photo.url)} alt={alt(index)} loading='lazy' />
              </PhotoThumb>
              {isAdmin && (
                <ButtonRow>
                  <Button
                    type='button'
                    $small
                    $variant='secondary'
                    disabled={busy || album?.coverPhotoId === photo.id}
                    aria-label={`Choisir la photo ${index + 1} comme couverture`}
                    onClick={() => run(() => galleryApi.updateAlbum(id, { coverPhotoId: photo.id }))}
                  >
                    {album?.coverPhotoId === photo.id ? "Couverture ✓" : "Couverture"}
                  </Button>
                  <Button
                    type='button'
                    $small
                    $variant='danger'
                    disabled={busy}
                    aria-label={`Supprimer la photo ${index + 1}`}
                    onClick={() => setConfirmation({ kind: "photo", id: photo.id })}
                  >
                    Supprimer
                  </Button>
                </ButtonRow>
              )}
            </PhotoItem>
          ))}
        </Grid>
      </Stack>

      {opened !== null && photos[opened] && (
        <Lightbox
          images={photos.map((photo, index) => ({ src: mediaUrl(photo.url), alt: alt(index) }))}
          index={opened}
          onChange={setOpened}
          onClose={closeLightbox}
        />
      )}

      <ConfirmDialog
        open={confirmation !== null}
        title={confirmation?.kind === "photo" ? "Supprimer cette photo ?" : "Supprimer cet album ?"}
        message={
          confirmation?.kind === "photo"
            ? "La photo sera supprimée du serveur. Cette action est définitive."
            : "L’album et toutes ses photos seront supprimés. Cette action est définitive."
        }
        confirmLabel='Supprimer'
        busy={busy}
        onConfirm={() =>
          confirmation?.kind === "photo" ? run(() => galleryApi.deletePhoto(confirmation.id)) : removeAlbum()
        }
        onCancel={() => setConfirmation(null)}
      />
    </Panel>
  );
}

/** Albums photo d'une section : consultables par tous, gérés sur place par les admins. */
export default function Gallery({ section }: { section: GallerySection }) {
  const [albums, setAlbums] = useState<AlbumSummary[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Ne sert qu'à montrer les boutons : les droits sont vérifiés par le serveur.
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    setIsAdmin(UserCookie.get()?.role === "admin");
  }, []);

  useEffect(() => {
    // Rechargé au retour d'un album : titre, couverture et nombre ont pu changer.
    if (selected !== null) {
      return;
    }

    let current = true;
    setError(null);
    galleryApi
      .albums(section)
      .then((result) => current && setAlbums(result.albums))
      .catch((cause) => current && setError(errorMessage(cause)));

    return () => {
      current = false;
    };
  }, [section, selected]);

  const createAlbum = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const { album } = await galleryApi.createAlbum({ section, title });
      setTitle("");
      // On ouvre l'album créé : la suite logique est d'y ajouter des photos.
      setSelected(album.id);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  if (selected !== null) {
    return <AlbumView id={selected} isAdmin={isAdmin} onBack={() => setSelected(null)} />;
  }

  return (
    <Panel>
      <PanelHeader>
        <h2>Photos</h2>
        {albums && albums.length > 0 && <span>{plural(albums.length, "album")}</span>}
      </PanelHeader>

      <Stack>
        {isAdmin && (
          <InlineForm onSubmit={createAlbum}>
            <Field>
              Nouvel album
              <Input
                value={title}
                maxLength={255}
                required
                placeholder='Ex. Tournoi de juin'
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
            <Button type='submit' disabled={busy}>
              Créer l’album
            </Button>
          </InlineForm>
        )}

        {error && (
          <Banner $tone='danger' role='alert'>
            {error}
          </Banner>
        )}
        {!albums && !error && <Spinner role='status' aria-label='Chargement des albums' />}
        {albums?.length === 0 && <EmptyState>Aucun album pour le moment.</EmptyState>}

        <Grid $min='240px'>
          {albums?.map((album) => (
            <AlbumCard key={album.id} type='button' onClick={() => setSelected(album.id)}>
              {album.coverUrl ? (
                <img src={mediaUrl(album.coverUrl)} alt='' loading='lazy' />
              ) : (
                <div className='placeholder' />
              )}
              <strong>{album.title}</strong>
              <span>{plural(album.photoCount, "photo")}</span>
            </AlbumCard>
          ))}
        </Grid>
      </Stack>
    </Panel>
  );
}
