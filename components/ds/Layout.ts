import styled, { css } from "styled-components";
import { color, desktop, font, layout, layoutSteps, pitchBackground, space } from "./tokens";

/** Racine d'une page : tous les composants s'adaptent à sa largeur (voir `desktop`). */
export const PageContainer = styled.div`
  container: page / inline-size;
  min-width: 0;
  background: ${color.surface};
  color: ${color.ink};
  font: 400 17px/1.55 ${font.body};

  > * {
    --layout-max: 1152px;
    ${layoutSteps("@container page")};
  }
`;

/** Contenu aligné sur la grille. */
export const Container = styled.div`
  padding-inline: max(${layout.gutter}, calc((100% - ${layout.max}) / 2));
`;

export type Tone = "plain" | "pale" | "pitch" | "accent" | "primary";

const tones: Record<Tone, ReturnType<typeof css>> = {
  plain: css``,
  pale: css`
    background: ${color.skySoft};
  `,
  pitch: css`
    --focus: ${color.highlight};
    color: ${color.surface};
    ${pitchBackground};
  `,
  accent: css`
    --focus: ${color.ink};
    background: ${color.accent};
  `,
  primary: css`
    --focus: ${color.highlight};
    background: ${color.primary};
    color: ${color.surface};
  `,
};

export const toneStyle = ({ $tone = "plain" }: { $tone?: Tone }) => tones[$tone];

/** Section pleine largeur. `$tight` réduit la marge haute, sous un en-tête de page. */
export const Section = styled.section<{ $tone?: Tone; $tight?: boolean }>`
  ${toneStyle};
  padding-block: ${({ $tight }) => ($tight ? "40px" : space[7])} ${space[7]};

  ${desktop} {
    padding-block: ${({ $tight }) => ($tight ? "40px" : space[8])} ${space[8]};
  }
`;

/** Éléments côte à côte, qui passent à la ligne. */
export const Row = styled.div<{ $between?: boolean; $gap?: keyof typeof space }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: ${({ $between }) => ($between ? "space-between" : "flex-start")};
  gap: ${({ $gap = 3 }) => space[$gap]};
`;

/** Éléments empilés à intervalle régulier. */
export const Stack = styled.div<{ $gap?: keyof typeof space }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: ${({ $gap = 4 }) => space[$gap]};
`;

/** Deux colonnes sur ordinateur, une seule sur téléphone. */
export const Columns = styled.div<{ $template?: string; $align?: "start" | "center" }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${space[6]};

  ${desktop} {
    grid-template-columns: ${({ $template = "minmax(0, 1fr) minmax(0, 1fr)" }) => $template};
    align-items: ${({ $align = "center" }) => $align};
    gap: 64px;
  }
`;

/** Liste sans puce ; les lignes portent leur propre filet. */
export const List = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;
