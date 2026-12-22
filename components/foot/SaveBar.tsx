import styled from "styled-components";
import { plural } from "../../lib/text";
import { Button, color, desktop, layout, radius, shadow } from "../ds";

const Bar = styled.div`
  --focus: ${color.highlight};
  position: sticky;
  bottom: calc(${layout.dock} + 12px + env(safe-area-inset-bottom));
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 20px;
  padding: 10px 10px 10px 16px;
  border-radius: ${radius.md};
  background: ${color.ink};
  color: ${color.surface};
  box-shadow: ${shadow};
  font-weight: 600;
  line-height: 1.25;

  ${desktop} {
    bottom: 16px;
    padding: 14px 20px;
  }
`;

/** Enregistre tous les pronos prêts d'un seul geste. Reste visible en bas de l'écran. */
export function SaveBar({
  count,
  busy,
  connected,
  onSave,
}: {
  count: number;
  busy: boolean;
  connected: boolean;
  onSave: () => void;
}) {
  if (count === 0) {
    return null;
  }

  return (
    <Bar>
      <span role='status'>{plural(count, "prono")} à enregistrer</span>
      <Button type='button' $variant='light' disabled={busy} onClick={onSave}>
        {busy ? "Envoi…" : connected ? "Enregistrer" : "Se connecter"}
      </Button>
    </Bar>
  );
}
