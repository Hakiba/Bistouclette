/*
| Informations du club affichées sur le site. À modifier ici, une seule fois.
*/

export const CLUB = {
  name: "Bistouclette",
  team: "Bistouclette Ball Lovers",
  membershipUrl: "https://www.helloasso.com/associations/bistouclette",
  /** Adresse publique du club. Vide : les boutons « écrire au club » restent masqués. */
  contactEmail: "",
} as const;

/** Reconnaît notre équipe dans le nom saisi pour un match. */
export const isClubTeam = (name: string) => /bistou|ball\s*lovers/i.test(name);

/** Titre des pages, dans l'onglet du navigateur. */
export const pageTitle = (title?: string) => (title ? `${title} | ${CLUB.name}` : CLUB.name);
