import Link from "next/link";
import styled from "styled-components";
import { clubResult, RESULT } from "../../lib/clubMatches";
import { formatDate, formatScore, matchTitle, type Match } from "../../lib/five";
import type { AlbumSummary } from "../../lib/gallery";
import { capitalize, plural } from "../../lib/text";
import { Figure, List, Small, Tag, TeamName, color, desktop, radius } from "../ds";
import { Cover } from "./MatchScene";

export const matchUrl = (match: Match) => `/foot/match?id=${encodeURIComponent(match.id)}`;

/** Résultat vu de notre équipe ; rien pour un match entre deux autres équipes. */
export function ResultTag({ match }: { match: Match }) {
  const result = clubResult(match);
  return result && <Tag $tone={RESULT[result].tone}>{RESULT[result].label}</Tag>;
}

const Item = styled.li`
  border-bottom: 1px solid ${color.border};

  a {
    display: grid;
    grid-template-columns: 96px minmax(0, 1fr) auto;
    align-items: center;
    gap: 4px 14px;
    padding: 14px 0;
  }

  a:hover ${TeamName} {
    color: ${color.primary};
  }

  .cover {
    grid-row: 1 / span 2;
    aspect-ratio: 3 / 2;
    border-radius: ${radius.sm};
    overflow: hidden;
  }

  .title {
    display: grid;
    gap: 2px;
  }

  .notes {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 10px;
    grid-column: 2 / -1;
  }

  ${desktop} {
    a {
      grid-template-columns: 132px minmax(0, 1fr) auto 150px;
      gap: 8px 24px;
    }

    .cover {
      grid-row: auto;
    }

    .notes {
      display: grid;
      justify-items: start;
      grid-column: auto;
    }
  }
`;

/** Les matchs joués, avec leur photo quand il y en a une. */
export function GameList({ games }: { games: { match: Match; album: AlbumSummary | null }[] }) {
  return (
    <List>
      {games.map(({ match, album }, index) => (
        <Item key={match.id}>
          <Link href={matchUrl(match)}>
            <span className='cover'>
              <Cover url={album?.coverUrl} seed={index} />
            </span>
            <span className='title'>
              <Small $soft>{capitalize(formatDate(match.kickoffAt))}</Small>
              <TeamName>{matchTitle(match)}</TeamName>
            </span>
            <Figure>{match.score && formatScore(match.score)}</Figure>
            <span className='notes'>
              <ResultTag match={match} />
              {album && album.photoCount > 0 && <Small>{plural(album.photoCount, "photo")}</Small>}
            </span>
          </Link>
        </Item>
      ))}
    </List>
  );
}
