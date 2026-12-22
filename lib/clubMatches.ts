import { isClubTeam } from "./club";
import type { AlbumSummary } from "./gallery";
import { sortByKickoff, type Match } from "./five";
import type { TagTone } from "../components/ds/Tag";

/* Les matchs vus du côté de notre équipe, pour les pages Foot. */

type Result = "win" | "draw" | "loss";

export const RESULT: Record<Result, { label: string; tone: TagTone }> = {
  win: { label: "Victoire", tone: "ok" },
  draw: { label: "Match nul", tone: "off" },
  loss: { label: "Défaite", tone: "off" },
};

const clubSide = (match: Match): "home" | "away" | null =>
  isClubTeam(match.home) ? "home" : isClubTeam(match.away) ? "away" : null;

/** Résultat de notre équipe ; `null` si elle ne joue pas ou si le score manque. */
export function clubResult(match: Match): Result | null {
  const side = clubSide(match);

  if (!side || !match.score || match.status !== "finished") {
    return null;
  }

  return match.outcome === "draw" ? "draw" : match.outcome === side ? "win" : "loss";
}

/** Les pronos portent aussi sur d'autres équipes : la page Foot ne garde que nos matchs. */
export const clubMatches = (matches: Match[]) => matches.filter((match) => clubSide(match) !== null);

export const playedMatches = (matches: Match[]) =>
  sortByKickoff(matches.filter((match) => match.status === "finished" && match.score), "desc");

export const nextMatch = (matches: Match[]): Match | null =>
  sortByKickoff(matches.filter((match) => match.open))[0] ?? null;

export function clubRecord(matches: Match[]) {
  const record = { win: 0, draw: 0, loss: 0, goals: 0 };

  for (const match of matches) {
    const result = clubResult(match);
    const side = clubSide(match);

    if (result && side && match.score) {
      record[result]++;
      record.goals += match.score[side];
    }
  }

  return record;
}

export const albumOf = (match: Match, albums: AlbumSummary[]) =>
  albums.find((album) => album.matchId === match.id && album.photoCount > 0) ??
  albums.find((album) => album.matchId === match.id) ??
  null;
