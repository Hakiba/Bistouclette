/*
| Scores choisis mais pas encore enregistrés. Ils survivent à la page de
| connexion : un visiteur ne perd pas ses pronos en créant son compte.
*/

export type Goals = { home: number | null; away: number | null };
export type Drafts = Record<string, Goals>;

const KEY = "bistouclette:pronos";

export const isComplete = (goals: Goals): goals is { home: number; away: number } =>
  goals.home !== null && goals.away !== null;

const isGoals = (value: any): value is Goals =>
  [value?.home, value?.away].every((goals) => goals === null || (Number.isInteger(goals) && goals >= 0));

export function readDrafts(): { drafts: Drafts; complete: number } {
  let drafts: Drafts = {};

  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
    drafts = Object.fromEntries(Object.entries(stored).filter((entry): entry is [string, Goals] => isGoals(entry[1])));
  } catch {
    // Stockage refusé ou illisible : on repart sans brouillon.
  }

  return { drafts, complete: Object.values(drafts).filter(isComplete).length };
}

export function writeDrafts(drafts: Drafts) {
  try {
    if (Object.keys(drafts).length > 0) {
      sessionStorage.setItem(KEY, JSON.stringify(drafts));
    } else {
      sessionStorage.removeItem(KEY);
    }
  } catch {
    // Navigation privée stricte : les pronos restent à l'écran, sans être gardés.
  }
}
