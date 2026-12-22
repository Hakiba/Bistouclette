import Link from "next/link";
import styled from "styled-components";
import { isClubTeam } from "../../lib/club";
import { formatLongKickoff, formatScore, matchTitle, type Match } from "../../lib/five";
import { capitalize } from "../../lib/text";
import { BigScore, Container, Figure, Jersey, Section, TeamName, TextLink, VisuallyHidden, color, desktop } from "../ds";

const Board = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  justify-items: center;
  gap: 16px 12px;
  text-align: center;

  .score {
    grid-column: 1 / -1;
    grid-row: 2;
  }

  .score p {
    margin: 0;
  }

  .team {
    display: grid;
    justify-items: center;
    gap: 8px;
  }

  ${desktop} {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 40px;

    .score {
      grid-column: 2;
      grid-row: 1;
    }

    ${TeamName} {
      font-size: 30px;
    }
  }
`;

const BackLink = styled(TextLink)`
  margin-bottom: 12px;
  color: ${color.surface};
`;

/** Affiche du match : les deux maillots et le score. */
export function MatchHeader({ match }: { match: Match }) {
  const team = (name: string) => (
    <div className='team'>
      <Jersey size={104} desktopSize={150} color={isClubTeam(name) ? "sky" : "white"} />
      <TeamName>{name}</TeamName>
    </div>
  );

  return (
    <Section $tone='pitch' $tight style={{ paddingTop: 20, paddingBottom: 44 }}>
      <Container>
        <BackLink as={Link} href='/foot'>
          Tous les matchs
        </BackLink>
        <VisuallyHidden as='h1'>{matchTitle(match)}</VisuallyHidden>
        <Board>
          {team(match.home)}
          <div className='score'>
            {match.score ? (
              <BigScore>{formatScore(match.score)}</BigScore>
            ) : (
              <Figure as='p' $size={40}>
                {match.status === "cancelled" ? "Annulé" : "À venir"}
              </Figure>
            )}
            <p>
              {capitalize(formatLongKickoff(match.kickoffAt))}
              {match.venue && `, ${match.venue}`}
            </p>
          </div>
          {team(match.away)}
        </Board>
      </Container>
    </Section>
  );
}
