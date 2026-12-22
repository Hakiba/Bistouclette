import { API_BASE, api } from "./api";
import { toJpeg } from "./images";
import { plural } from "./text";
import { findTrack, type Track } from "./tracks";

/*
|--------------------------------------------------------------------------
| Éditions vélo
|--------------------------------------------------------------------------
|
| Types et client du contenu de /velo. Le format est validé côté serveur dans
| `backend/src/domain/velo/edition.ts` : les deux doivent évoluer ensemble.
|
*/

export type EditionImage = { src: string; alt: string };
export type StatIcon = "distance" | "elevation" | "days" | "people";

export const STAT_ICONS: Record<StatIcon, { src: string; label: string }> = {
  distance: { src: "/rule.svg", label: "Distance" },
  elevation: { src: "/montain.svg", label: "Dénivelé" },
  days: { src: "/calendar.svg", label: "Durée" },
  people: { src: "/people.svg", label: "Participants" },
};

export type EditionBlock = { id: string } & (
  | { type: "hero"; title: string; text: string; image: EditionImage | null }
  | { type: "stats"; items: { icon: StatIcon; value: string }[] }
  | { type: "text"; title: string; text: string }
  | { type: "gallery"; title: string; images: EditionImage[] }
  | { type: "media"; title: string; text: string; image: EditionImage | null; side: "left" | "right" }
  | { type: "cards"; title: string; image?: EditionImage | null; items: { title: string; text: string }[] }
  | {
      type: "route";
      title: string;
      image: EditionImage | null;
      gpx: { src: string; name: string } | null;
      /** Carte préparée à partir du GPX. */
      track?: Track | null;
    }
);

export type BlockType = EditionBlock["type"];
export type EditionStatus = "draft" | "published";

export type EditionDraft = {
  id: number | null;
  year: number;
  title: string;
  status: EditionStatus;
  blocks: EditionBlock[];
};

export type Edition = EditionDraft & { id: number; updatedAt: string };
export type EditionSummary = Omit<Edition, "blocks"> & { cover: string | null };

export const BLOCK_LABEL: Record<BlockType, string> = {
  hero: "En-tête",
  stats: "Chiffres clés",
  text: "Texte",
  media: "Texte et photo",
  gallery: "Photos",
  cards: "Cartes",
  route: "Parcours",
};

export function createBlock(type: BlockType): EditionBlock {
  const id = `${type}-${Math.random().toString(36).slice(2, 12)}`;

  switch (type) {
    case "hero":
      return { id, type, title: "", text: "", image: null };
    case "stats":
      return {
        id,
        type,
        items: (Object.keys(STAT_ICONS) as StatIcon[]).map((icon) => ({ icon, value: "" })),
      };
    case "text":
      return { id, type, title: "", text: "" };
    case "media":
      return { id, type, title: "", text: "", image: null, side: "left" };
    case "gallery":
      return { id, type, title: "", images: [] };
    case "cards":
      return { id, type, title: "", image: null, items: [{ title: "", text: "" }] };
    case "route":
      return { id, type, title: "Le parcours", image: null, gpx: null, track: null };
  }
}

export const BLOCK_HELP: Record<BlockType, string> = {
  hero: "Grand titre et photo, en haut de page",
  stats: "Distance, dénivelé, durée, participants",
  text: "Un titre et un paragraphe",
  media: "Un texte à côté d’une photo",
  gallery: "Une photo seule ou une galerie",
  cards: "Plusieurs encadrés côte à côte",
  route: "Carte du parcours et fichier à télécharger",
};

/** Parcours à dessiner sur le relief, s'il a été préparé. */
export const trackOf = (block: EditionBlock): Track | null =>
  block.type === "route" ? (block.track ?? findTrack(block.gpx?.src)) : null;

export const trackLength = (track: Track): number =>
  Math.round(track.stages.reduce((sum, stage) => sum + stage.distance, 0));

/** Un bloc sans contenu n'apparaît pas sur la page publique. */
export function isBlockEmpty(block: EditionBlock): boolean {
  switch (block.type) {
    case "hero":
    case "media":
      return !block.title && !block.text && !block.image;
    case "text":
      return !block.title && !block.text;
    case "stats":
      return block.items.every((item) => !item.value);
    case "cards":
      return block.items.every((item) => !item.title && !item.text);
    case "gallery":
      return block.images.length === 0;
    case "route":
      return !block.image && !block.gpx;
  }
}

/** Résumé d'une ligne, pour reconnaître un bloc replié. */
export function blockSummary(block: EditionBlock): string {
  if (isBlockEmpty(block)) {
    return "Vide, n’apparaît pas sur la page";
  }

  switch (block.type) {
    case "stats":
      return block.items.map((item) => item.value).filter(Boolean).join(", ");
    case "gallery":
      return `${block.title ? `${block.title}, ` : ""}${plural(block.images.length, "photo")}`;
    case "cards":
      return block.title || block.items.map((item) => item.title).filter(Boolean).join(", ");
    case "route": {
      const track = trackOf(block);
      return track
        ? `${plural(track.stages.length, "étape")}, ${trackLength(track)} km`
        : (block.gpx?.name ?? block.title);
    }
    default:
      return block.title || block.text || "Photo";
  }
}

/** Copie d'une édition : même mise en page et même contenu, en brouillon. */
export function duplicateEdition(edition: Edition, year: number): EditionDraft {
  return {
    id: null,
    year,
    title: `Bistouclette ${year}`,
    status: "draft",
    blocks: edition.blocks.map((block) => ({ ...block, id: createBlock(block.type).id })),
  };
}

/** Trame proposée à la création, pour ne pas partir d'une page blanche. */
export function createDraft(year: number): EditionDraft {
  return {
    id: null,
    year,
    title: `Bistouclette ${year}`,
    status: "draft",
    blocks: (["hero", "stats", "text", "gallery", "route"] as BlockType[]).map(createBlock),
  };
}

/** Les fichiers envoyés sont servis par l'API, les autres par le site. */
export function mediaUrl(src: string): string {
  return src.startsWith("/api/") ? `${API_BASE}${src.slice("/api".length)}` : src;
}

export const veloApi = {
  page: (year?: string) =>
    api.get<{ edition: Edition | null; editions: { year: number; title: string }[] }>(
      year ? `/velo?edition=${encodeURIComponent(year)}` : "/velo",
    ),
  list: () => api.get<{ editions: EditionSummary[] }>("/admin/velo/editions", "required"),
  find: (id: number) => api.get<{ edition: Edition }>(`/admin/velo/editions/${id}`, "required"),
  save: ({ id, ...input }: EditionDraft) =>
    id === null
      ? api.post<{ message: string; edition: Edition }>("/admin/velo/editions", input)
      : api.put<{ message: string; edition: Edition }>(`/admin/velo/editions/${id}`, input),
  restore2023: () => api.post<{ message: string; edition: Edition }>("/admin/velo/restore-2023"),
  remove: (id: number) => api.delete<{ message: string }>(`/admin/velo/editions/${id}`),
};

const uploadMedia = async (file: Blob) => (await api.post<{ src: string }>("/admin/velo/media", file)).src;

export async function uploadPhoto(file: File): Promise<EditionImage> {
  return { src: await uploadMedia(await toJpeg(file)), alt: "" };
}

/** Fond de carte dessiné par l'administration, déjà en JPEG. */
export const uploadRelief = (image: Blob) => uploadMedia(image);

export async function uploadGpx(file: Blob, name: string): Promise<{ src: string; name: string }> {
  // Le type annoncé par le système varie (souvent vide) : on impose le bon.
  return { src: await uploadMedia(new Blob([file], { type: "application/gpx+xml" })), name };
}
