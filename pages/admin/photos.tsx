import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { AdminLayout, AdminStatus, adminPage } from "../../components/admin/AdminLayout";
import { AlbumPhotos } from "../../components/admin/AlbumPhotos";
import { InlineForm } from "../../components/admin/InlineForm";
import { Button, Confirm, Message, Panel, Small, Text, TextLink } from "../../components/ds";
import { AlbumGrid } from "../../components/gallery/AlbumGrid";
import { adminUrl, footAlbums } from "../../lib/admin";
import { errorMessage } from "../../lib/api";
import { galleryApi, type AlbumSummary } from "../../lib/gallery";
import { plural } from "../../lib/text";
import { useQuery } from "../../lib/useQuery";

/** Action d'album en cours, et son éventuel échec. */
function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(errorMessage(cause));
    }
    setBusy(false);
  };

  return { busy, error, setError, run };
}

function AlbumEditor({ album }: { album: AlbumSummary }) {
  const router = useRouter();
  const { busy, error, setError, run } = useAction();
  const [title, setTitle] = useState(album.title);
  const [removing, setRemoving] = useState(false);

  return (
    <AdminLayout
      section='photos'
      title={album.title}
      back='/admin/photos'
      status={<Small $soft>{album.photoCount ? plural(album.photoCount, "photo") : "Aucune photo"}</Small>}
    >
      <Panel
        title='Album'
        aside={
          <TextLink
            as={Link}
            href={album.matchId ? `/foot/match?id=${encodeURIComponent(album.matchId)}` : `/foot/album?id=${album.id}`}
          >
            Voir sur le site
          </TextLink>
        }
      >
        <InlineForm
          label='Titre'
          submitLabel='Renommer'
          value={title}
          onChange={setTitle}
          disabled={busy || title.trim() === album.title}
          onSubmit={() =>
            run(async () => {
              await galleryApi.updateAlbum(album.id, { title });
              await footAlbums.reload();
            })
          }
        />
        {error && !removing && <Message tone='error'>{error}</Message>}
        <AlbumPhotos id={album.id} onChange={footAlbums.reload} />
      </Panel>
      <div>
        <Button type='button' $variant='danger' onClick={() => setRemoving(true)}>
          Supprimer l’album
        </Button>
      </div>
      {removing && (
        <Confirm
          title='Supprimer cet album ?'
          message='L’album et toutes ses photos disparaîtront du site. On ne peut pas revenir en arrière.'
          confirmLabel='Supprimer'
          busy={busy}
          error={error}
          onConfirm={() =>
            run(async () => {
              await galleryApi.deleteAlbum(album.id);
              await router.replace("/admin/photos", undefined, { shallow: true });
              await footAlbums.reload();
            })
          }
          onCancel={() => {
            setError(null);
            setRemoving(false);
          }}
        />
      )}
    </AdminLayout>
  );
}

function PhotosPage() {
  const router = useRouter();
  const query = useQuery();
  const { data: albums, error: loadError, reload } = footAlbums.use();
  const { busy, error, run } = useAction();
  const [title, setTitle] = useState("");
  const selected = albums?.find((album) => album.id === Number(query?.id));

  if (selected) {
    return <AlbumEditor key={selected.id} album={selected} />;
  }

  return (
    <AdminLayout section='photos' title='Albums photo'>
      {albums && query?.id && <Message tone='error'>Cet album n’existe plus.</Message>}
      <Panel title='Nouvel album'>
        <InlineForm
          label='Titre'
          submitLabel='Créer l’album'
          value={title}
          onChange={setTitle}
          disabled={busy}
          onSubmit={() =>
            run(async () => {
              const { album } = await galleryApi.createAlbum({ section: "five", title });
              await reload();
              await router.push(adminUrl.album(album.id), undefined, { shallow: true });
            })
          }
        />
        {error && <Message tone='error'>{error}</Message>}
        <Small $soft>Pour les photos d’un match, ouvre plutôt sa fiche dans Matchs : l’album s’y rattache tout seul.</Small>
      </Panel>
      <Panel title='Tous les albums'>
        {!albums ? (
          <AdminStatus loading='Chargement des albums…' error={loadError} onRetry={reload} />
        ) : albums.length === 0 ? (
          <Text>Aucun album pour le moment.</Text>
        ) : (
          <AlbumGrid albums={albums} href={(album) => adminUrl.album(album.id)} />
        )}
      </Panel>
    </AdminLayout>
  );
}

export default adminPage(PhotosPage);
