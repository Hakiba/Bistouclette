import styled from "styled-components";
import { countdownLabel, formatDate, formatTime, matchTitle } from "../../lib/five";
import type { Goals } from "../../lib/pronoDrafts";
import { capitalize } from "../../lib/text";
import type { PronoLine } from "../../lib/usePronos";
import { Message, Small, Tag, TeamName, TextLink, color, desktop, font } from "../ds";
import { ScoreStepper } from "./ScoreStepper";

const Item = styled.li`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  padding: 20px 0;
  border-bottom: 1px solid ${color.border};

  .when {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 10px;
  }

  .when strong {
    font: 700 22px/1.1 ${font.display};
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .when > ${Small} {
    flex-basis: 100%;
  }

  .duel {
    display: grid;
    gap: 8px;
  }

  .duel > div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .duel ${TeamName} {
    min-width: 0;
  }

  .state {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 2px 12px;
    min-height: 44px;
    font-size: 16px;
    line-height: 1.35;
  }

  .state strong {
    font-weight: 600;
  }

  .error {
    grid-column: 1 / -1;
  }

  ${desktop} {
    grid-template-columns: 160px minmax(0, 1fr) 160px;
    align-items: center;
    gap: 14px 24px;
    padding: 22px 0;

    .when {
      flex-direction: column;
      align-items: flex-start;
    }

    .when > ${Small} {
      flex-basis: auto;
    }

    .state {
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;
    }
  }
`;

interface MatchRowProps {
  line: PronoLine;
  busy: boolean;
  onStep: (side: keyof Goals, delta: 1 | -1) => void;
  onRemove: () => void;
  onCancel: () => void;
}

/** Un match à pronostiquer. La ligne dit toujours où en est le prono. */
export function MatchRow({ line, busy, onStep, onRemove, onCancel }: MatchRowProps) {
  const { match, goals, saved, dirty, error } = line;
  const started = goals.home !== null || goals.away !== null;
  const unchanged = saved !== null && !dirty;

  return (
    <Item aria-label={matchTitle(match)}>
      <div className='when'>
        <strong>
          {capitalize(formatDate(match.kickoffAt))} {formatTime(match.kickoffAt)}
        </strong>
        <span className='tags'>
          {match.coefficient > 1 && <Tag>Points ×{match.coefficient}</Tag>}
          <Tag $tone={isSoon(match.kickoffAt) ? "urgent" : "info"}>{countdownLabel(match.kickoffAt)}</Tag>
        </span>
        {match.venue && <Small $soft>{match.venue}</Small>}
      </div>
      <div className='duel'>
        {(["home", "away"] as const).map((side) => (
          <div key={side}>
            <TeamName>{match[side]}</TeamName>
            <ScoreStepper
              team={match[side]}
              value={goals[side]}
              saved={unchanged}
              disabled={busy}
              onStep={(delta) => onStep(side, delta)}
            />
          </div>
        ))}
      </div>
      <div className='state' aria-live='polite'>
        {unchanged ? (
          <>
            <strong>Prono enregistré</strong>
            <TextLink as='button' type='button' disabled={busy} onClick={onRemove}>
              Retirer
            </TextLink>
          </>
        ) : dirty ? (
          <>
            <strong>À enregistrer</strong>
            <TextLink as='button' type='button' disabled={busy} onClick={onCancel}>
              Annuler
            </TextLink>
          </>
        ) : (
          <Small $soft>{started ? "Il manque un score" : "Pas encore de prono"}</Small>
        )}
      </div>
      {error && (
        <div className='error'>
          <Message tone='error'>{error}</Message>
        </div>
      )}
    </Item>
  );
}

/** Moins de trois jours avant la clôture. */
const isSoon = (kickoffAt: string) => new Date(kickoffAt).getTime() - Date.now() < 3 * 24 * 3600 * 1000;
