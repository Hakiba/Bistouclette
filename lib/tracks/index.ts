import track2023 from "./bistouclette-2023.json";

/*
|--------------------------------------------------------------------------
| Parcours dessinés sur le relief
|--------------------------------------------------------------------------
|
| Un parcours est préparé à partir du fichier GPX : étapes simplifiées, profils
| d'altitude et image du relief. Les coordonnées sont en pixels de cette image.
| Un GPX qui n'est pas dans cette liste s'affiche avec sa photo de carte.
|
*/

export type TrackStage = {
  from: string;
  to: string;
  /** Kilomètres. */
  distance: number;
  /** Point le plus haut, en mètres. */
  highest: number;
  /** Tracé, au format `d` d'un chemin SVG. */
  path: string;
  /** Endroit du maillot numéroté. */
  badge: number[];
  /** Altitudes à intervalle régulier, en mètres. */
  profile: number[];
};

export type TrackPlace = {
  name: string;
  /** Les villes d'étape et les sommets restent nommés sur téléphone, pas les autres lieux. */
  kind: "town" | "place" | "summit";
  x: number;
  y: number;
  dx: number;
  dy: number;
  anchor: "start" | "middle" | "end";
};

export type Track = {
  title: string;
  relief: string;
  size: number[];
  /** Cadrage serré sur le parcours : x, y, largeur, hauteur. */
  focus: number[];
  stages: TrackStage[];
  places: TrackPlace[];
};

const TRACKS: Record<string, Track> = {
  "/BISTOUCLETTE_2023.gpx": track2023 as Track,
};

export const TRACK_2023 = TRACKS["/BISTOUCLETTE_2023.gpx"];

export const findTrack = (gpx: string | undefined): Track | null => (gpx && TRACKS[gpx]) || null;
