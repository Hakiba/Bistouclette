import styled from "styled-components";
import type { AdminPlayer } from "../../lib/five";
import { Jersey, RankJersey, Tag, color, desktop, font } from "../ds";

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    padding: 10px 8px;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  th {
    border-block: 1px solid ${color.border};
    background: ${color.surfaceSoft};
    color: ${color.inkSoft};
    font-size: 15px;
    font-weight: 500;
  }

  tr + tr td {
    border-top: 1px solid ${color.border};
  }

  .shirt {
    width: 60px;
    padding-left: 16px;
    text-align: left;
  }

  .player {
    text-align: left;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .player b {
    display: inline-block;
    margin-right: 8px;
    font-weight: 600;
  }

  .player small {
    display: block;
    color: ${color.inkSoft};
    font-size: 15px;
  }

  .points {
    padding-right: 16px;
    font: 800 26px/1 ${font.display};
  }

  th.points {
    font: 500 15px/1.5 ${font.body};
  }

  .detail {
    display: none;
  }

  ${desktop} {
    .detail {
      display: table-cell;
    }

    .player .phone {
      display: none;
    }
  }
`;

/** Comptes du site, avec leur jeu. Sur téléphone le détail passe sous le nom. */
export function PlayerTable({ players }: { players: AdminPlayer[] }) {
  return (
    <Table>
      <thead>
        <tr>
          <th scope='col' className='shirt'>
            Rang
          </th>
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
            En attente
          </th>
          <th scope='col' className='points'>
            Points
          </th>
        </tr>
      </thead>
      <tbody>
        {players.map((player) => (
          <tr key={player.id}>
            <td className='shirt'>
              {player.rank === null ? (
                <Jersey size={44} color='white'>
                  –
                </Jersey>
              ) : (
                <RankJersey rank={player.rank} />
              )}
            </td>
            <td className='player'>
              <b>{player.displayName}</b>
              {player.role === "admin" && <Tag>Admin</Tag>}
              <small>{player.email}</small>
              <small className='phone'>
                {player.played} joués, {player.exact} exacts, {player.pending} en attente
              </small>
            </td>
            <td className='detail'>{player.played}</td>
            <td className='detail'>{player.exact}</td>
            <td className='detail'>{player.pending}</td>
            <td className='points'>{player.points}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
