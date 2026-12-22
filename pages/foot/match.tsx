import Link from "next/link";
import { useCallback } from "react";
import { Button, Container, Message, PageStatus, Section, Stack, Text, Title2 } from "../../components/ds";
import { MatchHeader } from "../../components/foot/MatchHeader";
import { MatchPronos } from "../../components/foot/MatchPronos";
import { TwoColumns } from "../../components/foot/TwoColumns";
import { AlbumView } from "../../components/gallery/AlbumView";
import { AdminLink } from "../../components/site/AdminLink";
import { SiteLayout } from "../../components/site/SiteLayout";
import { adminUrl } from "../../lib/admin";
import { albumOf } from "../../lib/clubMatches";
import { fiveApi, matchTitle, type Match } from "../../lib/five";
import { galleryApi } from "../../lib/gallery";
import { useSession } from "../../lib/session";
import { useQuery } from "../../lib/useQuery";
import { useResource } from "../../lib/useResource";

/** Photos du match, s'il y en a. */
function MatchPhotos({ match }: { match: Match }) {
  const load = useCallback(async () => {
    const { albums } = await galleryApi.albums("five");
    const album = albumOf(match, albums);
    return album?.photoCount ? (await galleryApi.album(album.id)).album : null;
  }, [match]);
  const { data: album, error } = useResource(load);

  if (error) {
    return <Message tone='error'>{error}</Message>;
  }

  return (
    album && (
      <Stack as='section'>
        <Title2>Photos</Title2>
        <AlbumView album={album} />
      </Stack>
    )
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
                <div>
                  <AdminLink href={adminUrl.match(match.id)}>Gérer ce match</AdminLink>
                </div>
              </TwoColumns>
            </Container>
          </Section>
        </>
      )}
    </SiteLayout>
  );
}
