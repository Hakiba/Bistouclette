import { useState, type ReactNode } from "react";
import styled from "styled-components";
import { Lightbox, Photo, desktop, radius, type ViewerImage } from "../ds";

const Grid = styled.div<{ $lead: boolean }>`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;

  > div {
    display: grid;
    align-content: start;
    gap: 8px;
    min-width: 0;
  }

  /* La première photo, en grand. */
  > div:first-child {
    grid-column: ${({ $lead }) => ($lead ? "1 / -1" : "auto")};
  }

  button.photo {
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    padding: 0;
    border: 0;
    border-radius: ${radius.md};
    background: none;
    overflow: hidden;
    cursor: zoom-in;
  }

  > div:first-child button.photo {
    aspect-ratio: ${({ $lead }) => ($lead ? "3 / 2" : "4 / 3")};
  }

  ${desktop} {
    grid-template-columns: repeat(${({ $lead }) => ($lead ? 4 : 3)}, minmax(0, 1fr));
    gap: 12px;

    > div:first-child {
      grid-column: ${({ $lead }) => ($lead ? "span 2" : "auto")};
      grid-row: ${({ $lead }) => ($lead ? "span 2" : "auto")};
    }

    > div:first-child button.photo {
      aspect-ratio: 4 / 3;
    }
  }
`;

interface PhotoGridProps {
  images: ViewerImage[];
  /** Première photo en grand. */
  lead?: boolean;
  /** Boutons sous chaque photo, pour l'administration. */
  actions?: (index: number) => ReactNode;
}

/** Photos cliquables : chacune s'ouvre en grand et on passe de l'une à l'autre. */
export function PhotoGrid({ images, lead = false, actions }: PhotoGridProps) {
  const [opened, setOpened] = useState<number | null>(null);

  return (
    <>
      <Grid $lead={lead}>
        {images.map((image, index) => (
          <div key={image.src}>
            <button
              type='button'
              className='photo'
              aria-label={`Agrandir la photo ${index + 1}${image.alt ? ` : ${image.alt}` : ""}`}
              onClick={() => setOpened(index)}
            >
              <Photo src={image.src} alt='' loading='lazy' />
            </button>
            {actions?.(index)}
          </div>
        ))}
      </Grid>
      {opened !== null && images[opened] && (
        <Lightbox images={images} index={opened} onChange={setOpened} onClose={() => setOpened(null)} />
      )}
    </>
  );
}

const Zoom = styled.button`
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;

  &:focus-visible {
    outline-offset: -6px;
  }
`;

/** Une seule photo, qui s'ouvre en grand et remplit son cadre. */
export function ZoomPhoto({ image, natural = false }: { image: ViewerImage; natural?: boolean }) {
  const [opened, setOpened] = useState(false);

  return (
    <>
      <Zoom type='button' aria-label={`Agrandir la photo${image.alt ? ` : ${image.alt}` : ""}`} onClick={() => setOpened(true)}>
        <Photo src={image.src} alt='' loading='lazy' style={natural ? { height: "auto" } : undefined} />
      </Zoom>
      {opened && <Lightbox images={[image]} index={0} onChange={() => {}} onClose={() => setOpened(false)} />}
    </>
  );
}
