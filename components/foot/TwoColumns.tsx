import type { ReactNode } from "react";
import styled from "styled-components";
import { desktop, space } from "../ds";

const Grid = styled.div<{ $single: boolean }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${space[7]};

  .main {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: ${space[7]};
  }

  ${desktop} {
    grid-template-columns: ${({ $single }) => ($single ? "minmax(0, 1fr)" : "minmax(0, 1fr) 340px")};
    gap: 64px;
  }
`;

/** Contenu principal et colonne d'appoint, qui passe dessous sur téléphone. */
export function TwoColumns({ aside, children }: { aside?: ReactNode; children: ReactNode }) {
  return (
    <Grid $single={!aside}>
      <div className='main'>{children}</div>
      {aside && <aside>{aside}</aside>}
    </Grid>
  );
}
