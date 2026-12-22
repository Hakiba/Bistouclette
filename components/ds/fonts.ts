import localFont from "next/font/local";

/* Barlow, hébergée avec le site (licence OFL dans styles/fonts/LICENSE). */

export const barlow = localFont({
  src: [
    { path: "../../styles/fonts/barlow-latin-400-normal.woff2", weight: "400" },
    { path: "../../styles/fonts/barlow-latin-500-normal.woff2", weight: "500" },
    { path: "../../styles/fonts/barlow-latin-600-normal.woff2", weight: "600" },
  ],
  display: "swap",
});

export const barlowCondensed = localFont({
  src: [
    { path: "../../styles/fonts/barlow-condensed-latin-700-normal.woff2", weight: "700" },
    { path: "../../styles/fonts/barlow-condensed-latin-800-normal.woff2", weight: "800" },
  ],
  display: "swap",
});
