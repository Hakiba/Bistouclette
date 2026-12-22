import styled from "styled-components";
import type { PlayerStats } from "../../lib/five";
import { RankJersey, color, desktop, font } from "../ds";

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    padding: 9px 6px;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  th {
    color: ${color.inkSoft};
    font-size: 15px;
    font-weight: 500;
  }

  td {
    border-top: 1px solid ${color.border};
    font-weight: 500;
  }

  th:first-child,
  td:first-child {
    width: 56px;
    text-align: left;
  }

  .player {
    text-align: left;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }

  .points {
    font: 800 26px/1 ${font.display};
  }

  tr[data-mine="true"] td {
    border-block: 2px solid ${color.primary};
    background: ${color.skySoft};
  }

  tr[data-mine="true"] .player {
    font-weight: 700;
  }

  .detail {
    display: none;
  }

  ${desktop} {
    &[data-detailed="true"] .detail {
      display: table-cell;
    }
  }
`;

interface LeaderboardProps {
  players: PlayerStats[];
  userId?: number;
  /** Ajoute matchs joués, scores exacts et réussite, sur ordinateur. */
  detailed?: boolean;
}

/** Classement du jeu. Le maillot porte le rang, jaune pour le premier. */
export function Leaderboard({ players, userId, detailed = false }: LeaderboardProps) {
  return (
    <Table data-detailed={detailed}>
      <thead>
        <tr>
          <th scope='col'>Rang</th>
          <th scope='col' className='player'>
            Joueur
          </th>
          <th scope='col' className='detail'>
            Joués
          </th>
          <th scope='col' className='detail'>
            Exacts
          </th>
          <th scope='col' className='detail'>
            Réussite
          </th>
          <th scope='col'>Points</th>
        </tr>
      </thead>
      <tbody>
        {players.map((player) => {
          const mine = player.userId === userId;

          return (
            <tr key={player.userId} data-mine={mine}>
              <td>
                <RankJersey rank={player.rank} mine={mine} />
              </td>
              <td className='player'>
                {player.displayName}
                {mine && " (toi)"}
              </td>
              <td className='detail'>{player.played}</td>
              <td className='detail'>{player.exact}</td>
              <td className='detail'>{player.successRate} %</td>
              <td className='points'>{player.points}</td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
