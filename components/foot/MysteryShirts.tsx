import styled from "styled-components";
import { Jersey } from "../ds";

const Pair = styled.div`
  display: flex;
  justify-content: center;

  > * + * {
    margin-left: -34px;
  }
`;

/** Les deux maillots d'un match à venir : qui marquera ? */
export function MysteryShirts({ size, desktopSize }: { size: number; desktopSize?: number }) {
  return (
    <Pair aria-hidden='true'>
      <Jersey size={size} desktopSize={desktopSize} tilt={-7}>
        ?
      </Jersey>
      <Jersey size={size} desktopSize={desktopSize} tilt={6} color='white'>
        ?
      </Jersey>
    </Pair>
  );
}
