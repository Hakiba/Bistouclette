import { css } from "styled-components";
import { barlow, barlowCondensed } from "./fonts";

/*
|--------------------------------------------------------------------------
| Jetons du design system
|--------------------------------------------------------------------------
|
| Seule source des couleurs, polices, espacements et points de rupture du site.
| Une page ou un composant n'écrit jamais une valeur en dur : il lit un jeton.
|
*/

export const color = {
  /** Texte courant et titres. */
  ink: "#10163a",
  /** Texte secondaire, sur fond clair uniquement. */
  inkSoft: "#363f68",
  surface: "#ffffff",
  surfaceSoft: "#f2f5fa",
  /** Filets décoratifs. */
  border: "#a9b6d3",
  /** Contour des champs et des compteurs. */
  borderStrong: "#4d5785",
  /** Indigo du logo : boutons, liens, onglet actif. */
  primary: "#28398e",
  primaryDeep: "#18235f",
  /** Rose du logo : aplats et soulignements, jamais une couleur de texte. */
  accent: "#de4b91",
  /** Bleu des maillots. */
  sky: "#6bb8f0",
  skySoft: "#dcecfb",
  /** Ce qui presse ou ce qui gagne. Rare. */
  highlight: "#dcf04a",
  turf: "#1c6640",
  turfLight: "#237246",
  success: "#0b6348",
  successSoft: "#dcf3e9",
  /** Brouillon, dans l'administration. */
  warning: "#7a4a00",
  warningSoft: "#ffeccb",
  danger: "#a82334",
  dangerSoft: "#fbe5e7",
} as const;

export const font = {
  body: barlow.style.fontFamily,
  display: barlowCondensed.style.fontFamily,
} as const;

export const space = {
  1: "4px",
  2: "8px",
  3: "12px",
  4: "16px",
  5: "24px",
  6: "36px",
  /** Marge verticale de section sur téléphone. */
  7: "52px",
  /** Marge verticale de section sur ordinateur. */
  8: "84px",
} as const;

export const radius = { sm: "4px", md: "8px" } as const;

/** Réservée aux éléments flottants : barre d'enregistrement, menu, fiche posée sur la carte. */
export const shadow = "0 10px 28px rgba(20, 27, 69, 0.28)";

export const layout = {
  /** Largeur maximale du contenu. */
  max: "var(--layout-max, 1152px)",
  /** Marge latérale sur téléphone. */
  gutter: "20px",
  /** Hauteur de la barre de navigation du bas, sur téléphone. */
  dock: "58px",
  /** Largeur du menu de l'administration, sur ordinateur. */
  sidebar: "216px",
} as const;

/*
| Le style de base est celui du téléphone ; `desktop` ajoute la version large.
|
| Dans une page, on interroge la largeur de la page (`PageContainer`) et non
| celle de l'écran : l'aperçu de l'administration affiche ainsi la vraie mise en
| page de téléphone ou d'ordinateur. Un navigateur trop ancien pour les
| « container queries » garde la version téléphone, toujours lisible.
*/
export const desktop = "@container page (min-width: 761px)";

/** Même seuil pour ce qui vit hors de la page : en-tête, barre du bas, pied de page. */
export const desktopScreen = "@media (min-width: 761px)";

/**
 * Grand écran. Un cadre pleine largeur y grandit aussi en hauteur, sinon il ne
 * montrerait plus qu'une bande de la photo.
 */
export const wide = "@container page (min-width: 1500px)";

/** Le contenu s'élargit par paliers sur grand écran. `query` : écran ou page, comme ci-dessus. */
export const layoutSteps = (query: "@media" | "@container page") => css`
  ${query} (min-width: 1500px) {
    --layout-max: 1280px;
  }

  ${query} (min-width: 1800px) {
    --layout-max: 1440px;
  }

  ${query} (min-width: 2400px) {
    --layout-max: 1600px;
  }
`;

/** Marge qui aligne un contenu sur la grille, dans une section pleine largeur. */
export const gridMargin = `max(${layout.gutter}, calc((100cqw - ${layout.max}) / 2))`;

/** Bandes de tonte. */
export const pitchBackground = css`
  background: repeating-linear-gradient(97deg, ${color.turf} 0 120px, ${color.turfLight} 120px 240px);
`;
