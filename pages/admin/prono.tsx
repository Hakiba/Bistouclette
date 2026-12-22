import { useCallback, useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import ConfirmDialog from "../../components/ConfirmDialog";
import AdminShell from "../../components/admin/AdminShell";
import MatchCard from "../../components/admin/MatchCard";
import MatchForm from "../../components/admin/MatchForm";
import {
  Badge,
  Banner,
  Button,
  ButtonRow,
  EmptyState,
  Field,
  Panel,
  PanelHeader,
  Section,
  Select,
  Spinner,
  Tab,
  TabBar,
  Table,
  TableWrapper,
} from "../../components/ui";
import { ApiError, errorMessage } from "../../lib/api";
import {
  AdminOverview,
  AdminPlayer,
  GRADE_LABEL,
  GRADE_TONE,
  Match,
  MatchFormPayload,
  adminApi,
  formatKickoff,
  isUpcoming,
  needsResult,
  sortByKickoff,
} from "../../lib/five";

/*
|--------------------------------------------------------------------------
| Administration de BistouProno
|--------------------------------------------------------------------------
|
| Les matchs sont rangés selon ce qu'il reste à faire : résultats à saisir
| d'abord, puis matchs à venir, puis matchs passés.
|
*/

const MatchList = styled.div`
  display: grid;
  gap: 10px;
`;

const TABS = [
  { id: "matches", label: "Matchs" },
  { id: "pronostics", label: "Pronostics" },
  { id: "leaderboard", label: "Classement" },
  { id: "players", label: "Joueurs" },
] as const;

/** Nombre de matchs passés affichés avant « Voir tous ». */
const PAST_PREVIEW = 5;

type Feedback = { tone: "success" | "danger"; message: string } | null;
type PendingAction = { kind: "delete" | "cancel" | "reopen"; match: Match } | null;

export default function AdminPronoPage() {
  const [denied, setDenied] = useState(false);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [players, setPlayers] = useState<AdminPlayer[] | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("matches");
  // `undefined` : fermé ; `null` : nouveau match.
  const [formMatch, setFormMatch] = useState<Match | null | undefined>(undefined);
  const [pronosticFilter, setPronosticFilter] = useState("all");
  const [showAllPast, setShowAllPast] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const fail = useCallback((error: unknown) => {
    if (error instanceof ApiError && (error.isAuthError || error.isForbidden)) {
      setDenied(true);
    }
    setFeedback({ tone: "danger", message: errorMessage(error) });
  }, []);

  const load = useCallback(async () => {
    try {
      setOverview(await adminApi.overview());
    } catch (error) {
      fail(error);
    }
  }, [fail]);

  const loadPlayers = useCallback(async () => {
    try {
      setPlayers((await adminApi.players()).players);
    } catch (error) {
      fail(error);
    }
  }, [fail]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (tab === "players" && players === null) {
      loadPlayers();
    }
  }, [tab, players, loadPlayers]);

  const matches = useMemo(() => sortByKickoff(overview?.matches ?? [], "desc"), [overview]);
  const matchById = useMemo(() => new Map(matches.map((match) => [match.id, match])), [matches]);
  const waiting = matches.filter((match) => needsResult(match));
  const upcoming = sortByKickoff(matches.filter((match) => isUpcoming(match) && !needsResult(match)));
  const past = matches.filter((match) => !isUpcoming(match));

  const filteredPronostics = useMemo(() => {
    const pronostics = overview?.pronostics ?? [];
    return pronosticFilter === "all"
      ? pronostics
      : pronostics.filter((pronostic) => pronostic.matchId === pronosticFilter);
  }, [overview, pronosticFilter]);

  const refresh = async (message: string) => {
    setFeedback({ tone: "success", message });
    // Rechargés à la prochaine ouverture de l'onglet : les points ont pu changer.
    setPlayers(null);
    await load();
  };

  const runAction = async (action: () => Promise<{ message: string }>) => {
    setBusy(true);
    setFeedback(null);

    try {
      await refresh((await action()).message);
      return true;
    } catch (error) {
      fail(error);
      return false;
    } finally {
      setBusy(false);
    }
  };

  // Les erreurs remontent au formulaire, qui les affiche dans la fenêtre.
  const submitMatch = async (payload: MatchFormPayload) => {
    const { message } = formMatch
      ? await adminApi.updateMatch(formMatch.id, payload)
      : await adminApi.createMatch(payload);
    setFormMatch(undefined);
    await refresh(message);
  };

  const confirmPendingAction = async () => {
    if (!pendingAction) {
      return;
    }

    const { kind, match } = pendingAction;

    await runAction(() => {
      if (kind === "delete") {
        return adminApi.deleteMatch(match.id);
      }

      if (kind === "cancel") {
        return adminApi.cancelMatch(match.id);
      }

      return adminApi.reopenMatch(match.id);
    });

    setPendingAction(null);
  };

  const confirmCopy = useMemo(() => {
    if (!pendingAction) {
      return { title: "", message: "", label: "" };
    }

    const label = `${pendingAction.match.home} — ${pendingAction.match.away}`;

    if (pendingAction.kind === "delete") {
      return {
        title: "Supprimer ce match ?",
        message: `« ${label} » et tous les pronostics associés seront supprimés. Cette action est définitive.`,
        label: "Supprimer",
      };
    }

    if (pendingAction.kind === "cancel") {
      return {
        title: "Annuler ce match ?",
        message: `« ${label} » ne rapportera aucun point : les pronostics déjà posés sont conservés mais ne comptent plus.`,
        label: "Annuler le match",
      };
    }

    return {
      title: "Rouvrir les pronostics ?",
      message: `Le résultat de « ${label} » sera effacé et les points retirés du classement. Les joueurs pourront de nouveau pronostiquer.`,
      label: "Rouvrir",
    };
  }, [pendingAction]);

  const renderMatches = (items: Match[]) => (
    <MatchList>
      {items.map((match) => (
        <MatchCard
          // Le score fait partie de la clé : la saisie repart du résultat enregistré.
          key={`${match.id}-${match.status}-${match.score?.home}-${match.score?.away}`}
          match={match}
          busy={busy}
          onEdit={() => setFormMatch(match)}
          onSettle={(score) => runAction(() => adminApi.settleMatch(match.id, score))}
          onShowPronostics={() => {
            setPronosticFilter(match.id);
            setTab("pronostics");
          }}
          onAction={(kind) => setPendingAction({ kind, match })}
        />
      ))}
    </MatchList>
  );

  return (
    <AdminShell
      section='/admin/prono'
      title='BistouProno'
      description='Matchs, résultats et pronostics.'
      denied={denied}
      action={
        <Button type='button' onClick={() => setFormMatch(null)}>
          Programmer un match
        </Button>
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
        <TabBar role='tablist' aria-label='Sections de BistouProno'>
          {TABS.map(({ id, label }) => (
            <Tab key={id} type='button' role='tab' aria-selected={tab === id} $active={tab === id} onClick={() => setTab(id)}>
              {label}
            </Tab>
          ))}
        </TabBar>
      </Section>

      {!overview && !feedback && (
        <Section>
          <Panel>
            <ButtonRow role='status'>
              <Spinner aria-hidden='true' />
              <span>Chargement…</span>
            </ButtonRow>
          </Panel>
        </Section>
      )}

      {overview && tab === "matches" && (
        <>
          {waiting.length > 0 && (
            <Section>
              <Panel>
                <PanelHeader>
                  <h2>Résultats à saisir</h2>
                  <Badge $tone='warning'>{waiting.length}</Badge>
                </PanelHeader>
                {renderMatches(waiting)}
              </Panel>
            </Section>
          )}

          <Section>
            <Panel>
              <PanelHeader>
                <h2>À venir</h2>
              </PanelHeader>
              {upcoming.length > 0 ? renderMatches(upcoming) : <EmptyState>Aucun match programmé.</EmptyState>}
            </Panel>
          </Section>

          {past.length > 0 && (
            <Section>
              <Panel>
                <PanelHeader>
                  <h2>Matchs passés</h2>
                </PanelHeader>
                {renderMatches(showAllPast ? past : past.slice(0, PAST_PREVIEW))}
                {!showAllPast && past.length > PAST_PREVIEW && (
                  <ButtonRow style={{ marginTop: 14 }}>
                    <Button type='button' $small $variant='secondary' onClick={() => setShowAllPast(true)}>
                      Voir les {past.length} matchs
                    </Button>
                  </ButtonRow>
                )}
              </Panel>
            </Section>
          )}
        </>
      )}

      {overview && tab === "pronostics" && (
        <Section>
          <Panel>
            <PanelHeader>
              <h2>Pronostics</h2>
              <span>{filteredPronostics.length} pronostic(s)</span>
            </PanelHeader>

            <Field style={{ maxWidth: 460, marginBottom: 16 }}>
              Filtrer par match
              <Select
                value={pronosticFilter}
                onChange={(event) => setPronosticFilter(event.target.value)}
              >
                <option value='all'>Tous les matchs</option>
                {matches.map((match) => (
                  <option key={match.id} value={match.id}>
                    {match.home} — {match.away} ({formatKickoff(match.kickoffAt)})
                  </option>
                ))}
              </Select>
            </Field>

            {filteredPronostics.length === 0 ? (
              <EmptyState>Aucun pronostic enregistré pour cette sélection.</EmptyState>
            ) : (
              <TableWrapper>
                <Table>
                  <thead>
                    <tr>
                      <th scope='col'>Joueur</th>
                      <th scope='col'>Match</th>
                      <th scope='col' className='numeric'>
                        Pronostic
                      </th>
                      <th scope='col' className='numeric'>
                        Résultat
                      </th>
                      <th scope='col'>Issue</th>
                      <th scope='col' className='numeric'>
                        Points
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPronostics.map((pronostic) => {
                      const match = matchById.get(pronostic.matchId);

                      return (
                        <tr key={pronostic.id}>
                          <td>{pronostic.player}</td>
                          <td>{match ? `${match.home} — ${match.away}` : "Match supprimé"}</td>
                          <td className='numeric'>
                            {pronostic.scoreHome} - {pronostic.scoreAway}
                          </td>
                          <td className='numeric'>
                            {match?.score ? `${match.score.home} - ${match.score.away}` : "—"}
                          </td>
                          <td>
                            {pronostic.grade ? (
                              <Badge $tone={GRADE_TONE[pronostic.grade]}>
                                {GRADE_LABEL[pronostic.grade]}
                              </Badge>
                            ) : (
                              <Badge>En attente</Badge>
                            )}
                          </td>
                          <td className='numeric'>
                            {pronostic.points === null ? "—" : `+${pronostic.points}`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </TableWrapper>
            )}
          </Panel>
        </Section>
      )}

      {overview && tab === "leaderboard" && (
        <Section>
          <Panel>
            <PanelHeader>
              <h2>Classement</h2>
              <span>3 pts par score exact, 1 pt par bon résultat</span>
            </PanelHeader>
            {overview.leaderboard.length === 0 ? (
              <EmptyState>Le classement s’ouvrira dès les premiers résultats.</EmptyState>
            ) : (
            <TableWrapper>
              <Table>
                <thead>
                  <tr>
                    <th scope='col'>#</th>
                    <th scope='col'>Joueur</th>
                    <th scope='col' className='numeric'>
                      Points
                    </th>
                    <th scope='col' className='numeric'>
                      Joués
                    </th>
                    <th scope='col' className='numeric'>
                      Scores exacts
                    </th>
                    <th scope='col' className='numeric'>
                      Réussite
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {overview.leaderboard.map((entry) => (
                    <tr key={entry.userId}>
                      <td>{entry.rank}</td>
                      <td>{entry.displayName}</td>
                      <td className='numeric'>{entry.points}</td>
                      <td className='numeric'>{entry.played}</td>
                      <td className='numeric'>{entry.exact}</td>
                      <td className='numeric'>{entry.successRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </TableWrapper>
            )}
          </Panel>
        </Section>
      )}

      {tab === "players" && (
        <Section>
          <Panel>
            <PanelHeader>
              <h2>Joueurs</h2>
              <span>{players?.length ?? 0} compte(s)</span>
            </PanelHeader>

            {players === null ? (
              <ButtonRow>
                <Spinner aria-hidden='true' />
                <span>Chargement des joueurs…</span>
              </ButtonRow>
            ) : players.length === 0 ? (
              <EmptyState>Aucun compte enregistré.</EmptyState>
            ) : (
              <TableWrapper>
                <Table>
                  <thead>
                    <tr>
                      <th scope='col'>Joueur</th>
                      <th scope='col'>Email</th>
                      <th scope='col'>Rôle</th>
                      <th scope='col' className='numeric'>
                        Rang
                      </th>
                      <th scope='col' className='numeric'>
                        Points
                      </th>
                      <th scope='col' className='numeric'>
                        Joués
                      </th>
                      <th scope='col' className='numeric'>
                        Scores exacts
                      </th>
                      <th scope='col' className='numeric'>
                        En attente
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {players.map((player) => (
                      <tr key={player.id}>
                        <td>{player.displayName}</td>
                        <td>{player.email}</td>
                        <td>
                          <Badge $tone={player.role === "admin" ? "info" : "neutral"}>
                            {player.role}
                          </Badge>
                        </td>
                        <td className='numeric'>{player.rank ?? "—"}</td>
                        <td className='numeric'>{player.points}</td>
                        <td className='numeric'>{player.played}</td>
                        <td className='numeric'>{player.exact}</td>
                        <td className='numeric'>{player.pending}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrapper>
            )}
          </Panel>
        </Section>
      )}

      {formMatch !== undefined && (
        <MatchForm match={formMatch} onSubmit={submitMatch} onClose={() => setFormMatch(undefined)} />
      )}

      <ConfirmDialog
        open={pendingAction !== null}
        title={confirmCopy.title}
        message={confirmCopy.message}
        confirmLabel={confirmCopy.label}
        busy={busy}
        onConfirm={confirmPendingAction}
        onCancel={() => setPendingAction(null)}
      />
    </AdminShell>
  );
}
