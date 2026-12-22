import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import styled from "styled-components";
import { AdminLayout, AdminStatus, adminPage } from "../../components/admin/AdminLayout";
import { MatchEditor } from "../../components/admin/MatchEditor";
import { MatchList } from "../../components/admin/MatchList";
import { MatchSheet } from "../../components/admin/MatchSheet";
import { PronoTable } from "../../components/admin/PronoTable";
import { Button, Message, Panel, PanelBody, Tabs, Text, desktop } from "../../components/ds";
import { adminUrl, overview } from "../../lib/admin";
import { isUpcoming, matchTitle, needsResult, sortByKickoff, type Match } from "../../lib/five";
import { useQuery } from "../../lib/useQuery";

/** Sur ordinateur la fiche s'ouvre à côté de la liste, sur téléphone à sa place. */
const Split = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 20px;

  &[data-open="true"] > :first-child {
    display: none;
  }

  ${desktop} {
    &[data-open="true"] {
      grid-template-columns: minmax(0, 3fr) minmax(340px, 2fr);
    }

    &[data-open="true"] > :first-child {
      display: block;
    }
  }
`;

const VIEWS = {
  tout: { label: "Tout", empty: "Aucun match pour le moment." },
  saisir: { label: "À saisir", empty: "Tous les scores sont saisis." },
  avenir: { label: "À venir", empty: "Aucun match programmé." },
  passes: { label: "Passés", empty: "Aucun match joué." },
  pronos: { label: "Derniers pronos", empty: "Personne n’a encore donné de prono." },
} as const;

type View = keyof typeof VIEWS;

const listUrl = (view: View) => (view === "tout" ? "/admin/matchs" : `/admin/matchs?vue=${view}`);

function MatchesPage() {
  const router = useRouter();
  const query = useQuery();
  const { data, error, reload } = overview.use();
  const [notice, setNotice] = useState<string | null>(null);
  const view: View = query?.vue && query.vue in VIEWS ? (query.vue as View) : "tout";

  const matches = sortByKickoff(data?.matches ?? [], "desc");
  const waiting = matches.filter((match) => needsResult(match));
  const upcoming = sortByKickoff(matches.filter((match) => isUpcoming(match) && !needsResult(match)));
  const past = matches.filter((match) => !isUpcoming(match));
  const lists: Record<Exclude<View, "pronos">, Match[]> = {
    // Dans l'ordre où l'équipe s'en occupe.
    tout: [...waiting, ...upcoming, ...past],
    saisir: waiting,
    avenir: upcoming,
    passes: past,
  };

  const id = query?.id;
  const isNew = id === "nouveau";
  const selected = matches.find((match) => match.id === id) ?? null;
  const missing = Boolean(data && id && !isNew && !selected);

  const settled = async (message: string) => {
    setNotice(message);
    await reload();
  };
  const saved = async (message: string, match: Match) => {
    await settled(message);
    if (isNew) await router.replace(adminUrl.match(match.id), undefined, { shallow: true });
  };
  const acted = async (message: string, kind: "delete" | "cancel" | "reopen") => {
    // La fiche se ferme avant la relecture : le match supprimé n'existe plus.
    if (kind === "delete") await router.replace(listUrl(view), undefined, { shallow: true });
    await settled(message);
  };

  const banner = notice && <Message tone='ok'>{notice}</Message>;

  if (selected && (!isUpcoming(selected) || needsResult(selected))) {
    return (
      <MatchSheet
        key={selected.id}
        match={selected}
        notice={banner}
        back={listUrl(view)}
        onSaved={saved}
        onAction={acted}
      />
    );
  }

  const open = isNew || selected !== null;
  const names = new Map(matches.map((match) => [match.id, matchTitle(match)]));

  return (
    <AdminLayout
      section='matches'
      title='Matchs'
      back={open ? listUrl(view) : undefined}
      backOnPhone
      action={
        !isNew && (
          <Button as={Link} href={adminUrl.newMatch}>
            Programmer
          </Button>
        )
      }
    >
      {banner}
      {missing && <Message tone='error'>Ce match n’existe plus.</Message>}
      <Split data-open={open}>
        <Panel flush>
          <div style={{ padding: "0 16px" }}>
            <Tabs
              label='Matchs affichés'
              current={view}
              items={(Object.keys(VIEWS) as View[]).map((key) => ({
                id: key,
                label: key === "saisir" && waiting.length > 0 ? `À saisir (${waiting.length})` : VIEWS[key].label,
                href: listUrl(key),
              }))}
            />
          </div>
          {!data ? (
            <PanelBody>
              <AdminStatus loading='Chargement des matchs…' error={error} onRetry={reload} />
            </PanelBody>
          ) : view === "pronos" && data.pronostics.length > 0 ? (
            <PronoTable
              lines={data.pronostics.map((item) => ({ ...item, key: item.id, match: names.get(item.matchId) }))}
            />
          ) : view !== "pronos" && lists[view].length > 0 ? (
            <MatchList matches={lists[view]} openId={id} onSettled={settled} />
          ) : (
            <PanelBody>
              <Text>{VIEWS[view].empty}</Text>
            </PanelBody>
          )}
        </Panel>
        {open && (
          <MatchEditor
            key={selected?.id ?? "nouveau"}
            match={selected}
            pronostics={data?.pronostics.filter((item) => item.matchId === selected?.id) ?? []}
            onSaved={saved}
            onAction={acted}
          />
        )}
      </Split>
    </AdminLayout>
  );
}

export default adminPage(MatchesPage);
