import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import styled from "styled-components";
import { adminUrl } from "../../lib/admin";
import { errorMessage } from "../../lib/api";
import {
  MATCH_STATUS_LABEL,
  adminApi,
  formatDate,
  formatScore,
  formatTime,
  matchTitle,
  needsResult,
  type Match,
} from "../../lib/five";
import { capitalize, plural } from "../../lib/text";
import { Button, Figure, Input, List, Message, Small, Tag, TeamName, color, desktop, font } from "../ds";

const Goals = styled.form`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;

  input {
    flex: none;
    width: 62px;
    padding: 0 4px;
    font: 800 26px/1 ${font.display};
    text-align: center;
  }

  button {
    flex: 1 1 auto;
  }

  > :last-child:is([role="alert"]) {
    flex-basis: 100%;
  }
`;

/** Score final d'un match. L'enregistrer distribue les points. */
export function ScoreForm({
  match,
  submitLabel,
  onSettled,
}: {
  match: Match;
  submitLabel: string;
  onSettled: (message: string) => void | Promise<void>;
}) {
  const [home, setHome] = useState(match.score ? String(match.score.home) : "");
  const [away, setAway] = useState(match.score ? String(match.score.away) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const unchanged = match.score !== null && home === String(match.score.home) && away === String(match.score.away);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const { message } = await adminApi.settleMatch(match.id, { scoreHome: Number(home), scoreAway: Number(away) });
      await onSettled(message);
    } catch (cause) {
      setError(errorMessage(cause));
    }

    setBusy(false);
  };

  const goals = (team: string, value: string, onChange: (value: string) => void) => (
    <Input
      inputMode='numeric'
      pattern='[0-9]{1,2}'
      title='Un nombre de buts'
      required
      autoComplete='off'
      value={value}
      aria-label={`Buts de ${team}`}
      onChange={(event) => onChange(event.target.value.trim())}
    />
  );

  return (
    <Goals onSubmit={submit}>
      {goals(match.home, home, setHome)}
      <span aria-hidden='true'>–</span>
      {goals(match.away, away, setAway)}
      <Button type='submit' $variant={match.score ? "second" : "primary"} disabled={busy || unchanged}>
        {busy ? "Un instant…" : submitLabel}
      </Button>
      {error && <Message tone='error'>{error}</Message>}
    </Goals>
  );
}

const Item = styled.li`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px 14px;
  position: relative;
  min-height: 64px;
  padding: 12px 16px;

  &:not(:first-child) {
    border-top: 1px solid ${color.border};
  }

  &[data-open="true"] {
    background: ${color.skySoft};
    box-shadow: inset 4px 0 ${color.primary};
  }

  .when {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-size: 16px;
    line-height: 1.2;
  }

  .when b {
    font: 700 20px/1.1 ${font.display};
  }

  .what {
    display: grid;
    gap: 2px;
    min-width: 0;
  }

  ${TeamName} {
    font-size: 23px;
  }

  /* Toute la ligne ouvre la fiche, sauf le formulaire de score. */
  a::after {
    content: "";
    position: absolute;
    inset: 0;
  }

  a:hover {
    color: ${color.primary};
  }

  form {
    position: relative;
    z-index: 1;
    grid-column: 1 / -1;
  }

  ${desktop} {
    grid-template-columns: minmax(0, 1fr) auto;

    form {
      grid-column: auto;
    }

    .main {
      display: grid;
      grid-template-columns: 92px minmax(0, 1fr);
      align-items: center;
      gap: 14px;
    }

    .when {
      display: grid;
      gap: 2px;
    }
  }
`;

/** Une ligne d'agenda : date, intitulé, détail, et l'état ou l'action à droite. */
export function AgendaRow({
  date,
  time,
  title,
  note,
  href,
  open,
  children,
}: {
  date: string;
  time?: string;
  title: string;
  note: string;
  href: string;
  open?: boolean;
  children?: ReactNode;
}) {
  return (
    <Item data-open={open}>
      <div className='main'>
        <span className='when'>
          <b>{date}</b>
          {time}
        </span>
        <span className='what'>
          <TeamName>
            <Link href={href}>{title}</Link>
          </TeamName>
          <Small $soft>{note}</Small>
        </span>
      </div>
      {children}
    </Item>
  );
}

function matchNote(match: Match): string {
  const count = match.stats.pronosticsCount;

  if (needsResult(match)) {
    return count > 0 ? `${plural(count, "prono")} en attente de points` : "Personne n’a donné de prono";
  }

  return [
    match.status === "finished" && MATCH_STATUS_LABEL.finished,
    match.venue,
    match.coefficient !== 1 && `points ×${String(match.coefficient).replace(".", ",")}`,
    count > 0 ? plural(count, "prono") : "aucun prono",
  ]
    .filter(Boolean)
    .join(", ");
}

/** Matchs à gérer. Un match joué sans score se remplit directement dans la liste. */
export function MatchList({
  matches,
  openId,
  onSettled,
}: {
  matches: Match[];
  openId?: string;
  onSettled: (message: string) => void | Promise<void>;
}) {
  return (
    <List>
      {matches.map((match) => (
        <AgendaRow
          key={match.id}
          date={capitalize(formatDate(match.kickoffAt))}
          time={formatTime(match.kickoffAt)}
          title={matchTitle(match)}
          note={capitalize(matchNote(match))}
          href={adminUrl.match(match.id)}
          open={match.id === openId}
        >
          {needsResult(match) ? (
            <ScoreForm match={match} submitLabel='Valider' onSettled={onSettled} />
          ) : match.status === "cancelled" ? (
            <Tag $tone='off'>Annulé</Tag>
          ) : match.score ? (
            <Figure>{formatScore(match.score)}</Figure>
          ) : (
            <span aria-hidden='true'>›</span>
          )}
        </AgendaRow>
      ))}
    </List>
  );
}
