import Link from "next/link";
import { useState, type FormEvent } from "react";
import styled from "styled-components";
import { errorMessage } from "../../lib/api";
import { galleryApi, type AlbumSummary } from "../../lib/gallery";
import { plural } from "../../lib/text";
import { Cover } from "../foot/MatchScene";
import { Button, Field, Message, Small, Stack, TeamName, desktop, radius } from "../ds";

export const albumUrl = (id: number) => `/foot/album?id=${id}`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px 16px;

  .cover {
    display: block;
    margin-bottom: 10px;
    aspect-ratio: 3 / 2;
    border-radius: ${radius.md};
    overflow: hidden;
  }

  ${TeamName} {
    display: block;
  }

  a:hover ${TeamName} {
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  ${desktop} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 28px 24px;
  }
`;

/** Albums photo, chacun à sa propre adresse. */
export function AlbumGrid({ albums }: { albums: AlbumSummary[] }) {
  return (
    <Grid>
      {albums.map((album) => (
        <Link key={album.id} href={albumUrl(album.id)}>
          <span className='cover'>
            <Cover url={album.coverUrl} seed={album.id} />
          </span>
          <TeamName>{album.title}</TeamName>
          <Small>{album.photoCount ? plural(album.photoCount, "photo") : "Pas encore de photo"}</Small>
        </Link>
      ))}
    </Grid>
  );
}

const Inline = styled.form`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
  max-width: 640px;

  > div {
    flex: 1 1 260px;
  }
`;

/** Un champ et son bouton sur une ligne, pour les réglages d'album. */
export function InlineForm({
  label,
  submitLabel,
  value,
  onChange,
  disabled,
  onSubmit,
}: {
  label: string;
  submitLabel: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  onSubmit: () => void;
}) {
  return (
    <Inline
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <Field label={label} value={value} maxLength={255} required onChange={(event) => onChange(event.target.value)} />
      <Button type='submit' disabled={disabled}>
        {submitLabel}
      </Button>
    </Inline>
  );
}

/** Création d'un album, réservée aux administrateurs. On ouvre l'album créé pour y ajouter des photos. */
export function NewAlbumForm({ onCreated }: { onCreated: (id: number) => void }) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);

    try {
      const { album } = await galleryApi.createAlbum({ section: "five", title });
      onCreated(album.id);
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  };

  return (
    <Stack>
      <InlineForm
        label='Nouvel album'
        submitLabel='Créer l’album'
        value={title}
        onChange={setTitle}
        disabled={busy}
        onSubmit={create}
      />
      {error && <Message tone='error'>{error}</Message>}
    </Stack>
  );
}
