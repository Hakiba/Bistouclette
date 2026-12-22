import type { FormEvent } from "react";
import styled from "styled-components";
import { Button, Field } from "../ds";

const Form = styled.form`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;

  > div {
    flex: 1 1 200px;
  }
`;

/** Un champ et son bouton sur une ligne. */
export function InlineForm({
  label,
  submitLabel,
  value,
  onChange,
  disabled,
  onSubmit,
}: {
  label: string;
  submitLabel: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  onSubmit: () => void;
}) {
  return (
    <Form
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <Field label={label} value={value} maxLength={160} required onChange={(event) => onChange(event.target.value)} />
      <Button type='submit' $variant='second' disabled={disabled}>
        {submitLabel}
      </Button>
    </Form>
  );
}
