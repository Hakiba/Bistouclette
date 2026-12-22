import { useState, type FormEvent } from "react";
import styled from "styled-components";
import { MATCH_STATUS_LABEL, Match, formatKickoff, needsResult } from "../../lib/five";
import { Badge, Button, Input, bp, shrinkable, theme } from "../ui";
import ActionMenu, { MenuAction } from "./ActionMenu";

const Card = styled.article<{ $highlight: boolean }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border: 1px solid ${({ $highlight }) => ($highlight ? "rgba(179, 115, 10, 0.4)" : theme.border)};
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.7);

  h3 {
    margin: 0;
    font-size: 1.05rem;
    ${shrinkable};
  }

  p {
    margin: 4px 0 0;
    color: ${theme.inkSoft};
    font-size: 0.9rem;
    ${shrinkable};
  }

  /* Le résultat passe dessous ; le menu reste en haut à droite. */
  @media (max-width: ${bp.md}) {
    grid-template-columns: minmax(0, 1fr) auto;

    > .result {
      grid-row: 2;
      grid-column: 1 / -1;
    }
  }
`;

const LinkButton = styled.button`
  padding: 0;
  border: none;
  background: none;
  color: ${theme.primary};
  font: inherit;
  font-weight: 700;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`;

const ScoreForm = styled.form`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;

  input {
    width: 64px;
    text-align: center;
  }
`;

const Score = styled.strong`
  font-size: 1.3rem;
  font-variant-numeric: tabular-nums;
`;

interface MatchCardProps {
  match: Match;
  busy: boolean;
  onEdit: () => void;
  onSettle: (score: { scoreHome: number; scoreAway: number }) => Promise<boolean>;
  onShowPronostics: () => void;
  onAction: (kind: "delete" | "cancel" | "reopen") => void;
}

export default function MatchCard({ match, busy, onEdit, onSettle, onShowPronostics, onAction }: MatchCardProps) {
  const waiting = needsResult(match);
  const [editing, setEditing] = useState(false);
  const [home, setHome] = useState(match.score ? String(match.score.home) : "");
  const [away, setAway] = useState(match.score ? String(match.score.away) : "");
  const count = match.stats.pronosticsCount;
  const label = `${match.home} — ${match.away}`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    if (await onSettle({ scoreHome: Number(home), scoreAway: Number(away) })) {
      setEditing(false);
    }
  };

  const settled = match.status === "finished" || match.status === "cancelled";
  const actions: MenuAction[] = [{ label: "Modifier le match", onSelect: onEdit }];

  if (!waiting && !editing) {
    actions.push({ label: match.score ? "Corriger le résultat" : "Saisir le résultat", onSelect: () => setEditing(true) });
  }
  if (settled) {
    actions.push({ label: "Rouvrir les pronostics", onSelect: () => onAction("reopen") });
  }
  if (match.status !== "cancelled") {
    actions.push({ label: "Annuler le match", danger: true, onSelect: () => onAction("cancel") });
  }
  actions.push({ label: "Supprimer", danger: true, onSelect: () => onAction("delete") });

  return (
    <Card $highlight={waiting}>
      <div>
        <h3>{label}</h3>
        <p>
          {formatKickoff(match.kickoffAt)}
          {match.venue && ` · ${match.venue}`}
          {match.coefficient !== 1 && ` · points ×${String(match.coefficient).replace(".", ",")}`}
          {" · "}
          {count > 0 ? (
            <LinkButton type='button' onClick={onShowPronostics}>
              {count} pronostic{count > 1 ? "s" : ""}
            </LinkButton>
          ) : (
            "aucun pronostic"
          )}
        </p>
      </div>

      <div className='result'>
        {waiting || editing ? (
          <ScoreForm onSubmit={submit}>
            <Input
              type='number'
              min='0'
              required
              value={home}
              aria-label={`Score de ${match.home}`}
              onChange={(event) => setHome(event.target.value)}
            />
            <span aria-hidden='true'>–</span>
            <Input
              type='number'
              min='0'
              required
              value={away}
              aria-label={`Score de ${match.away}`}
              onChange={(event) => setAway(event.target.value)}
            />
            <Button type='submit' $small disabled={busy}>
              Valider
            </Button>
            {editing && (
              <Button type='button' $small $variant='ghost' onClick={() => setEditing(false)}>
                Annuler
              </Button>
            )}
          </ScoreForm>
        ) : match.score ? (
          <Score>
            {match.score.home} – {match.score.away}
          </Score>
        ) : (
          <Badge $tone={match.status === "cancelled" ? "danger" : match.open ? "info" : "neutral"}>
            {match.open ? "Pronostics ouverts" : MATCH_STATUS_LABEL[match.status]}
          </Badge>
        )}
      </div>

      <ActionMenu label={`Actions pour ${label}`} actions={actions} />
    </Card>
  );
}
