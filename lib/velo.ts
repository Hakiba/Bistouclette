import { API_BASE, api } from "./api";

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
  | { type: "cards"; title: string; items: { title: string; text: string }[] }
  | { type: "route"; title: string; image: EditionImage | null; gpx: { src: string; name: string } | null }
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
export type EditionSummary = Omit<Edition, "blocks">;

export const BLOCK_LABEL: Record<BlockType, string> = {
  hero: "En-tête",
  stats: "Chiffres clés",
  text: "Texte",
  media: "Texte et photo",
  gallery: "Photos",
  cards: "Cartes",
  route: "Parcours GPX",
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
      return { id, type, title: "", items: [{ title: "", text: "" }] };
    case "route":
      return { id, type, title: "Le parcours", image: null, gpx: null };
  }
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

const MAX_SIDE = 1920;

/**
 * Réduit la photo dans le navigateur avant l'envoi : quelques centaines de Ko
 * au lieu de plusieurs Mo, et sans les métadonnées (position GPS comprise).
 */
async function toJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);

  try {
    const image = new window.Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () =>
        reject(new Error(`« ${file.name} » n’est pas lisible par ce navigateur. Essaie en JPEG ou PNG.`));
      image.src = url;
    });

    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Ce navigateur ne peut pas préparer la photo.");
    }

    // Le JPEG n'a pas de transparence : sans fond, elle deviendrait noire.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("La photo n’a pas pu être préparée."))),
        "image/jpeg",
        0.82,
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function uploadPhoto(file: File): Promise<EditionImage> {
  const { src } = await api.post<{ src: string }>("/admin/velo/media", await toJpeg(file));
  return { src, alt: "" };
}

export async function uploadGpx(file: File): Promise<{ src: string; name: string }> {
  // Le type annoncé par le système varie (souvent vide) : on impose le bon.
  const body = new Blob([file], { type: "application/gpx+xml" });
  const { src } = await api.post<{ src: string }>("/admin/velo/media", body);
  return { src, name: file.name };
}
