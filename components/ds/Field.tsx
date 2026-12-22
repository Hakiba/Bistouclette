import { useId, type InputHTMLAttributes } from "react";
import styled from "styled-components";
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

const Input = styled.input`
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

  &[type="file"] {
    padding: 11px 14px;
  }
`;

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

/** Champ avec libellé toujours visible et aide facultative dessous. */
export function Field({ label, hint, ...input }: FieldProps) {
  const id = useId();

  return (
    <Wrapper>
      <label htmlFor={id}>{label}</label>
      <Input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </Wrapper>
  );
}
