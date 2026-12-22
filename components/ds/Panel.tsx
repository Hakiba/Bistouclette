import type { ReactNode } from "react";
import styled from "styled-components";
import { color, radius } from "./tokens";
import { TeamName } from "./Typography";

const Box = styled.section`
  min-width: 0;
  border: 1px solid ${color.border};
  border-radius: ${radius.md};
  background: ${color.surface};
  /* Le fond des lignes suit l'arrondi du cadre. */
  overflow: clip;

  > header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 12px;
    min-height: 54px;
    padding: 6px 16px;
    border-bottom: 1px solid ${color.border};
  }

  > header + header {
    border-top: 1px solid ${color.border};
  }
`;

export const PanelBody = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  padding: 16px;
`;

interface PanelProps {
  title?: string;
  /** À droite du titre : lien, étiquette ou compteur. */
  aside?: ReactNode;
  /** Contenu bord à bord, pour une liste. */
  flush?: boolean;
  className?: string;
  children?: ReactNode;
}

/** Encadré d'un écran de travail : un sujet, son titre et ses actions. */
export function Panel({ title, aside, flush = false, className, children }: PanelProps) {
  return (
    <Box className={className}>
      {title && (
        <header>
          <TeamName as='h2'>{title}</TeamName>
          {aside}
        </header>
      )}
      {flush ? children : <PanelBody>{children}</PanelBody>}
    </Box>
  );
}
