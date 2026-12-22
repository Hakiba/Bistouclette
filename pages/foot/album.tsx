import Link from "next/link";
import { useCallback } from "react";
import { Container, PageStatus, Section, Stack, TextLink, Title1 } from "../../components/ds";
import { AlbumView } from "../../components/gallery/AlbumView";
import { AdminLink } from "../../components/site/AdminLink";
import { SiteLayout } from "../../components/site/SiteLayout";
import { adminUrl } from "../../lib/admin";
import { galleryApi } from "../../lib/gallery";
import { useQuery } from "../../lib/useQuery";
import { useResource } from "../../lib/useResource";

export default function AlbumPage() {
  const query = useQuery();
  const id = Number(query?.id);
  const load = useCallback(() => galleryApi.album(id).then((result) => result.album), [id]);
  const { data: album, error, reload } = useResource(query ? load : null);

  return (
    <SiteLayout current='foot' title={album?.title ?? "Album"}>
      {!album ? (
        <PageStatus loading='Chargement des photos…' error={error} onRetry={reload} />
      ) : (
        <Section $tight>
          <Container>
            <Stack $gap={5}>
              <div>
                <TextLink as={Link} href='/foot'>
                  Tous les albums
                </TextLink>
                <Title1>{album.title}</Title1>
                <AdminLink href={adminUrl.album(album.id)}>Gérer cet album</AdminLink>
              </div>
              <AlbumView album={album} />
            </Stack>
          </Container>
        </Section>
      )}
    </SiteLayout>
  );
}
