/** « 1 photo », « 3 photos ». Le pluriel irrégulier se donne en troisième argument. */
export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count > 1 ? many : one}`;

/** Majuscule en début de ligne : « Jeu. 7 janv. ». */
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Rang au classement : « 1er », « 3e ». */
export const ordinal = (rank: number) => (rank === 1 ? "1er" : `${rank}e`);

/** « 1 390 », avec une espace qui ne passe pas à la ligne. */
export const formatNumber = (value: number) => new Intl.NumberFormat("fr-FR").format(value).replace(/\s/g, "\u00a0");
