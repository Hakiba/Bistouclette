import { mediaUrl } from "../../lib/velo";
import type { AlbumWithPhotos } from "../../lib/gallery";
import { Text } from "../ds";
import { PhotoGrid } from "./PhotoGrid";

/** Photos d'un album, à regarder en grand. */
export function AlbumView({ album }: { album: AlbumWithPhotos }) {
  return album.photos.length === 0 ? (
    <Text>Pas encore de photo dans cet album.</Text>
  ) : (
    <PhotoGrid
      lead={album.photos.length > 4}
      images={album.photos.map((photo, index) => ({
        src: mediaUrl(photo.url),
        alt: photo.caption || `${album.title}, photo ${index + 1}`,
      }))}
    />
  );
}
