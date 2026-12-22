import type { Track, TrackPlace } from ".";
import { cleanPlace, distanceBetween, type LatLon, type Route } from "../gpx";
import { MAP_FOCUS, MAP_HEIGHT, MAP_WIDTH, type Relief } from "../relief";

/*
|--------------------------------------------------------------------------
| Du fichier GPX au parcours affiché
|--------------------------------------------------------------------------
|
| `measure` lit une fois les distances et altitudes ; `buildTrack` refait la
| carte à chaque étape coupée, fusionnée ou renommée. Une étape commence à un
| indice de point ; elle partage ce point avec la précédente, sauf si le
| fichier change de tracé à cet endroit.
|
*/

export const MAX_STAGES = 20;
export const MAX_PLACES = 40;

export type Measured = Route & {
  /** Kilomètres depuis le départ, pour chaque point. */
  distances: number[];
  /** Altitude lissée, tous les `step` kilomètres. */
  heights: number[];
  step: number;
  total: number;
};

export type StageDraft = { start: number; from: string; to: string };
export type PlaceDraft = { name: string; kind: "place" | "summit"; at: LatLon };

export function measure(route: Route, relief: Relief): Measured {
  const { points } = route;
  const breaks = new Set(route.breaks);
  const distances = [0];
  for (let index = 1; index < points.length; index++) {
    // Un trajet entre deux tracés (train, voiture) ne compte pas.
    distances.push(distances[index - 1] + (breaks.has(index) ? 0 : distanceBetween(points[index - 1], points[index])));
  }

  const total = distances[distances.length - 1];
  const step = Math.min(0.1, Math.max(total / 300, 0.005));
  const elevations = route.elevations ?? points.map(relief.altitude);
  const raw: number[] = [];
  let next = 1;
  for (let index = 0; index <= Math.floor(total / step); index++) {
    const distance = index * step;
    while (next < points.length - 1 && distances[next] < distance) next++;
    const length = distances[next] - distances[next - 1];
    const part = length > 0 ? Math.min(1, Math.max(0, (distance - distances[next - 1]) / length)) : 0;
    raw.push(elevations[next - 1] * (1 - part) + elevations[next] * part);
  }

  // Moyenne sur 900 m : le GPS et le relief tremblent, la montée non.
  const heights = raw.map((_, index) => {
    const around = raw.slice(Math.max(0, index - 4), index + 5);
    return around.reduce((sum, value) => sum + value, 0) / around.length;
  });

  return { ...route, distances, heights, step, total };
}

export const heightAt = ({ heights, step }: Measured, distance: number) =>
  heights[Math.min(heights.length - 1, Math.max(0, Math.round(distance / step)))];

/** Point du tracé le plus proche de cette distance. */
export function pointAt({ distances }: Measured, distance: number): number {
  let low = 0;
  let high = distances.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (distances[middle] < distance) low = middle + 1;
    else high = middle;
  }
  return low > 0 && distance - distances[low - 1] < distances[low] - distance ? low - 1 : low;
}

/** Lieu nommé le plus proche, et sa distance en kilomètres. */
export function nearest(places: { name: string; at: LatLon }[], at: LatLon) {
  let best: { name: string; distance: number } | null = null;
  for (const place of places) {
    const distance = distanceBetween(place.at, at);
    if (!best || distance < best.distance) best = { name: place.name, distance };
  }
  return best;
}

/** Une étape par tracé du fichier, nommée d'après son titre ou les lieux voisins. */
export function defaultStages(route: Route): StageDraft[] {
  // Un GPX en dizaines de morceaux vient d'un GPS qui a perdu le signal, pas d'autant d'étapes.
  const starts = route.breaks.length > MAX_STAGES ? [0] : route.breaks;
  const close = (index: number) => {
    const found = nearest(route.waypoints, route.points[index]);
    return found && found.distance < 3 ? found.name : "";
  };

  return starts.map((start, index) => {
    const end = (starts[index + 1] ?? route.points.length) - 1;
    const title = starts.length === route.breaks.length ? route.names[index] : "";
    const [, from = "", to = ""] = title.match(/\bde (.+?) à (.+)$/i) ?? [];
    return { start, from: cleanPlace(from) || close(start), to: cleanPlace(to) || close(end) };
  });
}

/** Retrouve les étapes d'un parcours déjà enregistré ; `null` s'il ne correspond plus au fichier. */
export function restoreStages(route: Measured, track: Track): StageDraft[] | null {
  const names = track.stages.map(({ from, to }) => ({ from, to }));

  if (track.stages.every((stage) => stage.start !== undefined)) {
    return names.map((name, index) => {
      const start = track.stages[index].start ?? 0;
      // Au changement de tracé, deux points ont la même distance : le bon est celui qui ouvre le tracé.
      const opening = route.breaks.find((point) => Math.abs(route.distances[point] - start) < 0.002);
      return { ...name, start: opening ?? pointAt(route, start) };
    });
  }

  const stages = defaultStages(route);
  return stages.length === names.length ? stages.map((stage, index) => ({ ...stage, ...names[index] })) : null;
}

const byName = <T extends { name: string }>(places: T[]) =>
  places.filter((place, index) => places.findIndex((other) => other.name === place.name) === index);

/** Lieux proposés : ceux du fichier et ceux de la carte enregistrée, qui restent cochés. */
export function defaultPlaces(
  route: Route,
  relief: Relief,
  stages: StageDraft[],
  saved: Track | null,
): (PlaceDraft & { shown: boolean })[] {
  const files = route.waypoints.map((place) => ({ ...place, kind: "place" as const }));

  if (saved) {
    const kept = saved.places.flatMap(({ name, kind, at }) => (kind === "town" ? [] : [{ name, kind, at }]));
    return byName([...kept, ...files]).map((place) => ({
      ...place,
      shown: kept.some((other) => other.name === place.name),
    }));
  }

  // Au départ, quelques noms bien espacés : la carte reste lisible.
  const taken = stages.flatMap((stage, index) => [
    relief.project(route.points[stage.start]),
    relief.project(route.points[stageEnd(route, stages, index)]),
  ]);
  let count = 0;
  return byName(files).map((place) => {
    const [x, y] = relief.project(place.at);
    const shown = count < 6 && taken.every(([px, py]) => Math.hypot(px - x, py - y) > 130);
    if (shown) {
      count += 1;
      taken.push([x, y]);
    }
    return { ...place, shown };
  });
}

/** Indice du dernier point de l'étape. */
export function stageEnd(route: Route, stages: StageDraft[], index: number): number {
  const next = stages[index + 1]?.start;
  if (next === undefined) return route.points.length - 1;
  return route.breaks.includes(next) ? next - 1 : next;
}

type Point = [number, number];

/** Simplification de Douglas-Peucker : on ne garde que les points qui se voient. */
function simplify(points: Point[], tolerance: number): Point[] {
  const kept = new Uint8Array(points.length);
  kept[0] = kept[points.length - 1] = 1;
  const pending: [number, number][] = [[0, points.length - 1]];

  for (let range = pending.pop(); range; range = pending.pop()) {
    const [first, last] = range;
    const [ax, ay] = points[first];
    const [dx, dy] = [points[last][0] - ax, points[last][1] - ay];
    const length = dx * dx + dy * dy;
    let farthest = 0;
    let split = -1;
    for (let index = first + 1; index < last; index++) {
      const [px, py] = [points[index][0] - ax, points[index][1] - ay];
      const along = length ? Math.min(1, Math.max(0, (px * dx + py * dy) / length)) : 0;
      const away = Math.hypot(px - along * dx, py - along * dy);
      if (away > farthest) {
        farthest = away;
        split = index;
      }
    }
    if (farthest > tolerance) {
      kept[split] = 1;
      pending.push([first, split], [split, last]);
    }
  }

  return points.filter((_, index) => kept[index]);
}

type Box = { left: number; right: number; top: number; bottom: number };

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** Place chaque nom du côté où il couvre le moins le tracé, les maillots et les autres noms. */
function placeLabels(
  labels: { name: string; kind: TrackPlace["kind"]; at: LatLon }[],
  relief: Relief,
  path: Point[],
  badges: number[][],
): TrackPlace[] {
  const taken: Box[] = badges.map(([x, y]) => ({ left: x - 40, right: x + 40, top: y - 40, bottom: y + 40 }));
  const [left, top, width, height] = MAP_FOCUS;

  return labels.map(({ name, kind, at }) => {
    const [x, y] = relief.project(at).map(Math.round);
    const size = kind === "town" ? 42 : 29;
    const gap = kind === "town" ? 22 : 18;
    const length = name.length * size * 0.44;
    const options: Pick<TrackPlace, "dx" | "dy" | "anchor">[] = [
      { dx: 0, dy: -gap - 6, anchor: "middle" },
      { dx: 0, dy: gap + size * 0.8, anchor: "middle" },
      { dx: gap, dy: size * 0.33, anchor: "start" },
      { dx: -gap, dy: size * 0.33, anchor: "end" },
      { dx: gap * 0.6, dy: -gap - 6, anchor: "end" },
      { dx: -gap * 0.6, dy: -gap - 6, anchor: "start" },
      { dx: gap * 0.6, dy: gap + size * 0.8, anchor: "end" },
      { dx: -gap * 0.6, dy: gap + size * 0.8, anchor: "start" },
    ];

    const scored = options.map((option) => {
      const start =
        x + option.dx - (option.anchor === "middle" ? length / 2 : option.anchor === "end" ? length : 0);
      const box: Box = {
        left: start,
        right: start + length,
        top: y + option.dy - size * 0.75,
        bottom: y + option.dy + size * 0.2,
      };
      const area = (box.right - box.left) * (box.bottom - box.top);
      const visible = overlap(box, { left: left + 10, right: left + width - 10, top: top + 10, bottom: top + height - 10 });
      const crossed = path.filter(
        ([px, py]) => px > box.left - 6 && px < box.right + 6 && py > box.top - 6 && py < box.bottom + 6,
      ).length;
      const covered = taken.reduce((sum, other) => sum + overlap(box, other), 0) / area;
      return { option, box, cost: crossed + covered * 300 + ((area - visible) / area) * 500 };
    });
    const best = scored.reduce((a, b) => (b.cost < a.cost ? b : a));

    taken.push(best.box);
    return { name, kind, x, y, dx: Math.round(best.option.dx), dy: Math.round(best.option.dy), anchor: best.option.anchor, at };
  });
}

/** Mesures d'une étape, pour l'administration. */
export function stageFigures(route: Measured, stages: StageDraft[], index: number) {
  const from = route.distances[stages[index].start];
  const to = route.distances[stageEnd(route, stages, index)];
  const heights = route.heights.slice(Math.floor(from / route.step), Math.floor(to / route.step) + 1);
  const climb = heights.reduce(
    (sum, height, step) => sum + (step > 0 ? Math.max(0, height - heights[step - 1]) : 0),
    0,
  );
  return { distance: to - from, highest: Math.max(...heights), climb, heights };
}

/** « 8,4 » sur une petite distance, « 84 » sinon. */
export const roundDistance = (value: number) => (value < 10 ? Math.round(value * 10) / 10 : Math.round(value));

export function buildTrack(
  route: Measured,
  relief: Relief,
  input: { title: string; relief: string; stages: StageDraft[]; places: PlaceDraft[] },
): Track {
  const { stages, places } = input;
  const projected = route.points.map(relief.project);
  const breaks = new Set(route.breaks);

  const drawn = stages.map((stage, index) => {
    const end = stageEnd(route, stages, index);
    const { distance, highest, heights } = stageFigures(route, stages, index);
    // Un morceau par tracé du fichier : pas de trait droit entre deux tracés.
    const pieces: Point[][] = [];
    for (let point = stage.start; point <= end; point++) {
      if (point === stage.start || breaks.has(point)) pieces.push([]);
      pieces[pieces.length - 1].push(projected[point]);
    }
    const lines = pieces.filter((piece) => piece.length > 1).map((piece) => simplify(piece, 0.9));
    const samples = Math.min(240, Math.max(40, Math.round(distance * 2)));

    return {
      from: stage.from.trim() || "Départ",
      to: stage.to.trim() || "Arrivée",
      start: Math.round(route.distances[stage.start] * 1000) / 1000,
      distance: roundDistance(distance),
      highest: Math.round(highest / 10) * 10,
      path: lines.map((line) => `M${line.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join("L")}`).join(""),
      badge: projected[pointAt(route, route.distances[stage.start] + distance / 2)].map(Math.round),
      profile: Array.from({ length: samples }, (_, sample) =>
        Math.round(heights[Math.round((sample / (samples - 1)) * (heights.length - 1))]),
      ),
    };
  });

  const towns = drawn
    .flatMap((stage, index) => [
      { name: stage.from, at: route.points[stages[index].start] },
      { name: stage.to, at: route.points[stageEnd(route, stages, index)] },
    ])
    // L'arrivée d'une étape est le départ de la suivante : un seul nom sur la carte.
    .filter((town, index, all) => all.findIndex((other) => other.name === town.name) === index);
  const others = places.filter((place) => !towns.some((town) => town.name === place.name));

  return {
    title: input.title.trim(),
    relief: input.relief,
    size: [MAP_WIDTH, MAP_HEIGHT],
    focus: MAP_FOCUS,
    stages: drawn,
    places: placeLabels(
      [...towns.map((town) => ({ ...town, kind: "town" as const })), ...others],
      relief,
      projected.filter((_, index) => index % Math.max(1, Math.round(projected.length / 4000)) === 0),
      drawn.map((stage) => stage.badge),
    ),
  };
}
