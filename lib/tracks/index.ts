import type { LatLon } from "../gpx";
import track2023 from "./bistouclette-2023.json";

/*
|--------------------------------------------------------------------------
| Parcours dessinés sur le relief
|--------------------------------------------------------------------------
|
| Un parcours est préparé à partir du fichier GPX (`build.ts`) : étapes
| simplifiées, profils d'altitude et image du relief. Les coordonnées sont en
| pixels de cette image. L'administration enregistre le parcours avec son bloc ;
| celui de 2023 est livré avec le site.
|
*/

export type TrackStage = {
  from: string;
  to: string;
  /** Kilomètre du départ, pour retrouver la coupe en rouvrant le fichier. */
  start?: number;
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
  /** Latitude et longitude. */
  at: LatLon;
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
  "/BISTOUCLETTE_2023.gpx": track2023 as unknown as Track,
};

export const TRACK_2023 = TRACKS["/BISTOUCLETTE_2023.gpx"];

export const findTrack = (gpx: string | undefined): Track | null => (gpx && TRACKS[gpx]) || null;
