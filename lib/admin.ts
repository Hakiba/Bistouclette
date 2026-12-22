import { adminApi, needsResult } from "./five";
import { galleryApi } from "./gallery";
import { sharedResource } from "./sharedResource";
import { veloApi } from "./velo";

/* Données communes aux pages d'administration, relues à chaque changement de page. */

export const overview = sharedResource(adminApi.overview);
export const editions = sharedResource(() => veloApi.list().then((result) => result.editions));
export const footAlbums = sharedResource(() => galleryApi.albums("five").then((result) => result.albums));

/** Ce qui attend l'équipe : résultats à saisir et brouillons à publier. */
export function useTodo() {
  const matches = overview.use().data?.matches ?? [];
  const list = editions.use().data ?? [];
  const results = matches.filter((match) => needsResult(match));
  const drafts = list.filter((edition) => edition.status === "draft");
  return { results, drafts, count: results.length + drafts.length };
}

/** Adresses internes de l'administration. */
export const adminUrl = {
  match: (id: string) => `/admin/matchs?id=${encodeURIComponent(id)}`,
  newMatch: "/admin/matchs?id=nouveau",
  /** `route` : ouvre directement son parcours. */
  edition: (id: number | null, route = false) => `/admin/velo?id=${id ?? "nouveau"}${route ? "&parcours=1" : ""}`,
  copyOf: (id: number) => `/admin/velo?id=nouveau&copie=${id}`,
  album: (id: number) => `/admin/photos?id=${id}`,
};
