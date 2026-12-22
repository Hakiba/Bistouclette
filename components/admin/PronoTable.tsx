import styled from "styled-components";
import { formatScore } from "../../lib/five";
import { color, font } from "../ds";

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    padding: 11px 6px;
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  th {
    color: ${color.inkSoft};
    font-size: 15px;
    font-weight: 500;
  }

  tr + tr td,
  thead + tbody td {
    border-top: 1px solid ${color.border};
  }

  .wide {
    text-align: left;
    line-height: 1.3;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .score {
    font: 800 22px/1 ${font.display};
  }

  th:first-child,
  td:first-child {
    padding-left: 16px;
  }

  th:last-child,
  td:last-child {
    padding-right: 16px;
  }
`;

type Line = {
  key: string | number;
  player: string;
  match?: string;
  scoreHome: number;
  scoreAway: number;
  points: number | null;
};

/** Pronos des joueurs, avec les points gagnés quand le match est joué. */
export function PronoTable({ lines }: { lines: Line[] }) {
  return (
    <Table>
      <thead>
        <tr>
          <th scope='col' className='wide'>
            Joueur
          </th>
          <th scope='col'>Prono</th>
          <th scope='col'>Points</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line) => (
          <tr key={line.key}>
            <td className='wide'>
              {line.player}
              {line.match && (
                <>
                  <br />
                  <small style={{ color: color.inkSoft, fontSize: 15 }}>{line.match}</small>
                </>
              )}
            </td>
            <td className='score'>{formatScore({ home: line.scoreHome, away: line.scoreAway })}</td>
            <td>{line.points === null ? "à venir" : line.points > 0 ? `+${line.points}` : "0"}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
