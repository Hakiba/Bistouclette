import Link from "next/link";
import { useCallback, useState } from "react";
import { Button, Container, Message, PageStatus, Section, Stack, Text, Title2 } from "../../components/ds";
import { MatchHeader } from "../../components/foot/MatchHeader";
import { MatchPronos } from "../../components/foot/MatchPronos";
import { TwoColumns } from "../../components/foot/TwoColumns";
import { AlbumView } from "../../components/gallery/AlbumView";
import { SiteLayout } from "../../components/site/SiteLayout";
import { errorMessage } from "../../lib/api";
import { albumOf } from "../../lib/clubMatches";
import { fiveApi, matchTitle, type Match } from "../../lib/five";
import { galleryApi } from "../../lib/gallery";
import { useSession } from "../../lib/session";
import { useQuery } from "../../lib/useQuery";
import { useResource } from "../../lib/useResource";

const loadAlbums = () => galleryApi.albums("five").then((result) => result.albums);

/** Photos du match. Un administrateur crée l'album d'ici, déjà rattaché au match. */
function MatchPhotos({ match }: { match: Match }) {
  const { data: albums, error, reload } = useResource(loadAlbums);
  const { isAdmin } = useSession();
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const album = albums && albumOf(match, albums);

  const create = async () => {
    setBusy(true);
    setFailure(null);

    try {
      await galleryApi.createAlbum({ section: "five", title: matchTitle(match), matchId: match.id });
      await reload();
    } catch (cause) {
      setFailure(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  if (error || failure) {
    return <Message tone='error'>{failure ?? error}</Message>;
  }

  if (!albums || (!album && !isAdmin)) {
    return null;
  }

  return (
    <Stack as='section'>
      <Title2>Photos</Title2>
      {album ? (
        <AlbumView id={album.id} onDeleted={() => void reload()} />
      ) : (
        <div>
          <Button type='button' disabled={busy} onClick={create}>
            Ajouter des photos du match
          </Button>
        </div>
      )}
    </Stack>
  );
}

export default function MatchPage() {
  const query = useQuery();
  const id = query?.id ?? "";
  const load = useCallback(() => fiveApi.match(id), [id]);
  const { data, error, reload } = useResource(query ? load : null);
  const me = useResource(useSession().user ? fiveApi.me : null).data;
  const match = data?.match;
  const finished = match?.status === "finished";

  return (
    <SiteLayout current='foot' title={match ? matchTitle(match) : "Match"}>
      {!data || !match ? (
        <PageStatus loading='Chargement du match…' error={error} onRetry={reload} />
      ) : (
        <>
          <MatchHeader match={match} />
          <Section $tight>
            <Container>
              <TwoColumns aside={finished && <MatchPronos pronostics={data.pronostics} userId={me?.userId} />}>
                {match.summary && (
                  <Stack as='section'>
                    <Title2>Le match</Title2>
                    <Text style={{ fontSize: 19 }}>{match.summary}</Text>
                  </Stack>
                )}
                {match.open && (
                  <Stack as='section'>
                    <Title2>Tu le sens comment ?</Title2>
                    <Text>Donne ton score avant le coup d’envoi. Les pronos de chacun s’affichent ici après le match.</Text>
                    <div>
                      <Button as={Link} href='/prono'>
                        Donner mon prono
                      </Button>
                    </div>
                  </Stack>
                )}
                <MatchPhotos match={match} />
              </TwoColumns>
            </Container>
          </Section>
        </>
      )}
    </SiteLayout>
  );
}
