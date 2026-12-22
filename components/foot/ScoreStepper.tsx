import styled from "styled-components";
import { color, font, radius } from "../ds";

const Group = styled.span<{ $saved: boolean }>`
  display: flex;
  flex: none;
  align-items: center;

  button {
    width: 48px;
    height: 48px;
    padding: 0;
    border: 2px solid ${color.borderStrong};
    background: ${color.surface};
    color: ${color.primary};
    font-family: inherit;
    font-size: 24px;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
    /* Deux appuis rapides comptent deux buts au lieu de zoomer. */
    touch-action: manipulation;
  }

  button:hover:not(:disabled) {
    background: ${color.skySoft};
  }

  button:disabled {
    cursor: progress;
  }

  button:first-child {
    border-radius: ${radius.sm} 0 0 ${radius.sm};
  }

  button:last-child {
    border-radius: 0 ${radius.sm} ${radius.sm} 0;
  }

  output {
    display: grid;
    place-items: center;
    width: 50px;
    height: 48px;
    border-block: 2px solid ${({ $saved }) => ($saved ? color.primary : color.borderStrong)};
    background: ${({ $saved }) => ($saved ? color.primary : color.surface)};
    color: ${({ $saved }) => ($saved ? color.surface : color.ink)};
    font: 800 28px/1 ${font.display};
    font-variant-numeric: tabular-nums;
  }
`;

interface ScoreStepperProps {
  team: string;
  value: number | null;
  saved: boolean;
  disabled: boolean;
  onStep: (delta: 1 | -1) => void;
}

/** Nombre de buts, au pouce. Un tiret tant que rien n'est choisi. */
export function ScoreStepper({ team, value, saved, disabled, onStep }: ScoreStepperProps) {
  return (
    <Group $saved={saved}>
      <button type='button' aria-label={`Un but de moins pour ${team}`} disabled={disabled} onClick={() => onStep(-1)}>
        −
      </button>
      <output aria-label={`Buts de ${team}`}>{value ?? "–"}</output>
      <button type='button' aria-label={`Un but de plus pour ${team}`} disabled={disabled} onClick={() => onStep(1)}>
        +
      </button>
    </Group>
  );
}
