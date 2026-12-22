import { api } from "./api";
import { toJpeg } from "./images";

/**
 * Contrat partagé avec l'API de la galerie.
 *
 * Les types décrivent ce que renvoie `backend/src/infra/http/gallery-payload.ts`.
 */

export type GallerySection = "velo" | "five";

export interface AlbumSummary {
  id: number;
  section: GallerySection;
  title: string;
  /** Match raconté par l'album, `null` pour un album libre. */
  matchId: string | null;
  createdAt: string;
  photoCount: number;
  /** `null` pour un album vide. */
  coverUrl: string | null;
}

export interface Photo {
  id: number;
  url: string;
  caption: string;
  createdAt: string;
}

export interface AlbumWithPhotos {
  id: number;
  section: GallerySection;
  title: string;
  matchId: string | null;
  createdAt: string;
  coverPhotoId: number | null;
  photos: Photo[];
}

export const galleryApi = {
  albums: (section: GallerySection) => api.get<{ albums: AlbumSummary[] }>(`/gallery/${section}`),
  album: (id: number) => api.get<{ album: AlbumWithPhotos }>(`/gallery/albums/${id}`),
  createAlbum: (input: { section: GallerySection; title: string; matchId?: string }) =>
    api.post<{ message: string; album: { id: number } }>("/admin/gallery/albums", input),
  updateAlbum: (id: number, changes: { title?: string; coverPhotoId?: number | null }) =>
    api.put<{ message: string }>(`/admin/gallery/albums/${id}`, changes),
  deleteAlbum: (id: number) => api.delete<{ message: string }>(`/admin/gallery/albums/${id}`),
  uploadPhoto: async (albumId: number, file: File) =>
    api.post<{ message: string; photo: Photo }>(`/admin/gallery/albums/${albumId}/photos`, await toJpeg(file)),
  deletePhoto: (id: number) => api.delete<{ message: string }>(`/admin/gallery/photos/${id}`),
};
