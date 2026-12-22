import Link from "next/link";
import { useCallback } from "react";
import {
  Button,
  Container,
  Message,
  PageStatus,
  Row,
  Section,
  Stack,
  Title2,
  VisuallyHidden,
} from "../components/ds";
import { SiteLayout } from "../components/site/SiteLayout";
import EditionView from "../components/velo/EditionView";
import { useQuery } from "../lib/useQuery";
import { useResource } from "../lib/useResource";
import { veloApi } from "../lib/velo";

export default function VeloPage() {
  const query = useQuery();
  const requested = query?.edition;
  const load = useCallback(() => veloApi.page(requested), [requested]);
  // Export statique : les paramètres d'URL ne sont connus qu'une fois prêts.
  const { data, error, reload } = useResource(query ? load : null);
  const edition = data?.edition;

  return (
    <SiteLayout
      current='velo'
      title={edition?.title ?? "Vélo"}
      description='Les escapades à vélo de Bistouclette : parcours, étapes, photos et fichier GPX à télécharger.'
    >
      {!data && <PageStatus loading='Chargement de l’édition…' error={error} onRetry={reload} />}
      {!data && error && requested && (
        <Container style={{ paddingBottom: 52 }}>
          <Button as={Link} href='/velo' $variant='second'>
            Voir la dernière édition
          </Button>
        </Container>
      )}

      {data && !edition && (
        <Section>
          <Container>
            <Message>Aucune édition n’est publiée pour le moment.</Message>
          </Container>
        </Section>
      )}

      {edition && (
        <>
          {!edition.blocks.some((block) => block.type === "hero" && block.title) && (
            <VisuallyHidden as='h1'>{edition.title}</VisuallyHidden>
          )}
          {/* La clé remet l'étape choisie à zéro en changeant d'édition. */}
          <EditionView key={edition.id} blocks={edition.blocks} />
        </>
      )}

      {edition && data.editions.length > 1 && (
        <Section as='nav' $tone='pale' $tight aria-label='Toutes les éditions'>
          <Container>
            <Stack>
              <Title2>Toutes les éditions</Title2>
              <Row>
                {data.editions.map(({ year, title }) => (
                  <Button
                    key={year}
                    as={Link}
                    href={`/velo?edition=${year}`}
                    $variant={year === edition.year ? "primary" : "second"}
                    aria-current={year === edition.year ? "page" : undefined}
                  >
                    {title}
                  </Button>
                ))}
              </Row>
            </Stack>
          </Container>
        </Section>
      )}
    </SiteLayout>
  );
}
