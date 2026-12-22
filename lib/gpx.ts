/*
|--------------------------------------------------------------------------
| Lecture et écriture de fichiers GPX
|--------------------------------------------------------------------------
|
| Tout se passe dans le navigateur de l'administrateur. Un parcours est une
| seule suite de points ; `breaks` donne l'indice où commence chaque tracé du
| fichier, là où deux points voisins ne sont pas reliés.
|
*/

export type LatLon = [number, number];

export type Route = {
  points: LatLon[];
  /** Altitudes du fichier, `null` s'il n'en contient pas. */
  elevations: number[] | null;
  /** Début de chaque tracé, à partir de 0. */
  breaks: number[];
  /** Nom de chaque tracé, dans le même ordre. */
  names: string[];
  /** Lieux nommés dans le fichier. */
  waypoints: { name: string; at: LatLon }[];
};

/** Kilomètres entre deux points. */
export function distanceBetween([latA, lonA]: LatLon, [latB, lonB]: LatLon): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((latB - latA) * rad) / 2) ** 2 +
    Math.cos(latA * rad) * Math.cos(latB * rad) * Math.sin(((lonB - lonA) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** « Gorges d'Avèze, 63750 Messeix » devient « Gorges d’Avèze ». */
export const cleanPlace = (name: string) =>
  name
    .split(",")[0]
    .replace(/^\s*\d{5}\s+/, "")
    .replace(/'/g, "’")
    .trim();

const childText = (element: Element, tag: string) =>
  Array.from(element.children).find((child) => child.localName === tag)?.textContent?.trim() ?? "";

const position = (element: Element): LatLon | null => {
  const lat = Number.parseFloat(element.getAttribute("lat") ?? "");
  const lon = Number.parseFloat(element.getAttribute("lon") ?? "");
  // Au-delà de 85°, la carte n'existe pas.
  return Math.abs(lat) <= 85 && Math.abs(lon) <= 180 ? [lat, lon] : null;
};

export function parseGpx(source: string): Route {
  const xml = new DOMParser().parseFromString(source.replace(/^\uFEFF/, "").trim(), "application/xml");
  const all = (tag: string, root: Document | Element = xml) => Array.from(root.getElementsByTagNameNS("*", tag));

  if (xml.querySelector("parsererror") || all("gpx").length === 0) {
    throw new Error("Ce fichier n’est pas un GPX lisible. Exporte-le à nouveau depuis ton application.");
  }

  const read = (tag: string, point: string) =>
    all(tag)
      .map((line) => ({
        name: childText(line, "name"),
        points: all(point, line).flatMap((element) => {
          const at = position(element);
          return at ? [{ at, elevation: Number.parseFloat(childText(element, "ele")) }] : [];
        }),
      }))
      .filter((line) => line.points.length > 1);

  const tracks = read("trk", "trkpt");
  const lines = tracks.length > 0 ? tracks : read("rte", "rtept");

  if (lines.length === 0) {
    throw new Error("Ce GPX ne contient aucun tracé, seulement des points.");
  }

  const points = lines.flatMap((line) => line.points);
  const elevations = points.map((point) => point.elevation);
  // Certains outils écrivent 0 partout : c'est la même chose qu'une altitude absente.
  const measured = elevations.every(Number.isFinite) && elevations.some((value) => value !== 0);
  const breaks: number[] = [];
  let start = 0;

  for (const line of lines) {
    breaks.push(start);
    start += line.points.length;
  }

  return {
    points: points.map((point) => point.at),
    elevations: measured ? elevations : null,
    breaks,
    names: lines.map((line) => line.name),
    waypoints: all("wpt").flatMap((element) => {
      const at = position(element);
      const name = cleanPlace(childText(element, "name"));
      return at && name ? [{ name, at }] : [];
    }),
  };
}

/** Met deux fichiers bout à bout, par exemple un par jour. */
export function joinRoutes(first: Route, second: Route): Route {
  return {
    points: first.points.concat(second.points),
    elevations: first.elevations && second.elevations ? first.elevations.concat(second.elevations) : null,
    breaks: first.breaks.concat(second.breaks.map((index) => index + first.points.length)),
    names: first.names.concat(second.names),
    waypoints: first.waypoints.concat(second.waypoints),
  };
}

const escapeXml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Un seul fichier à télécharger, même quand le parcours vient de plusieurs. */
export function writeGpx(route: Route): Blob {
  const waypoints = route.waypoints.map(
    ({ name, at: [lat, lon] }) => `<wpt lat="${lat}" lon="${lon}"><name>${escapeXml(name)}</name></wpt>`,
  );
  const tracks = route.breaks.map((start, index) => {
    const end = route.breaks[index + 1] ?? route.points.length;
    const points = route.points.slice(start, end).map(([lat, lon], offset) => {
      const elevation = route.elevations ? `<ele>${route.elevations[start + offset]}</ele>` : "";
      return `<trkpt lat="${lat}" lon="${lon}">${elevation}</trkpt>`;
    });
    return `<trk><name>${escapeXml(route.names[index])}</name><trkseg>${points.join("")}</trkseg></trk>`;
  });

  return new Blob(
    [
      `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Bistouclette" xmlns="http://www.topografix.com/GPX/1/1">`,
      ...waypoints,
      ...tracks,
      "</gpx>",
    ],
    { type: "application/gpx+xml" },
  );
}
