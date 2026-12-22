import { useState } from "react";
import { toDateTimeLocal, type Match, type MatchFormPayload, type MatchStatus } from "../../lib/five";

type Values = {
  kickoffAt: string;
  home: string;
  away: string;
  venue: string;
  coefficient: string;
  status: MatchStatus;
  summary: string;
};

const initial = (match: Match | null): Values => ({
  kickoffAt: match ? toDateTimeLocal(match.kickoffAt) : "",
  home: match?.home ?? "Ball Lovers",
  away: match?.away ?? "",
  venue: match?.venue ?? "",
  coefficient: String(match?.coefficient ?? 1).replace(".", ","),
  status: match?.status ?? "scheduled",
  summary: match?.summary ?? "",
});

/**
 * Saisie d'un match, nouveau ou existant. Seuls les champs touchés sont gardés
 * à part : si le résultat est enregistré entre-temps, le statut suit.
 */
export function useMatchForm(match: Match | null) {
  const [edits, setEdits] = useState<Partial<Values>>({});
  const saved = initial(match);
  const values: Values = { ...saved, ...edits };

  const payload = (): MatchFormPayload => ({
    ...values,
    home: values.home.trim(),
    away: values.away.trim(),
    venue: values.venue.trim(),
    summary: values.summary.trim(),
    coefficient: Number(values.coefficient.replace(",", ".")),
  });

  return {
    values,
    set: <K extends keyof Values>(field: K, value: Values[K]) =>
      setEdits((current) => ({ ...current, [field]: value })),
    reset: () => setEdits({}),
    dirty: (Object.keys(edits) as (keyof Values)[]).some((field) => edits[field] !== saved[field]),
    payload,
  };
}

export type MatchFormState = ReturnType<typeof useMatchForm>;
