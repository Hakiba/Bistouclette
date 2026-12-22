import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { AdminLayout, AdminStatus, adminPage } from "../../components/admin/AdminLayout";
import { EditionEditor } from "../../components/admin/velo/EditionEditor";
import { EditionRow } from "../../components/admin/velo/EditionRow";
import { Button, Confirm, List, Message, Panel, PanelBody, Text, TextLink } from "../../components/ds";
import { adminUrl, editions } from "../../lib/admin";
import { errorMessage } from "../../lib/api";
import { useQuery } from "../../lib/useQuery";
import { createDraft, duplicateEdition, veloApi, type EditionDraft, type EditionSummary } from "../../lib/velo";

/** Première année libre, à partir de l'année en cours. */
function nextYear(list: EditionSummary[]): number {
  let year = new Date().getFullYear();
  while (list.some((edition) => edition.year === year)) year += 1;
  return year;
}

/** Contenu à modifier : une édition, une copie, ou une nouvelle page. */
async function loadDraft(id: string, copyOf?: string): Promise<EditionDraft> {
  if (id !== "nouveau") return (await veloApi.find(Number(id))).edition;
  const year = nextYear((await veloApi.list()).editions);
  return copyOf ? duplicateEdition((await veloApi.find(Number(copyOf))).edition, year) : createDraft(year);
}

function OpenEdition({ id, copyOf, routeOpen }: { id: string; copyOf?: string; routeOpen: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState<EditionDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Une fois la nouvelle édition enregistrée, l'adresse change mais la saisie reste.
  const savedId = useRef<string | null>(null);

  useEffect(() => {
    if (savedId.current === id) return;
    let current = true;
    setDraft(null);
    setError(null);
    loadDraft(id, copyOf).then(
      (loaded) => current && setDraft(loaded),
      (cause) => current && setError(errorMessage(cause)),
    );
    return () => {
      current = false;
    };
  }, [id, copyOf, attempt]);

  if (!draft) {
    return (
      <AdminLayout section='velo' title='Page vélo' back='/admin/velo'>
        <AdminStatus loading='Ouverture de l’édition…' error={error} onRetry={() => setAttempt((count) => count + 1)} />
      </AdminLayout>
    );
  }

  const base = `/admin/velo?id=${id}${copyOf ? `&copie=${copyOf}` : ""}`;

  return (
    <EditionEditor
      initial={draft}
      routeOpen={routeOpen}
      onRouteOpen={(open) => {
        window.scrollTo(0, 0);
        // Fermer remplace l'adresse : « retour » ne rouvre pas le parcours.
        void (open
          ? router.push(`${base}&parcours=1`, undefined, { shallow: true })
          : router.replace(base, undefined, { shallow: true }));
      }}
      staysHere={(url) => new URL(url, window.location.href).searchParams.get("id") === id}
      onSaved={async (edition) => {
        void editions.reload();
        if (id === "nouveau") {
          savedId.current = String(edition.id);
          await router.replace(adminUrl.edition(edition.id), undefined, { shallow: true });
        }
      }}
    />
  );
}

type Confirmation = { kind: "restore" } | { kind: "delete"; edition: EditionSummary };

function EditionList() {
  const { data: list, error: loadError, reload } = editions.use();
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    if (!confirmation) return;
    setBusy(true);
    setError(null);

    try {
      const { message } =
        confirmation.kind === "restore" ? await veloApi.restore2023() : await veloApi.remove(confirmation.edition.id);
      setNotice(message);
      await reload();
      setConfirmation(null);
    } catch (cause) {
      setError(errorMessage(cause));
    }

    setBusy(false);
  };

  // La liste est triée par année : la première publiée est celle de /velo.
  const liveId = list?.find((edition) => edition.status === "published")?.id;

  return (
    <AdminLayout
      section='velo'
      title='Page vélo'
      action={
        <Button as={Link} href={adminUrl.edition(null)}>
          Nouvelle édition
        </Button>
      }
    >
      {notice && <Message tone='ok'>{notice}</Message>}
      <Panel flush>
        {list && list.length > 0 ? (
          <List>
            {list.map((edition) => (
              <EditionRow key={edition.id} edition={edition} live={edition.id === liveId}>
                <Button as={Link} href={adminUrl.edition(edition.id)}>
                  Modifier
                </Button>
                <Button as={Link} href={adminUrl.copyOf(edition.id)} $variant='second'>
                  Dupliquer
                </Button>
                <Button type='button' $variant='danger' onClick={() => setConfirmation({ kind: "delete", edition })}>
                  Supprimer
                </Button>
              </EditionRow>
            ))}
          </List>
        ) : (
          <PanelBody>
            {list ? (
              <Text>Aucune édition pour le moment.</Text>
            ) : (
              <AdminStatus loading='Chargement des éditions…' error={loadError} onRetry={reload} />
            )}
          </PanelBody>
        )}
      </Panel>
      {list && (
        <div>
          <Text>La plus récente édition publiée s’affiche sur la page vélo.</Text>
          <TextLink as='button' type='button' onClick={() => setConfirmation({ kind: "restore" })}>
            Rétablir l’édition 2023 d’origine
          </TextLink>
        </div>
      )}
      {confirmation && (
        <Confirm
          title={confirmation.kind === "restore" ? "Rétablir l’édition 2023 d’origine ?" : "Supprimer cette édition ?"}
          message={
            confirmation.kind === "delete"
              ? `« ${confirmation.edition.title} » et ses photos seront supprimées. On ne peut pas revenir en arrière.`
              : "Elle sera remise en ligne. Les modifications faites depuis sur l’édition 2023 seront perdues."
          }
          confirmLabel={confirmation.kind === "restore" ? "Rétablir" : "Supprimer"}
          busy={busy}
          error={error}
          onConfirm={confirm}
          onCancel={() => {
            setError(null);
            setConfirmation(null);
          }}
        />
      )}
    </AdminLayout>
  );
}

function VeloPage() {
  const query = useQuery();

  if (query?.id) {
    return <OpenEdition id={query.id} copyOf={query.copie} routeOpen={query.parcours !== undefined} />;
  }

  return <EditionList />;
}

export default adminPage(VeloPage);
