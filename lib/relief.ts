import type { LatLon } from "./gpx";

/*
|--------------------------------------------------------------------------
| Fond de carte en relief
|--------------------------------------------------------------------------
|
| Les altitudes viennent des « Terrain Tiles », des images publiques où la
| couleur code la hauteur. On les assemble autour du parcours, puis on dessine
| l'ombrage dans le navigateur : ni compte, ni clé, ni service de cartes.
|
*/

const TILES = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium";
const TILE = 256;
/** Niveau de détail maximal ; au-delà, la source a trop de tuiles vides. */
const MAX_ZOOM = 13;

/** Taille de l'image, celle qu'attend `RouteMap`. */
export const MAP_WIDTH = 1880;
export const MAP_HEIGHT = 1160;
/** Partie montrée sur téléphone. Le parcours est à gauche : sur ordinateur, la fiche couvre la droite. */
export const MAP_FOCUS = [173, 10, 983, 1140];
/** Place laissée au parcours, avec de la marge pour les noms. */
const ROUTE_WIDTH = 780;
const ROUTE_HEIGHT = 900;
const CENTER = { x: 665, y: 580 };

export type Relief = {
  image: Blob;
  /** Position en pixels dans l'image. */
  project: (at: LatLon) => [number, number];
  /** Altitude en mètres. */
  altitude: (at: LatLon) => number;
};

/** Projection de Mercator, le monde entier entre 0 et 1. */
const mercator = ([lat, lon]: LatLon): [number, number] => [
  (lon + 180) / 360,
  (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2,
];

/** Tuile absente ou vide à la source : inutile d'insister à ce niveau de détail. */
class MissingTile extends Error {}

/** Une connexion coupée est retentée une fois ; au-delà, mieux vaut le dire que faire attendre. */
async function fetchTile(url: string): Promise<Response> {
  const attempt = () => fetch(url, { signal: AbortSignal.timeout(12000) });
  return attempt().catch(attempt);
}

async function loadTile(zoom: number, x: number, y: number): Promise<ImageData> {
  const response = await fetchTile(`${TILES}/${zoom}/${x}/${y}.png`);
  if (!response.ok) throw new MissingTile();
  // Les couleurs sont des mesures : le navigateur ne doit pas les corriger.
  const bitmap = await createImageBitmap(await response.blob(), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
  const canvas = document.createElement("canvas");
  canvas.width = TILE;
  canvas.height = TILE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("canvas");
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return context.getImageData(0, 0, TILE, TILE);
}

/** Assemble les tuiles couvrant une zone, et sait lire l'altitude entre deux mesures. */
async function loadTerrain(zoom: number, left: number, top: number, right: number, bottom: number) {
  const count = 2 ** zoom;
  const clamp = (value: number) => Math.min(count - 1, Math.max(0, Math.floor(value)));
  const [x0, x1, y0, y1] = [clamp(left * count), clamp(right * count), clamp(top * count), clamp(bottom * count)];
  const width = (x1 - x0 + 1) * TILE;
  const height = (y1 - y0 + 1) * TILE;
  const heights = new Float32Array(width * height);
  const jobs: { x: number; y: number }[] = [];

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) jobs.push({ x, y });
  }

  // Six à la fois : au-delà, un téléphone en 4G n'y gagne rien.
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const { x, y } = job;
        const { data } = await loadTile(zoom, x, y);
        // Une tuile sans mesure est toute noire : ce serait un trou de 32 km de profondeur.
        if (data.every((value, index) => index % 4 === 3 || value === 0)) throw new MissingTile();
        for (let row = 0; row < TILE; row++) {
          const target = ((y - y0) * TILE + row) * width + (x - x0) * TILE;
          for (let column = 0; column < TILE; column++) {
            const pixel = (row * TILE + column) * 4;
            heights[target + column] = data[pixel] * 256 + data[pixel + 1] + data[pixel + 2] / 256 - 32768;
          }
        }
      }
    }),
  );

  return (worldX: number, worldY: number) => {
    const x = Math.min(width - 1.001, Math.max(0, (worldX * count - x0) * TILE - 0.5));
    const y = Math.min(height - 1.001, Math.max(0, (worldY * count - y0) * TILE - 0.5));
    const column = Math.floor(x);
    const row = Math.floor(y);
    const [fx, fy] = [x - column, y - row];
    const at = row * width + column;
    return (
      (heights[at] * (1 - fx) + heights[at + 1] * fx) * (1 - fy) +
      (heights[at + width] * (1 - fx) + heights[at + width + 1] * fx) * fy
    );
  };
}

/** Teintes de la plaine au sommet, réparties sur les altitudes de la carte. */
const SHADES: [number, number, number, number][] = [
  [0, 233, 240, 201],
  [0.12, 211, 230, 168],
  [0.27, 175, 212, 136],
  [0.42, 140, 192, 122],
  [0.58, 116, 171, 114],
  [0.72, 168, 185, 138],
  [0.87, 230, 220, 188],
  [1, 255, 255, 255],
];
const SEA = [176, 216, 240];
const SHADOW = [32, 48, 96];

/** 256 teintes prêtes à lire : le dessin parcourt deux millions de points. */
function palette(): number[][] {
  return Array.from({ length: 256 }, (_, index) => {
    const level = index / 255;
    const next = Math.max(1, SHADES.findIndex(([stop]) => stop >= level));
    const [low, high] = [SHADES[next - 1], SHADES[next]];
    const part = (level - low[0]) / (high[0] - low[0]);
    return [1, 2, 3].map((channel) => low[channel] + (high[channel] - low[channel]) * part);
  });
}

function draw(heights: Float32Array, metersPerPixel: number): Promise<Blob> {
  const sample = heights.filter((_, index) => index % 97 === 0).sort();
  const low = Math.max(0, sample[Math.floor(sample.length * 0.01)]);
  const span = Math.max(350, sample[Math.floor(sample.length * 0.997)] - low);
  // Un pays plat est accentué, la haute montagne adoucie : le relief se lit dans les deux cas.
  const slope = (2.6 * Math.min(3, Math.max(0.3, 1100 / span))) / metersPerPixel / 2;
  const light = [-0.55, -0.55, 0.63].map((value) => value / Math.hypot(0.55, 0.55, 0.63));
  const colors = palette();
  const canvas = document.createElement("canvas");
  canvas.width = MAP_WIDTH;
  canvas.height = MAP_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  const image = context.createImageData(MAP_WIDTH, MAP_HEIGHT);

  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const at = y * MAP_WIDTH + x;
      const height = heights[at];
      const sea = height <= 0;
      const dx = sea ? 0 : (heights[at + (x < MAP_WIDTH - 1 ? 1 : 0)] - heights[at - (x > 0 ? 1 : 0)]) * slope;
      const dy =
        sea ? 0 : (heights[at + (y < MAP_HEIGHT - 1 ? MAP_WIDTH : 0)] - heights[at - (y > 0 ? MAP_WIDTH : 0)]) * slope;
      const facing = (-dx * light[0] - dy * light[1] + light[2]) / Math.sqrt(1 + dx * dx + dy * dy) / light[2];
      const shade = Math.min(1.4, Math.max(0.35, facing));
      const base = sea ? SEA : colors[Math.round(Math.min(1, Math.max(0, (height - low) / span)) * 255)];

      for (let channel = 0; channel < 3; channel++) {
        image.data[at * 4 + channel] =
          shade < 1
            ? base[channel] * shade + SHADOW[channel] * (1 - shade) * 0.75
            : base[channel] + (255 - base[channel]) * (shade - 1) * 0.9;
      }
      image.data[at * 4 + 3] = 255;
    }
  }

  context.putImageData(image, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("canvas"))), "image/jpeg", 0.76),
  );
}

/** Le meilleur niveau de détail disponible : un cran de moins à chaque tuile manquante. */
async function loadBestTerrain(zoom: number, box: [number, number, number, number]) {
  for (let level = zoom; ; level--) {
    try {
      return await loadTerrain(level, ...box);
    } catch (cause) {
      if (!(cause instanceof MissingTile) || level <= Math.max(2, zoom - 3)) throw cause;
    }
  }
}

/** Prépare la carte cadrée sur ces points. */
export async function loadRelief(points: LatLon[]): Promise<Relief> {
  const world = points.map(mercator);
  let [left, top, right, bottom] = [1, 1, 0, 0];
  for (const [x, y] of world) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }

  // Pixels pour la largeur du monde. Un parcours minuscule n'est pas grossi à l'infini.
  const scale = Math.min(ROUTE_WIDTH / (right - left || 1e-9), ROUTE_HEIGHT / (bottom - top || 1e-9), TILE * 2 ** 14);
  const originX = (left + right) / 2 - CENTER.x / scale;
  const originY = (top + bottom) / 2 - CENTER.y / scale;
  const zoom = Math.min(MAX_ZOOM, Math.max(2, Math.floor(Math.log2(scale / TILE) + 0.35)));
  const latitude = points[Math.floor(points.length / 2)][0];

  try {
    const height = await loadBestTerrain(zoom, [
      originX,
      originY,
      originX + MAP_WIDTH / scale,
      originY + MAP_HEIGHT / scale,
    ]);
    const heights = new Float32Array(MAP_WIDTH * MAP_HEIGHT);
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        heights[y * MAP_WIDTH + x] = height(originX + x / scale, originY + y / scale);
      }
    }

    return {
      image: await draw(heights, (40075016 * Math.cos((latitude * Math.PI) / 180)) / scale),
      project: (at) => {
        const [x, y] = mercator(at);
        return [(x - originX) * scale, (y - originY) * scale];
      },
      altitude: (at) => height(...mercator(at)),
    };
  } catch {
    throw new Error("Le fond de carte n’a pas pu être chargé. Vérifie ta connexion et réessaie.");
  }
}
