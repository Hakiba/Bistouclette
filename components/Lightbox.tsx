import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { Button, Overlay } from "./ui";

const Backdrop = styled(Overlay)`
  background: rgba(12, 21, 36, 0.88);
`;

const Frame = styled.figure`
  display: grid;
  gap: 12px;
  justify-items: center;
  margin: 0;
  max-width: 100%;
  color: #fff;
  text-align: center;

  img {
    max-width: 100%;
    max-height: calc(100vh - 170px);
    object-fit: contain;
    border-radius: 12px;
  }
`;

const Controls = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
`;

interface LightboxProps {
  images: { src: string; alt: string }[];
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}

/** Photo en grand, avec navigation au clavier (flèches, Échap) et à la souris. */
export default function Lightbox({ images, index, onChange, onClose }: LightboxProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = images.length;
  const step = (delta: number) => onChange((index + delta + count) % count);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft") {
        onChange((index - 1 + count) % count);
      } else if (event.key === "ArrowRight") {
        onChange((index + 1) % count);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [index, count, onChange, onClose]);

  // Portail : l'effet verre (backdrop-filter) des panneaux enfermerait sinon
  // l'élément « fixed » dans la carte au lieu de couvrir l'écran.
  return createPortal(
    <Backdrop
      role='dialog'
      aria-modal='true'
      aria-label='Photo en grand'
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <Frame>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[index].src} alt={images[index].alt} />
        {images[index].alt && <figcaption>{images[index].alt}</figcaption>}
        <Controls>
          {count > 1 && (
            <>
              <Button type='button' $variant='secondary' aria-label='Photo précédente' onClick={() => step(-1)}>
                ←
              </Button>
              <span aria-live='polite'>
                {index + 1} / {count}
              </span>
              <Button type='button' $variant='secondary' aria-label='Photo suivante' onClick={() => step(1)}>
                →
              </Button>
            </>
          )}
          <Button ref={closeRef} type='button' $variant='secondary' onClick={onClose}>
            Fermer
          </Button>
        </Controls>
      </Frame>
    </Backdrop>,
    document.body,
  );
}
