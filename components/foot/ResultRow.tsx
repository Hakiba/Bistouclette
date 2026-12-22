import Link from "next/link";
import styled from "styled-components";
import { formatDate, formatScore, type Grade, type Match, type Pronostic } from "../../lib/five";
import { capitalize } from "../../lib/text";
import { Figure, Small, Tag, TeamName, color, desktop, type TagTone } from "../ds";

const VERDICT: Record<Grade, { label: string; tone: TagTone }> = {
  exact: { label: "Score exact", tone: "urgent" },
  outcome: { label: "Bon résultat", tone: "ok" },
  missed: { label: "À côté", tone: "off" },
};

/** Ce qu'un prono a rapporté, en mots et en points. */
export function VerdictTag({ grade, points }: { grade: Grade; points: number | null }) {
  const { label, tone } = VERDICT[grade];
  return <Tag $tone={tone}>{points ? `${label}, +${points}` : `${label}, 0 pt`}</Tag>;
}

const Item = styled.li`
  border-bottom: 1px solid ${color.border};

  a {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 8px 12px;
    padding: 16px 0;
  }

  a:hover ${TeamName} {
    color: ${color.primary};
  }

  .date,
  .verdict {
    grid-column: 1 / -1;
  }

  ${TeamName} {
    font-size: 22px;
  }

  .away {
    text-align: right;
  }

  .verdict {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 12px;
  }

  ${desktop} {
    a {
      grid-template-columns: 96px minmax(0, 1fr) auto minmax(0, 1fr) 190px;
      gap: 14px;
    }

    .date,
    .verdict {
      grid-column: auto;
    }

    .home {
      text-align: right;
    }

    .away {
      text-align: left;
    }

    .verdict {
      flex-direction: column;
      align-items: flex-end;
    }
  }
`;

/** Score final, prono du joueur et points gagnés. Ouvre la page du match. */
export function ResultRow({ match, mine, connected }: { match: Match; mine: Pronostic | null; connected: boolean }) {
  return (
    <Item>
      <Link href={`/foot/match?id=${encodeURIComponent(match.id)}`}>
        <Small $soft className='date'>
          {capitalize(formatDate(match.kickoffAt))}
        </Small>
        <TeamName className='home'>{match.home}</TeamName>
        <Figure>{match.score ? formatScore(match.score) : "–"}</Figure>
        <TeamName className='away'>{match.away}</TeamName>
        <span className='verdict'>
          {match.status === "cancelled" ? (
            <Tag $tone='off'>Match annulé</Tag>
          ) : mine?.grade ? (
            <VerdictTag grade={mine.grade} points={mine.points} />
          ) : (
            connected && <Tag $tone='off'>Sans prono</Tag>
          )}
          {mine && (
            <Small>Ton prono : {formatScore({ home: mine.scoreHome, away: mine.scoreAway })}</Small>
          )}
        </span>
      </Link>
    </Item>
  );
}
