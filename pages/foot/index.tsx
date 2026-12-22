import { useRouter } from "next/router";
import { Container, Message, PageStatus, Section, Stack, Text, Title2 } from "../../components/ds";
import { GameList } from "../../components/foot/GameList";
import { LastMatch } from "../../components/foot/LastMatch";
import { TeamHeader } from "../../components/foot/TeamHeader";
import { AlbumGrid, NewAlbumForm, albumUrl } from "../../components/gallery/AlbumGrid";
import { SiteLayout } from "../../components/site/SiteLayout";
import { albumOf, clubMatches, clubRecord, nextMatch, playedMatches } from "../../lib/clubMatches";
import { fiveApi } from "../../lib/five";
import { galleryApi } from "../../lib/gallery";
import { useSession } from "../../lib/session";
import { useResource } from "../../lib/useResource";

const loadAlbums = () => galleryApi.albums("five").then((result) => result.albums);

export default function FootPage() {
  const router = useRouter();
  const { isAdmin } = useSession();
  const { data, error, reload } = useResource(fiveApi.page);
  const gallery = useResource(loadAlbums);

  const albums = gallery.data ?? [];
  const matches = clubMatches(data?.matches ?? []);
  const games = playedMatches(matches).map((match) => ({ match, album: albumOf(match, albums) }));
  // Un album rattaché à un match se retrouve sur la page de ce match.
  const shown = new Set(games.map(({ album }) => album?.id));
  const others = albums.filter((album) => !shown.has(album.id));

  return (
    <SiteLayout
      current='foot'
      title='Foot'
      description='Bistouclette Ball Lovers, l’équipe de foot à 7 mixte du club : matchs, résultats et photos.'
    >
      <TeamHeader record={clubRecord(matches)} next={nextMatch(matches)} />

      {!data && <PageStatus loading='Chargement des matchs…' error={error} onRetry={reload} />}

      {games[0] && <LastMatch {...games[0]} />}

      {data && (
        <Section $tight>
          <Container>
            <Stack>
              <Title2>Tous les matchs</Title2>
              {games.length > 0 ? (
                <GameList games={games} />
              ) : (
                <Text>Le premier match joué s’affichera ici, avec son score et ses photos.</Text>
              )}
            </Stack>
          </Container>
        </Section>
      )}

      {(others.length > 0 || isAdmin || gallery.error) && (
        <Section $tone='pale'>
          <Container>
            <Stack $gap={5}>
              <Title2>Et en dehors des matchs</Title2>
              {gallery.error && <Message tone='error'>{gallery.error}</Message>}
              {isAdmin && <NewAlbumForm onCreated={(id) => void router.push(albumUrl(id))} />}
              <AlbumGrid albums={others} />
            </Stack>
          </Container>
        </Section>
      )}
    </SiteLayout>
  );
}
