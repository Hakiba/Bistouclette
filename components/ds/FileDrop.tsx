import { useState } from "react";
import styled from "styled-components";
import { color, radius } from "./tokens";

const Drop = styled.label<{ $over: boolean }>`
  position: relative;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 2px;
  min-height: 84px;
  padding: 14px;
  border: 2px dashed ${color.primary};
  border-radius: ${radius.sm};
  background: ${({ $over }) => ($over ? color.surface : color.skySoft)};
  text-align: center;
  cursor: pointer;

  strong {
    color: ${color.primary};
    font-weight: 700;
  }

  span {
    font-size: 15px;
    line-height: 1.4;
  }

  &:focus-within {
    outline: 3px solid ${color.primary};
    outline-offset: 3px;
  }

  &[data-disabled="true"] {
    opacity: 0.6;
    cursor: not-allowed;
  }

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }
`;

interface FileDropProps {
  label: string;
  hint: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
}

/** Choix de fichiers : au doigt sur téléphone, au clic ou en les glissant sur ordinateur. */
export function FileDrop({ label, hint, accept, multiple = false, disabled = false, onFiles }: FileDropProps) {
  const [over, setOver] = useState(false);
  const send = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length > 0 && !disabled) {
      onFiles(multiple ? files : files.slice(0, 1));
    }
  };

  return (
    <Drop
      $over={over}
      data-disabled={disabled}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        send(event.dataTransfer.files);
      }}
    >
      <strong>{label}</strong>
      <span>{hint}</span>
      <input
        type='file'
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => {
          send(event.target.files);
          // Permet de choisir à nouveau le même fichier après une erreur.
          event.target.value = "";
        }}
      />
    </Drop>
  );
}
