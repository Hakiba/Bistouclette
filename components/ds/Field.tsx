import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import styled, { css } from "styled-components";
import { color, radius } from "./tokens";

const Wrapper = styled.div`
  display: grid;
  gap: 6px;
  min-width: 0;

  label {
    font-size: 16px;
    font-weight: 600;
  }

  small {
    color: ${color.inkSoft};
    font-size: 15px;
    line-height: 1.45;
  }
`;

const control = css`
  width: 100%;
  min-width: 0;
  min-height: 50px;
  padding: 0 14px;
  border: 2px solid ${color.borderStrong};
  border-radius: ${radius.sm};
  background: ${color.surface};
  color: ${color.ink};
  /* Sous 16px, iOS zoome sur le champ à la saisie. */
  font-family: inherit;
  font-size: 17px;
  font-weight: 500;

  &:focus {
    outline: 3px solid ${color.sky};
    outline-offset: 0;
    border-color: ${color.primary};
  }
`;

export const Input = styled.input`
  ${control};
`;

const Area = styled.textarea`
  ${control};
  display: block;
  min-height: 110px;
  padding-block: 12px;
  line-height: 1.45;
  resize: vertical;
`;

const SelectBox = styled.select`
  ${control};
`;

type Labelled = { label: string; hint?: string };

function useLabel(hint?: string) {
  const id = useId();
  return { id, "aria-describedby": hint ? `${id}-hint` : undefined };
}

function Labelled({ id, label, hint, children }: Labelled & { id: string; children: ReactNode }) {
  return (
    <Wrapper>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </Wrapper>
  );
}

/** Champ avec libellé toujours visible et aide facultative dessous. */
export function Field({ label, hint, ...input }: Labelled & InputHTMLAttributes<HTMLInputElement>) {
  const props = useLabel(hint);

  return (
    <Labelled id={props.id} label={label} hint={hint}>
      <Input {...props} {...input} />
    </Labelled>
  );
}

/** Texte de plusieurs lignes. */
export function TextArea({ label, hint, ...area }: Labelled & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const props = useLabel(hint);

  return (
    <Labelled id={props.id} label={label} hint={hint}>
      <Area {...props} {...area} />
    </Labelled>
  );
}

/** Liste de choix ; les options sont les enfants. */
export function Select({ label, hint, ...select }: Labelled & SelectHTMLAttributes<HTMLSelectElement>) {
  const props = useLabel(hint);

  return (
    <Labelled id={props.id} label={label} hint={hint}>
      <SelectBox {...props} {...select} />
    </Labelled>
  );
}
