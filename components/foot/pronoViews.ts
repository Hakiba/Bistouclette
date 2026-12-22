import { isUpcoming, sortByKickoff, type Match } from "../../lib/five";

/** Onglets de BistouProno. Chacun a son adresse, pour être partagé. */
export const PRONO_VIEWS = [
  { id: "pronos", label: "Pronos" },
  { id: "resultats", label: "Résultats" },
  { id: "classement", label: "Classement" },
] as const;

export type PronoView = (typeof PRONO_VIEWS)[number]["id"];

export const pronoUrl = (view: PronoView) => (view === "pronos" ? "/prono" : `/prono?vue=${view}`);

export const parseView = (value: unknown): PronoView =>
  PRONO_VIEWS.find((view) => view.id === value)?.id ?? "pronos";

export const playedOrCancelled = (matches: Match[]) =>
  sortByKickoff(matches.filter((match) => !isUpcoming(match)), "desc");
