import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, errorMessage } from "./api";
import { fiveApi, type FivePayload, type Match, type PlayerContext, type Pronostic } from "./five";
import { isComplete, readDrafts, writeDrafts, type Drafts, type Goals } from "./pronoDrafts";
import { useResource } from "./useResource";

export type PronoLine = {
  match: Match;
  goals: Goals;
  saved: Pronostic | null;
  /** Le score affiché est complet et diffère de celui enregistré. */
  dirty: boolean;
  error: string | null;
};

const EMPTY: Goals = { home: null, away: null };

/**
 * Le jeu côté joueur : matchs, brouillons et enregistrement groupé.
 *
 * Un match sans prono commence vide, jamais à 0 – 0 : sinon on ne sait pas si
 * le joueur a répondu. Un échec ne touche que sa ligne et garde la saisie.
 */
export function usePronos() {
  const { data, error, reload } = useResource<FivePayload>(fiveApi.page);
  // `undefined` : identique au serveur. Sert après un enregistrement, sans relire toute la page.
  const [savedMe, setSavedMe] = useState<PlayerContext | undefined>();
  const [drafts, setDrafts] = useState<Drafts>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const me = savedMe ?? data?.me ?? null;

  useEffect(() => setDrafts(readDrafts().drafts), []);

  const updateDrafts = useCallback((change: (current: Drafts) => Drafts) => {
    setDrafts((current) => {
      const next = change(current);
      writeDrafts(next);
      return next;
    });
  }, []);

  // Un match commencé entre-temps ne prend plus de prono : son brouillon n'a plus de sens.
  useEffect(() => {
    if (data) {
      const open = new Set(data.matches.filter((match) => match.open).map((match) => match.id));
      updateDrafts((all) => Object.fromEntries(Object.entries(all).filter(([id]) => open.has(id))));
    }
  }, [data, updateDrafts]);

  const mine = useMemo(() => new Map(me?.pronostics.map((item) => [item.matchId, item])), [me]);

  const lineOf = (match: Match): PronoLine => {
    const saved = mine.get(match.id) ?? null;
    const goals = drafts[match.id] ?? (saved ? { home: saved.scoreHome, away: saved.scoreAway } : EMPTY);

    return {
      match,
      goals,
      saved,
      dirty: isComplete(goals) && (goals.home !== saved?.scoreHome || goals.away !== saved?.scoreAway),
      error: errors[match.id] ?? null,
    };
  };

  const forget = (matchId: string) => {
    updateDrafts(({ [matchId]: _dropped, ...rest }) => rest);
    setErrors(({ [matchId]: _dropped, ...rest }) => rest);
  };

  const step = (line: PronoLine, side: keyof Goals, delta: 1 | -1) => {
    const max = data?.rules.maxGoals ?? 30;
    const current = line.goals[side];
    // Le premier appui, sur + ou sur −, pose un zéro.
    const next = current === null ? 0 : Math.min(max, Math.max(0, current + delta));

    setNotice(null);
    setErrors(({ [line.match.id]: _dropped, ...rest }) => rest);
    updateDrafts((all) => ({ ...all, [line.match.id]: { ...line.goals, [side]: next } }));
  };

  /** Enregistre toutes les lignes prêtes. Renvoie `false` si la session a expiré. */
  const saveAll = async (lines: PronoLine[]): Promise<boolean> => {
    setBusy(true);
    setNotice(null);
    let count = 0;

    try {
      for (const { match, goals, dirty } of lines) {
        if (!dirty || !isComplete(goals)) continue;

        try {
          const { me: updated } = await fiveApi.savePronostic({
            matchId: match.id,
            scoreHome: goals.home,
            scoreAway: goals.away,
          });
          setSavedMe(updated);
          forget(match.id);
          count++;
        } catch (cause) {
          if (cause instanceof ApiError && cause.isAuthError) return false;
          setErrors((current) => ({ ...current, [match.id]: errorMessage(cause) }));
        }
      }
    } finally {
      setBusy(false);
      if (count > 0) setNotice(count > 1 ? `${count} pronos enregistrés.` : "Prono enregistré.");
    }

    return true;
  };

  const remove = async ({ match, saved }: PronoLine) => {
    if (!saved) return;
    setBusy(true);
    setNotice(null);

    try {
      const { me: updated } = await fiveApi.removePronostic(saved.id);
      setSavedMe(updated);
      forget(match.id);
      setNotice("Prono retiré.");
    } catch (cause) {
      setErrors((current) => ({ ...current, [match.id]: errorMessage(cause) }));
    } finally {
      setBusy(false);
    }
  };

  return { data, me, error, reload, busy, notice, mine, lineOf, step, saveAll, remove, forget };
}
