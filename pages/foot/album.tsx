import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { Container, Section, Stack, TextLink, Title1 } from "../../components/ds";
import { AlbumView } from "../../components/gallery/AlbumView";
import { SiteLayout } from "../../components/site/SiteLayout";
import { useQuery } from "../../lib/useQuery";

export default function AlbumPage() {
  const router = useRouter();
  const query = useQuery();
  const [title, setTitle] = useState("Album");

  return (
    <SiteLayout current='foot' title={title}>
      <Section $tight>
        <Container>
          <Stack $gap={5}>
            <div>
              <TextLink as={Link} href='/foot'>
                Tous les albums
              </TextLink>
              <Title1>{title}</Title1>
            </div>
            {query && (
              <AlbumView
                key={query.id}
                id={Number(query.id)}
                onTitle={setTitle}
                onDeleted={() => void router.push("/foot")}
              />
            )}
          </Stack>
        </Container>
      </Section>
    </SiteLayout>
  );
}
