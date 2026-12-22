import { useState } from "react";
import { errorMessage } from "../../lib/api";
import { adminApi, matchTitle, type Match } from "../../lib/five";
import { Button, Confirm, Row } from "../ds";

type Kind = "delete" | "cancel" | "reopen";

const COPY: Record<Kind, { title: string; message: (label: string) => string; label: string }> = {
  delete: {
    title: "Supprimer ce match ?",
    message: (label) => `${label} et tous ses pronos seront supprimés. On ne peut pas revenir en arrière.`,
    label: "Supprimer",
  },
  cancel: {
    title: "Annuler ce match ?",
    message: (label) => `${label} ne rapportera aucun point. Les pronos déjà donnés sont gardés.`,
    label: "Annuler le match",
  },
  reopen: {
    title: "Rouvrir les pronos ?",
    message: (label) => `Le résultat de ${label} sera effacé et les points retirés du classement.`,
    label: "Rouvrir",
  },
};

/** Actions qui changent les points ou effacent un match, chacune confirmée. */
export function MatchActions({ match, onDone }: { match: Match; onDone: (message: string, kind: Kind) => Promise<void> }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const settled = match.status === "finished" || match.status === "cancelled";

  const run = async () => {
    if (!kind) return;
    setBusy(true);
    setError(null);

    try {
      const action = { delete: adminApi.deleteMatch, cancel: adminApi.cancelMatch, reopen: adminApi.reopenMatch }[kind];
      await onDone((await action(match.id)).message, kind);
      setKind(null);
    } catch (cause) {
      setError(errorMessage(cause));
    }

    setBusy(false);
  };

  return (
    <>
      <Row>
        {settled && (
          <Button type='button' $variant='second' onClick={() => setKind("reopen")}>
            Rouvrir les pronos
          </Button>
        )}
        {match.status !== "cancelled" && (
          <Button type='button' $variant='danger' onClick={() => setKind("cancel")}>
            Annuler le match
          </Button>
        )}
        <Button type='button' $variant='danger' onClick={() => setKind("delete")}>
          Supprimer
        </Button>
      </Row>
      {kind && (
        <Confirm
          title={COPY[kind].title}
          message={COPY[kind].message(matchTitle(match))}
          confirmLabel={COPY[kind].label}
          busy={busy}
          error={error}
          onConfirm={run}
          onCancel={() => {
            setError(null);
            setKind(null);
          }}
        />
      )}
    </>
  );
}
