import { useState, type FormEvent } from "react";
import { errorMessage } from "../../lib/api";
import { Match, MatchFormPayload, MatchStatus, toDateTimeLocal } from "../../lib/five";
import { Banner, Button, ButtonRow, Field, FormGrid, FullWidth, Input, Select } from "../ui";
import Modal from "./Modal";

interface MatchFormProps {
  /** Match à modifier, ou `null` pour en programmer un nouveau. */
  match: Match | null;
  onSubmit: (payload: MatchFormPayload) => Promise<void>;
  onClose: () => void;
}

export default function MatchForm({ match, onSubmit, onClose }: MatchFormProps) {
  const [form, setForm] = useState({
    kickoffAt: match ? toDateTimeLocal(match.kickoffAt) : "",
    home: match?.home ?? "Bistouclette",
    away: match?.away ?? "",
    venue: match?.venue ?? "",
    coefficient: String(match?.coefficient ?? 1).replace(".", ","),
    status: match?.status ?? ("scheduled" as MatchStatus),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setField = (field: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      await onSubmit({
        ...form,
        home: form.home.trim(),
        away: form.away.trim(),
        venue: form.venue.trim(),
        coefficient: Number(form.coefficient.replace(",", ".")),
      });
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  };

  return (
    <Modal title={match ? "Modifier le match" : "Programmer un match"} onClose={onClose}>
      <FormGrid onSubmit={submit}>
        <Field>
          Équipe à domicile
          <Input value={form.home} onChange={(event) => setField("home", event.target.value)} required />
        </Field>
        <Field>
          Équipe à l’extérieur
          <Input
            value={form.away}
            onChange={(event) => setField("away", event.target.value)}
            placeholder='Ex. Team Nord'
            required
          />
        </Field>
        <Field>
          Coup d’envoi
          <Input
            type='datetime-local'
            value={form.kickoffAt}
            onChange={(event) => setField("kickoffAt", event.target.value)}
            required
          />
        </Field>
        <Field>
          Lieu (facultatif)
          <Input
            value={form.venue}
            onChange={(event) => setField("venue", event.target.value)}
            placeholder='Ex. Complexe Nord'
          />
        </Field>
        <Field>
          Coefficient de points
          <Input
            inputMode='decimal'
            pattern='[0-9]+(?:[,.][0-9]{1,2})?'
            title='Un nombre, par exemple 1 ou 1,5'
            value={form.coefficient}
            onChange={(event) => setField("coefficient", event.target.value)}
            required
          />
          <small>1 = barème normal. 2 = points doublés.</small>
        </Field>
        {/* Un match programmé est toujours « à venir » : le statut ne sert qu'à corriger. */}
        {match && (
          <Field>
            Statut
            <Select value={form.status} onChange={(event) => setField("status", event.target.value)}>
              <option value='scheduled'>À venir : pronostics ouverts</option>
              <option value='live'>En cours : pronostics fermés</option>
              <option value='finished'>Terminé</option>
              <option value='cancelled'>Annulé : aucun point</option>
            </Select>
          </Field>
        )}
        {error && (
          <FullWidth>
            <Banner $tone='danger' role='alert'>
              {error}
            </Banner>
          </FullWidth>
        )}
        <FullWidth>
          <ButtonRow $stackOnMobile>
            <Button type='submit' disabled={busy}>
              {busy ? "Enregistrement…" : match ? "Enregistrer" : "Programmer le match"}
            </Button>
            <Button type='button' $variant='secondary' onClick={onClose}>
              Annuler
            </Button>
          </ButtonRow>
        </FullWidth>
      </FormGrid>
    </Modal>
  );
}
