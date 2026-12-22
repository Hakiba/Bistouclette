import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import SiteShell from "../components/SiteShell";
import { Banner, Button, ButtonRow, EmptyState, Panel, Section, Spinner } from "../components/ui";
import EditionView from "../components/velo/EditionView";
import { errorMessage } from "../lib/api";
import { Edition, veloApi } from "../lib/velo";

type PageState = {
  edition: Edition | null;
  editions: { year: number; title: string }[];
};

export default function VeloPage() {
  const router = useRouter();
  const [page, setPage] = useState<PageState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requested = typeof router.query.edition === "string" ? router.query.edition : undefined;

  useEffect(() => {
    // Export statique : les paramètres d'URL ne sont connus qu'une fois prêts.
    if (!router.isReady) {
      return;
    }

    let current = true;
    setError(null);

    veloApi
      .page(requested)
      .then((payload) => current && setPage(payload))
      .catch((cause) => {
        if (current) {
          setPage(null);
          setError(errorMessage(cause));
        }
      });

    return () => {
      current = false;
    };
  }, [router.isReady, requested]);

  return (
    <SiteShell currentPath='/velo'>
      {error && (
        <Section>
          <Panel>
            <Banner $tone='danger' role='alert'>
              {error}
            </Banner>
            {requested && (
              <ButtonRow style={{ marginTop: 16 }}>
                <Button as={Link} href='/velo' $variant='secondary'>
                  Voir la dernière édition
                </Button>
              </ButtonRow>
            )}
          </Panel>
        </Section>
      )}

      {!error && !page && (
        <Section>
          <Panel>
            <ButtonRow role='status'>
              <Spinner aria-hidden='true' />
              <span>Chargement de l’édition…</span>
            </ButtonRow>
          </Panel>
        </Section>
      )}

      {page && !page.edition && (
        <Section>
          <EmptyState>Aucune édition n’est publiée pour le moment.</EmptyState>
        </Section>
      )}

      {page?.edition && <EditionView blocks={page.edition.blocks} />}

      {page?.edition && page.editions.length > 1 && (
        <Section as='nav' aria-label='Toutes les éditions'>
          <Panel>
            <h2 style={{ margin: "0 0 14px", fontSize: "1.3rem" }}>Toutes les éditions</h2>
            <ButtonRow>
              {page.editions.map(({ year, title }) => (
                <Button
                  key={year}
                  as={Link}
                  href={`/velo?edition=${year}`}
                  $small
                  $variant={year === page.edition?.year ? "primary" : "secondary"}
                  aria-current={year === page.edition?.year ? "page" : undefined}
                >
                  {title}
                </Button>
              ))}
            </ButtonRow>
          </Panel>
        </Section>
      )}
    </SiteShell>
  );
}
