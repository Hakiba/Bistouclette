import { useState } from "react";
import { AdminLayout, AdminStatus, adminPage } from "../../components/admin/AdminLayout";
import { PlayerTable } from "../../components/admin/PlayerTable";
import { Field, Panel, PanelBody, Small } from "../../components/ds";
import { adminApi } from "../../lib/five";
import { plural } from "../../lib/text";
import { useResource } from "../../lib/useResource";

const loadPlayers = () =>
  adminApi
    .players()
    // Le classement d'abord, puis les comptes qui n'ont pas encore joué.
    .then(({ players }) => players.sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || 0));

/** Compare sans tenir compte des accents ni des majuscules. */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function PlayersPage() {
  const { data: players, error, reload } = useResource(loadPlayers);
  const [search, setSearch] = useState("");
  const found = players?.filter((player) =>
    plain(`${player.displayName} ${player.username} ${player.email}`).includes(plain(search.trim())),
  );

  return (
    <AdminLayout
      section='players'
      title='Joueurs'
      status={players && <Small $soft>{plural(players.length, "compte")}</Small>}
    >
      <Panel flush>
        <PanelBody>
          {found ? (
            <Field
              label='Chercher un joueur'
              type='search'
              placeholder='Nom ou email'
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          ) : (
            <AdminStatus loading='Chargement des joueurs…' error={error} onRetry={reload} />
          )}
          {found?.length === 0 && <span role='status'>Aucun compte ne correspond.</span>}
        </PanelBody>
        {found && found.length > 0 && <PlayerTable players={found} />}
      </Panel>
    </AdminLayout>
  );
}

export default adminPage(PlayersPage);
