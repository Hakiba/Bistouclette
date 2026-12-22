import styled from "styled-components";
import { formatPoints, type PlayerStats } from "../../lib/five";
import { Figure, Jersey, TeamName, type JerseyColor } from "../ds";

const Steps = styled.ol`
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
  text-align: center;

  li {
    display: grid;
    flex: 1 1 0;
    justify-items: center;
    gap: 6px;
    min-width: 0;
    max-width: 190px;
  }

  /* Lu dans l'ordre du classement, montré avec le premier au centre. */
  li:nth-child(1) {
    flex-grow: 1.15;
    order: 2;
    padding-bottom: 36px;
  }

  li:nth-child(2) {
    order: 1;
  }

  li:nth-child(3) {
    order: 3;
  }

  ${TeamName} {
    display: grid;
    align-items: center;
    min-height: 2.1em;
    max-width: 100%;
    font-size: 21px;
  }
`;

const SHIRTS: { color: JerseyColor; size: number; desktopSize: number }[] = [
  { color: "highlight", size: 116, desktopSize: 190 },
  { color: "sky", size: 92, desktopSize: 150 },
  { color: "white", size: 92, desktopSize: 150 },
];

/** Les trois premiers du classement, avec leur maillot. */
export function Podium({ players }: { players: PlayerStats[] }) {
  return (
    <Steps>
      {players.slice(0, 3).map((player, index) => (
        <li key={player.userId}>
          <Jersey {...SHIRTS[index]}>{player.rank}</Jersey>
          <TeamName>{player.displayName}</TeamName>
          <Figure>{formatPoints(player.points)}</Figure>
        </li>
      ))}
    </Steps>
  );
}
