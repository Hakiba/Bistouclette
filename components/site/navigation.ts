/** Les quatre pages du site, dans l'en-tête sur ordinateur et dans la barre du bas sur téléphone. */
export const NAV_ITEMS = [
  { key: "home", label: "Accueil", href: "/" },
  { key: "velo", label: "Vélo", href: "/velo" },
  { key: "foot", label: "Foot", href: "/foot" },
  { key: "prono", label: "BistouProno", href: "/prono" },
] as const;

export type NavKey = (typeof NAV_ITEMS)[number]["key"];
