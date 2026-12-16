import { useEffect, useState, type ChangeEvent } from "react";
import styled from "styled-components";
import { errorMessage } from "../lib/api";
import UserCookie from "../utils/UserCookie";
import {
  assetUrl,
  galleryApi,
  resizeImage,
  type AlbumSummary,
  type AlbumWithPhotos,
  type GallerySection,
} from "../lib/gallery";
import {
  Banner,
  Button,
  EmptyState,
  Input,
  Overlay,
  Panel,
  PanelHeader,
  Spinner,
  fluidColumns,
  shrinkable,
  theme,
} from "./ui";

const AlbumGrid = styled.div`
  display: grid;
  ${fluidColumns("200px")};
  gap: 14px;
`;

const AlbumCard = styled.button`
  ${shrinkable};
  display: grid;
  gap: 8px;
  padding: 0;
  border: 1px solid ${theme.border};
  border-radius: 18px;
  overflow: hidden;
  background: ${theme.surfaceSoft};
  color: ${theme.ink};
  text-align: left;
  cursor: pointer;

  img,
  .placeholder {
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
    padding-bottom: 12px;
    color: ${theme.inkSoft};
    font-size: 0.9rem;
  }
`;

const PhotoItem = styled.div`
  position: relative;
`;

const PhotoGrid = styled.div`
  display: grid;
  ${fluidColumns("160px")};
  gap: 10px;
`;

const PhotoThumb = styled.button`
  padding: 0;
  border: 0;
  border-radius: 14px;
  overflow: hidden;
  background: ${theme.border};
  cursor: zoom-in;

  img {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
  }
`;

const LightboxFrame = styled.div`
  display: grid;
  gap: 12px;
  justify-items: center;
  width: min(100%, 960px);

  img {
    max-width: 100%;
    max-height: calc(100vh - 140px);
    object-fit: contain;
    border-radius: 12px;
  }
`;

const LightboxControls = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #fff;
`;

const DeletePhotoButton = styled(Button)`
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
`;

const CoverButton = styled(Button)`
  position: absolute;
  bottom: 8px;
  left: 8px;
  z-index: 1;
`;

/** Index voisin de `index` (`delta` = -1 ou +1) dans une liste de `count` éléments, en bouclant. */
const stepIndex = (index: number | null, delta: number, count: number) =>
  index === null ? null : (index + delta + count) % count;

interface GalleryProps {
  section: GallerySection;
}

/** Galerie d'une section : grille d'albums puis photos de l'album ouvert. */
export default function Gallery({ section }: GalleryProps) {
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Administration ---
  // Les droits réels sont vérifiés par le serveur : ce booléen ne sert qu'à montrer ou cacher
  // les boutons.
  const [isAdmin, setIsAdmin] = useState(false);
  // Compteur qu'on incrémente pour forcer le rechargement de la liste d'albums.
  const [reloadKey, setReloadKey] = useState(0);
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  // Envoi de photos : `done` sur `total` fichiers, ou `null` si aucun envoi en cours.
  const [upload, setUpload] = useState<{ done: number; total: number } | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  // Même principe que `reloadKey`, mais pour recharger l'album ouvert.
  const [albumReloadKey, setAlbumReloadKey] = useState(0);

  useEffect(() => {
    const user = UserCookie.get();
    setIsAdmin(user?.role === "admin");
  }, []);

  useEffect(() => {
    // Propre à CET effet : le nettoyage ci-dessous le passe à true quand `section` change
    // ou que le composant disparaît, pour ignorer une réponse arrivée trop tard.
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const result = await galleryApi.albums(section);
        if (!cancelled) {
          setAlbums(result.albums);
        }
      } catch (cause) {
        if (!cancelled) {
          setError(errorMessage(cause));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [section, reloadKey]);

  const handleCreateAlbum = async (event: React.FormEvent) => {
    event.preventDefault();
    const title = newTitle.trim();
    if (!title) {
      setAdminError("Donne un titre.");
      return;
    }

    setCreating(true);
    setAdminError(null);

    try {
      await galleryApi.createAlbum({ section, title });
      setNewTitle("");
      setReloadKey((k) => k + 1);
    } catch (cause) {
      setAdminError(errorMessage(cause));
    } finally {
      setCreating(false);
    }
  };

  // --- Album sélectionné ---
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [album, setAlbum] = useState<AlbumWithPhotos | null>(null);
  const [albumLoading, setAlbumLoading] = useState(false);

  const [albumError, setAlbumError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadAlbum = async () => {
      if (selectedId === null) {
        setAlbum(null);
        return;
      }

      setAlbumLoading(true);
      setAlbumError(null);

      try {
        const result = await galleryApi.album(selectedId);
        if (!cancelled) {
          setAlbum(result.album);
        }
      } catch (cause) {
        if (!cancelled) {
          setAlbumError(errorMessage(cause));
        }
      } finally {
        if (!cancelled) {
          setAlbumLoading(false);
        }
      }
    };

    loadAlbum();

    return () => {
      cancelled = true;
    };
  }, [selectedId, albumReloadKey]);

  const current = album?.id === selectedId ? album : null;

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const files = Array.from(input.files ?? []);
    if (selectedId === null || files.length === 0) return;

    setActionError(null);

    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index];
        setUpload({ done: index, total: files.length });
        const blob = await resizeImage(file);
        await galleryApi.uploadPhoto(selectedId, blob, file.name);
      }
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setUpload(null);
      input.value = "";
      setAlbumReloadKey((k) => k + 1);
      setReloadKey((k) => k + 1);
    }
  };

  const handleDeletePhoto = async (photoId: number) => {
    if (!window.confirm("Supprimer cette photo ?")) return;

    setActionError(null);

    try {
      await galleryApi.deletePhoto(photoId);
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setAlbumReloadKey((k) => k + 1);
      setReloadKey((k) => k + 1);
    }
  };

  const handleDeleteAlbum = async (albumId: number) => {
    if (!window.confirm("Supprimer cet album et toutes ses photos ?")) return;

    setActionError(null);

    try {
      await galleryApi.deleteAlbum(albumId);
      // L'album n'existe plus : retour à la liste, rechargée.
      setSelectedId(null);
      setReloadKey((k) => k + 1);
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  };

  const handleUpdateAlbum = async (
    albumId: number,
    changes: { title?: string; coverPhotoId?: number },
  ) => {
    setActionError(null);

    try {
      await galleryApi.updateAlbum(albumId, changes);
      // Le titre et la couverture apparaissent aussi dans la grille : on recharge les deux.
      setAlbumReloadKey((k) => k + 1);
      setReloadKey((k) => k + 1);
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  };

  const handleRenameAlbum = (albumId: number, currentTitle: string) => {
    const title = window.prompt("Nouveau titre de l'album", currentTitle)?.trim();
    // Annulation, saisie vide ou titre inchangé : rien à envoyer.
    if (!title || title === currentTitle) return;

    handleUpdateAlbum(albumId, { title });
  };

  // Photo agrandie : index dans `current.photos`, ou `null` si la visionneuse est fermée.
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Booléen et nombre de photos plutôt que l'index : l'effet ne se relance qu'à l'ouverture, à la
  // fermeture, ou si le nombre de photos change — pas à chaque flèche.
  const isLightboxOpen = lightboxIndex !== null;
  const photoCount = current?.photos.length ?? 0;

  const lightboxPhoto =
    lightboxIndex !== null ? current?.photos[lightboxIndex] : undefined;

  useEffect(() => {
    if (!isLightboxOpen || photoCount === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.key) {
        case "Escape":
          setLightboxIndex(null);
          break;
        case "ArrowLeft":
          setLightboxIndex((i) => stepIndex(i, -1, photoCount));
          break;
        case "ArrowRight":
          setLightboxIndex((i) => stepIndex(i, 1, photoCount));
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLightboxOpen, photoCount]);

  if (selectedId !== null) {
    return (
      <Panel>
        <PanelHeader>
          <Button
            type="button"
            $variant="secondary"
            $small
            onClick={() => {
              setLightboxIndex(null);
              setSelectedId(null);
              setActionError(null);
            }}
          >
            ← Albums
          </Button>
          <h2>{current?.title ?? "Album"}</h2>
          {isAdmin && current && (
            <Button
              type="button"
              $variant="secondary"
              $small
              onClick={() => handleRenameAlbum(current.id, current.title)}
            >
              Renommer
            </Button>
          )}
          {isAdmin && current && (
            <Button
              type="button"
              $variant="danger"
              $small
              disabled={upload !== null}
              onClick={() => handleDeleteAlbum(current.id)}
            >
              Supprimer l&apos;album
            </Button>
          )}
        </PanelHeader>

        {isAdmin && (
          <form>
            <Input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFiles}
              disabled={upload !== null}
              aria-label="Ajouter des photos"
            />
            {upload !== null && (
              <p>
                Envoi {upload.done + 1}/{upload.total}…
              </p>
            )}
            {actionError && (
              <Banner $tone="danger" role="alert">
                {actionError}
              </Banner>
            )}
          </form>
        )}

        {current === null && !albumError ? (
          <Spinner />
        ) : albumError ? (
          <Banner $tone="danger" role="alert">
            {albumError}
          </Banner>
        ) : current?.photos.length === 0 ? (
          <EmptyState>Aucune photo pour le moment.</EmptyState>
        ) : (
          <PhotoGrid>
            {current?.photos.map((photo, index) => (
              <PhotoItem key={photo.id}>
                <PhotoThumb
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                >
                  {/* Photos uploadées servies par le backend : next/image n'optimiserait rien (unoptimized). */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={assetUrl(photo.url)}
                    alt={`Photo ${photo.id} de l'album ${current.title}`}
                    loading="lazy"
                  />
                </PhotoThumb>
                {isAdmin && (
                  <CoverButton
                    type="button"
                    $variant="secondary"
                    $small
                    disabled={current.coverPhotoId === photo.id}
                    aria-label={`Choisir la photo ${photo.id} comme couverture`}
                    onClick={() =>
                      handleUpdateAlbum(current.id, { coverPhotoId: photo.id })
                    }
                  >
                    {current.coverPhotoId === photo.id
                      ? "Couverture ✓"
                      : "Couverture"}
                  </CoverButton>
                )}
                {isAdmin && (
                  <DeletePhotoButton
                    type="button"
                    $variant="danger"
                    $small
                    aria-label={`Supprimer la photo ${photo.id}`}
                    onClick={() => handleDeletePhoto(photo.id)}
                  >
                    Supprimer
                  </DeletePhotoButton>
                )}
              </PhotoItem>
            ))}
          </PhotoGrid>
        )}

        {lightboxPhoto && current && lightboxIndex !== null && (
          <Overlay
            role="dialog"
            aria-modal="true"
            onClick={() => setLightboxIndex(null)}
          >
            <LightboxFrame onClick={(event) => event.stopPropagation()}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={assetUrl(lightboxPhoto.url)}
                alt={`Photo ${lightboxIndex + 1} de l'album ${current.title}`}
              />
              <LightboxControls>
                <Button
                  type="button"
                  $variant="secondary"
                  onClick={() =>
                    setLightboxIndex((i) => stepIndex(i, -1, photoCount))
                  }
                >
                  ←
                </Button>
                <span>
                  {lightboxIndex + 1} / {photoCount}
                </span>
                <Button
                  type="button"
                  $variant="secondary"
                  onClick={() =>
                    setLightboxIndex((i) => stepIndex(i, 1, photoCount))
                  }
                >
                  →
                </Button>
                <Button
                  type="button"
                  $variant="secondary"
                  onClick={() => setLightboxIndex(null)}
                >
                  Fermer
                </Button>
              </LightboxControls>
            </LightboxFrame>
          </Overlay>
        )}
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHeader>
        <h2>Photos</h2>
        <span>{albums.length} album(s)</span>
      </PanelHeader>

      {isAdmin && (
        <form onSubmit={handleCreateAlbum}>
          <Input
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            placeholder="Titre du nouvel album"
            aria-label="Titre du nouvel album"
          />
          <Button type="submit" disabled={creating}>
            {creating ? "Création…" : "Créer un album"}
          </Button>
          {adminError && (
            <Banner $tone="danger" role="alert">
              {adminError}
            </Banner>
          )}
        </form>
      )}

      {loading ? (
        <Spinner />
      ) : error ? (
        <Banner $tone="danger" role="alert">
          {error}
        </Banner>
      ) : albums.length === 0 ? (
        <EmptyState>Aucune photo pour le moment.</EmptyState>
      ) : (
        <AlbumGrid>
          {albums.map((summary) => (
            <AlbumCard
              key={summary.id}
              type="button"
              onClick={() => setSelectedId(summary.id)}
            >
              {summary.coverUrl ? (
                // Photos uploadées servies par le backend : next/image n'optimiserait rien (unoptimized).
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={assetUrl(summary.coverUrl)}
                  alt={`Couverture de l'album ${summary.title}`}
                  loading="lazy"
                />
              ) : (
                <div className="placeholder" />
              )}
              <strong>{summary.title}</strong>
              <span>{summary.photoCount} photo(s)</span>
            </AlbumCard>
          ))}
        </AlbumGrid>
      )}
    </Panel>
  );
}
