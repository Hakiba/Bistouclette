import { useEffect, useRef, type ReactNode } from "react";
import styled, { css } from "styled-components";
import { Button } from "./Button";
import { Message } from "./Feedback";
import { Row, Stack } from "./Layout";
import { color, font, radius, shadow } from "./tokens";
import { Title3 } from "./Typography";

/*
| Fenêtres modales, sur l'élément natif <dialog> : le navigateur garde le focus
| dedans, ferme avec Échap et rend le focus au bouton d'origine.
*/

const Native = styled.dialog<{ $photo?: boolean }>`
  padding: 0;
  border: 0;
  color: ${color.ink};
  font: 400 17px/1.55 ${font.body};
  overscroll-behavior: contain;

  &::backdrop {
    background: rgba(16, 22, 58, 0.82);
  }

  ${({ $photo }) =>
    $photo
      ? css`
          width: 100vw;
          max-width: none;
          height: 100dvh;
          max-height: none;
          background: ${color.ink};
        `
      : css`
          width: min(460px, calc(100vw - 32px));
          border-radius: ${radius.md};
          background: ${color.surface};
          box-shadow: ${shadow};
        `}
`;

function Dialog({
  label,
  photo = false,
  onClose,
  children,
}: {
  label: string;
  photo?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    if (!dialog?.open) {
      dialog?.showModal();
    }

    return () => {
      document.documentElement.style.overflow = overflow;
      dialog?.close();
    };
  }, []);

  return (
    <Native
      ref={ref}
      $photo={photo}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      {children}
    </Native>
  );
}

const Padded = styled.div`
  padding: 24px;
`;

/** Fenêtre avec un titre et un bouton pour fermer. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog label={title} onClose={onClose}>
      <Padded>
        <Stack>
          <Title3 as='h2'>{title}</Title3>
          {children}
          <Button type='button' $variant='second' $block onClick={onClose}>
            Fermer
          </Button>
        </Stack>
      </Padded>
    </Dialog>
  );
}

/** Demande confirmation avant une suppression, et dit ce qui sera perdu. */
export function Confirm({
  title,
  message,
  confirmLabel,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  busy: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog label={title} onClose={() => !busy && onCancel()}>
      <Padded>
        <Stack>
          <Title3 as='h2'>{title}</Title3>
          <p style={{ margin: 0 }}>{message}</p>
          {error && <Message tone='error'>{error}</Message>}
          <Row>
            <Button type='button' $variant='danger' disabled={busy} onClick={onConfirm}>
              {busy ? "Un instant…" : confirmLabel}
            </Button>
            <Button type='button' $variant='second' disabled={busy} onClick={onCancel}>
              Annuler
            </Button>
          </Row>
        </Stack>
      </Padded>
    </Dialog>
  );
}

const Viewer = styled.div`
  --focus: ${color.highlight};
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  height: 100%;
  color: ${color.surface};

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 10px 16px;
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  p {
    flex-basis: 100%;
    margin: 0;
  }
`;

export type ViewerImage = { src: string; alt: string };

/** Largeur d'un glissement du doigt qui change de photo. */
const SWIPE = 48;

/** Photo en grand : boutons, flèches du clavier ou glissement du doigt. */
export function Lightbox({
  images,
  index,
  onChange,
  onClose,
}: {
  images: ViewerImage[];
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const touch = useRef<number | null>(null);
  const count = images.length;
  const step = (delta: number) => count > 1 && onChange((index + delta + count) % count);
  const { src, alt } = images[index];

  return (
    <Dialog label='Photo en grand' photo onClose={onClose}>
      <Viewer
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") step(-1);
          if (event.key === "ArrowRight") step(1);
        }}
        onTouchStart={(event) => {
          touch.current = event.touches.length === 1 ? event.touches[0].clientX : null;
        }}
        onTouchEnd={(event) => {
          const start = touch.current;
          touch.current = null;
          // Écran agrandi à deux doigts : le glissement sert à se déplacer dans la photo.
          if (start === null || (window.visualViewport?.scale ?? 1) > 1) return;
          const move = event.changedTouches[0].clientX - start;
          if (Math.abs(move) > SWIPE) step(move > 0 ? -1 : 1);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} />
        <footer>
          {alt && <p>{alt}</p>}
          {count > 1 && (
            <>
              <Button type='button' $variant='light' onClick={() => step(-1)}>
                Précédente
              </Button>
              <span aria-live='polite'>
                {index + 1} / {count}
              </span>
              <Button type='button' $variant='light' onClick={() => step(1)}>
                Suivante
              </Button>
            </>
          )}
          <Button type='button' $variant='light' autoFocus onClick={onClose}>
            Fermer
          </Button>
        </footer>
      </Viewer>
    </Dialog>
  );
}
