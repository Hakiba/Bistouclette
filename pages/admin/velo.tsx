import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import styled from "styled-components";
import ConfirmDialog from "../../components/ConfirmDialog";
import ActionMenu from "../../components/admin/ActionMenu";
import AdminShell from "../../components/admin/AdminShell";
import { Badge, Banner, Button, ButtonRow, EmptyState, Panel, Section, Spinner, bp, shrinkable, theme } from "../../components/ui";
import EditionEditor from "../../components/velo/EditionEditor";
import { ApiError, errorMessage } from "../../lib/api";
import { EditionDraft, EditionSummary, createDraft, duplicateEdition, mediaUrl, veloApi } from "../../lib/velo";

const Card = styled(Panel)`
  display: grid;
  grid-template-columns: 168px minmax(0, 1fr) auto;
  align-items: center;
  gap: 18px;
  padding: 14px;

  h2 {
    margin: 0 0 8px;
    font-size: 1.2rem;
    ${shrinkable};
  }

  @media (max-width: ${bp.sm}) {
    grid-template-columns: 88px minmax(0, 1fr);
    gap: 14px;

    > :last-child {
      grid-column: 1 / -1;
    }
  }
`;

const Cover = styled.div`
  aspect-ratio: 3 / 2;
  overflow: hidden;
  border-radius: 14px;
  background: ${theme.border};

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const Restore = styled.p`
  margin: 28px 0 0;
  color: ${theme.inkSoft};
  font-size: 0.9rem;

  button {
    padding: 0;
    border: none;
    background: none;
    color: ${theme.primary};
    font: inherit;
    font-weight: 700;
    cursor: pointer;
    text-decoration: underline;
  }
`;

type Confirmation = { kind: "restore" } | { kind: "delete"; edition: EditionSummary } | null;

export default function AdminVeloPage() {
  const [editions, setEditions] = useState<EditionSummary[] | null>(null);
  const [draft, setDraft] = useState<EditionDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; message: string } | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation>(null);

  const run = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setFeedback(null);

    try {
      await action();
    } catch (error) {
      if (error instanceof ApiError && (error.isAuthError || error.isForbidden)) {
        setDenied(true);
      }
      setFeedback({ tone: "danger", message: errorMessage(error) });
    } finally {
      setBusy(false);
      setConfirmation(null);
    }
  }, []);

  const load = useCallback(async () => setEditions((await veloApi.list()).editions), []);

  useEffect(() => {
    run(load);
  }, [run, load]);

  /** Première année libre, à partir de l'année en cours. */
  const nextYear = () => {
    let year = new Date().getFullYear();
    while (editions?.some((edition) => edition.year === year)) {
      year += 1;
    }
    return year;
  };

  const confirm = () =>
    run(async () => {
      if (!confirmation) {
        return;
      }

      const { message } =
        confirmation.kind === "restore"
          ? await veloApi.restore2023()
          : await veloApi.remove(confirmation.edition.id);
      await load();
      setFeedback({ tone: "success", message });
    });

  if (draft) {
    return (
      <AdminShell section='/admin/velo' denied={denied} wide>
        <EditionEditor
          initial={draft}
          onClose={() => {
            setDraft(null);
            window.scrollTo(0, 0);
            run(load);
          }}
        />
      </AdminShell>
    );
  }

  // La liste est triée par année : la première publiée est celle de /velo.
  const liveId = editions?.find((edition) => edition.status === "published")?.id;

  return (
    <AdminShell
      section='/admin/velo'
      title='Page vélo'
      description='Une édition par année. La plus récente publiée s’affiche sur la page.'
      denied={denied}
      action={
        <ButtonRow>
          <Button as={Link} href='/velo' $variant='secondary'>
            Voir la page
          </Button>
          <Button type='button' disabled={busy || !editions} onClick={() => setDraft(createDraft(nextYear()))}>
            Nouvelle édition
          </Button>
        </ButtonRow>
      }
    >
      {feedback && (
        <Section>
          <Banner $tone={feedback.tone} role={feedback.tone === "danger" ? "alert" : "status"}>
            {feedback.message}
          </Banner>
        </Section>
      )}

      <Section>
        <div style={{ display: "grid", gap: 14 }}>
          {!editions && !feedback && <Spinner role='status' aria-label='Chargement des éditions' />}
          {editions?.length === 0 && <EmptyState>Aucune édition. Crée la première !</EmptyState>}
          {editions?.map((edition) => (
            <Card key={edition.id} as='article'>
              <Cover>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {edition.cover && <img src={mediaUrl(edition.cover)} alt='' />}
              </Cover>
              <div>
                <h2>{edition.title}</h2>
                <ButtonRow>
                  <Badge>{edition.year}</Badge>
                  {edition.status === "draft" ? (
                    <Badge $tone='warning'>Brouillon</Badge>
                  ) : edition.id === liveId ? (
                    <Badge $tone='success'>Affichée sur la page</Badge>
                  ) : (
                    <Badge $tone='info'>Publiée, édition passée</Badge>
                  )}
                </ButtonRow>
              </div>
              <ButtonRow>
                <Button
                  type='button'
                  $small
                  disabled={busy}
                  onClick={() => run(async () => setDraft((await veloApi.find(edition.id)).edition))}
                >
                  Modifier
                </Button>
                <ActionMenu
                  label={`Actions pour ${edition.title}`}
                  actions={[
                    {
                      label: "Dupliquer",
                      onSelect: () =>
                        run(async () => setDraft(duplicateEdition((await veloApi.find(edition.id)).edition, nextYear()))),
                    },
                    { label: "Supprimer", danger: true, onSelect: () => setConfirmation({ kind: "delete", edition }) },
                  ]}
                />
              </ButtonRow>
            </Card>
          ))}
        </div>
        {editions && (
          <Restore>
            Un souci avec l’édition 2023 ?{" "}
            <button type='button' disabled={busy} onClick={() => setConfirmation({ kind: "restore" })}>
              Rétablir la page d’origine
            </button>
          </Restore>
        )}
      </Section>

      <ConfirmDialog
        open={confirmation !== null}
        title={confirmation?.kind === "restore" ? "Rétablir l’édition 2023 d’origine ?" : "Supprimer cette édition ?"}
        message={
          confirmation?.kind === "delete"
            ? `« ${confirmation.edition.title} » et ses photos seront supprimées. Cette action est définitive.`
            : "Elle sera remise en ligne. Les modifications faites depuis sur l’édition 2023 seront perdues."
        }
        confirmLabel={confirmation?.kind === "restore" ? "Rétablir" : "Supprimer"}
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setConfirmation(null)}
      />
    </AdminShell>
  );
}
