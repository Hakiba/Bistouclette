import { useEffect, useRef, type ReactNode } from "react";
import styled from "styled-components";
import { IconButton, theme } from "../ui";

const Frame = styled.dialog`
  width: min(calc(100vw - 32px), 640px);
  max-height: calc(100vh - 32px);
  margin: auto;
  padding: 24px;
  overflow-y: auto;
  border: none;
  border-radius: ${theme.radius};
  background: #fff;
  color: ${theme.ink};
  box-shadow: 0 30px 60px rgba(12, 21, 36, 0.25);

  &::backdrop {
    background: rgba(12, 21, 36, 0.5);
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 18px;
  }

  h2 {
    margin: 0;
    font-size: 1.35rem;
  }
`;

/**
 * Fenêtre modale. L'élément natif `<dialog>` garde le focus à l'intérieur, se
 * ferme avec Échap et rend le focus au bouton d'origine.
 */
export default function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <Frame
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header>
        <h2>{title}</h2>
        <IconButton type='button' $variant='secondary' aria-label='Fermer' onClick={onClose}>
          ✕
        </IconButton>
      </header>
      {children}
    </Frame>
  );
}
