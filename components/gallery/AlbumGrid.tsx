import Link from "next/link";
import styled from "styled-components";
import type { AlbumSummary } from "../../lib/gallery";
import { plural } from "../../lib/text";
import { Cover } from "../foot/MatchScene";
import { Small, TeamName, desktop, radius } from "../ds";

const albumUrl = (album: AlbumSummary) => `/foot/album?id=${album.id}`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px 16px;

  .cover {
    display: block;
    margin-bottom: 10px;
    aspect-ratio: 3 / 2;
    border-radius: ${radius.md};
    overflow: hidden;
  }

  ${TeamName} {
    display: block;
  }

  a:hover ${TeamName} {
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  ${desktop} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 28px 24px;
  }
`;

/** Albums photo, chacun à sa propre adresse. */
export function AlbumGrid({ albums, href = albumUrl }: { albums: AlbumSummary[]; href?: (album: AlbumSummary) => string }) {
  return (
    <Grid>
      {albums.map((album) => (
        <Link key={album.id} href={href(album)}>
          <span className='cover'>
            <Cover url={album.coverUrl} seed={album.id} />
          </span>
          <TeamName>{album.title}</TeamName>
          <Small>{album.photoCount ? plural(album.photoCount, "photo") : "Pas encore de photo"}</Small>
        </Link>
      ))}
    </Grid>
  );
}
