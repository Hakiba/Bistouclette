import Link from "next/link";
import { useState } from "react";
import { AdminLayout, AdminStatus, adminPage } from "../../components/admin/AdminLayout";
import { AgendaRow, MatchList } from "../../components/admin/MatchList";
import { EditionRow } from "../../components/admin/velo/EditionRow";
import { Button, List, Message, Panel, Row, Tag, Text, TextLink } from "../../components/ds";
import { adminUrl, editions, overview, useTodo } from "../../lib/admin";
import { formatDate, formatTime, matchTitle, sortByKickoff } from "../../lib/five";
import { capitalize, plural } from "../../lib/text";

function TodoPage() {
  const five = overview.use();
  const velo = editions.use();
  const { results, drafts } = useTodo();
  const [notice, setNotice] = useState<string | null>(null);
  const next = sortByKickoff(five.data?.matches.filter((match) => match.open) ?? [])[0];
  const live = velo.data?.find((edition) => edition.status === "published");

  return (
    <AdminLayout
      section='todo'
      title='À faire'
      action={
        <TextLink as={Link} href='/'>
          Voir le site
        </TextLink>
      }
    >
      {notice && <Message tone='ok'>{notice}</Message>}

      <Panel
        flush={results.length > 0}
        title={results.length > 0 ? plural(results.length, "résultat à saisir", "résultats à saisir") : "Résultats"}
        aside={
          <TextLink as={Link} href='/admin/matchs'>
            Tous les matchs
          </TextLink>
        }
      >
        {!five.data ? (
          <AdminStatus loading='Chargement des matchs…' error={five.error} onRetry={five.reload} />
        ) : results.length > 0 ? (
          <MatchList
            matches={results}
            onSettled={async (message) => {
              setNotice(message);
              await five.reload();
            }}
          />
        ) : (
          <Text>Tous les scores sont saisis.</Text>
        )}
      </Panel>

      {drafts.length > 0 && (
        <Panel flush title={plural(drafts.length, "brouillon à publier", "brouillons à publier")}>
          <List>
            {drafts.map((edition) => (
              <EditionRow key={edition.id} edition={edition}>
                <Button as={Link} href={adminUrl.edition(edition.id)}>
                  Reprendre
                </Button>
              </EditionRow>
            ))}
          </List>
        </Panel>
      )}

      <Panel title='Raccourcis'>
        <Row>
          <Button as={Link} href={adminUrl.newMatch} $variant='second'>
            Programmer un match
          </Button>
          <Button as={Link} href='/admin/photos' $variant='second'>
            Ajouter des photos
          </Button>
          <Button as={Link} href={adminUrl.edition(drafts[0]?.id ?? null, true)} $variant='second'>
            Importer un parcours GPX
          </Button>
        </Row>
      </Panel>

      <Panel flush={Boolean(five.data && velo.data)} title='En ligne en ce moment'>
        {!five.data || !velo.data ? (
          <AdminStatus
            loading='Chargement…'
            error={five.error ?? velo.error}
            onRetry={() => void Promise.all([five.reload(), velo.reload()])}
          />
        ) : (
          <List>
            {next && (
              <AgendaRow
                date={capitalize(formatDate(next.kickoffAt))}
                time={formatTime(next.kickoffAt)}
                title={matchTitle(next)}
                note={`Prochain match, ${next.stats.pronosticsCount ? plural(next.stats.pronosticsCount, "prono") : "aucun prono"}`}
                href={adminUrl.match(next.id)}
              >
                <Tag>Ouvert</Tag>
              </AgendaRow>
            )}
            {live && (
              <AgendaRow
                date={String(live.year)}
                title={live.title}
                note='Édition affichée sur la page vélo'
                href={adminUrl.edition(live.id)}
              >
                <Tag $tone='ok'>En ligne</Tag>
              </AgendaRow>
            )}
            {!next && !live && (
              <li style={{ padding: 16 }}>Aucun match à venir et aucune édition vélo publiée.</li>
            )}
          </List>
        )}
      </Panel>
    </AdminLayout>
  );
}

export default adminPage(TodoPage);
