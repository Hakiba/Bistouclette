import { useState, type FormEvent } from "react";
import { errorMessage } from "../../lib/api";
import { adminApi, type AdminPronostic, type Match } from "../../lib/five";
import { plural } from "../../lib/text";
import { useUnsavedGuard } from "../../lib/useUnsavedGuard";
import { Button, Message, Panel, PanelBody, Stack, Tag } from "../ds";
import { MatchActions } from "./MatchActions";
import { MatchFields } from "./MatchFields";
import { PronoTable } from "./PronoTable";
import { useMatchForm } from "./useMatchForm";

/** Enregistre un match et prévient si l'on quitte la page sans l'avoir fait. */
export function useMatchSave(match: Match | null, onSaved: (message: string, match: Match) => void | Promise<void>) {
  const form = useMatchForm(match);
  const release = useUnsavedGuard(form.dirty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);

    try {
      const { match: saved } = match
        ? await adminApi.updateMatch(match.id, form.payload())
        : await adminApi.createMatch(form.payload());
      release();
      await onSaved(match ? "Match enregistré." : "Match programmé. Les pronos sont ouverts.", saved);
      form.reset();
    } catch (cause) {
      setError(errorMessage(cause));
    }

    setBusy(false);
  };

  return { form, busy, error, save, release };
}

interface MatchEditorProps {
  /** `null` pour programmer un match. */
  match: Match | null;
  pronostics: AdminPronostic[];
  onSaved: (message: string, match: Match) => Promise<void>;
  onAction: (message: string, kind: "delete" | "cancel" | "reopen") => Promise<void>;
}

/** Match à venir : ses réglages, puis les pronos déjà donnés. */
export function MatchEditor({ match, pronostics, onSaved, onAction }: MatchEditorProps) {
  const { form, busy, error, save, release } = useMatchSave(match, onSaved);

  return (
    <Panel
      flush
      title={match ? `${match.home} – ${match.away}` : "Nouveau match"}
      aside={match && <Tag $tone={match.open ? "info" : "off"}>{match.open ? "Ouvert" : "Fermé"}</Tag>}
    >
      <PanelBody
        as='form'
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void save();
        }}
      >
        <MatchFields form={form} isNew={!match} />
        {error && <Message tone='error'>{error}</Message>}
        <Button type='submit' $block disabled={busy || (match !== null && !form.dirty)}>
          {busy ? "Un instant…" : match ? "Enregistrer" : "Programmer le match"}
        </Button>
      </PanelBody>
      {match && (
        <>
          {pronostics.length > 0 && (
            <PronoTable
              lines={pronostics.map((item) => ({ ...item, key: item.id }))}
            />
          )}
          <PanelBody>
            <Stack $gap={3}>
              <span>
                {pronostics.length === 0 ? "Personne n’a encore donné de prono." : `${plural(pronostics.length, "prono")} pour ce match.`}
              </span>
              <MatchActions
                match={match}
                onDone={async (message, kind) => {
                  release();
                  await onAction(message, kind);
                }}
              />
            </Stack>
          </PanelBody>
        </>
      )}
    </Panel>
  );
}
