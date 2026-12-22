import styled, { css } from "styled-components";
import { color, desktop, font } from "./tokens";

const display = css`
  margin: 0;
  color: inherit;
  font-family: ${font.display};
  text-wrap: balance;
  overflow-wrap: break-word;
`;

/** Titre de page, un seul par page. */
export const Title1 = styled.h1`
  ${display};
  font-size: 46px;
  font-weight: 800;
  line-height: 0.98;

  ${desktop} {
    font-size: 64px;
  }
`;

/** Titre de section. */
export const Title2 = styled.h2`
  ${display};
  font-size: 36px;
  font-weight: 800;
  line-height: 1;

  ${desktop} {
    font-size: 48px;
  }
`;

/** Titre de bloc. */
export const Title3 = styled.h3`
  ${display};
  font-size: 26px;
  font-weight: 700;
  line-height: 1.1;
`;

/** Nom d'équipe, de joueur ou d'étape. */
export const TeamName = styled.span`
  ${display};
  font-size: 25px;
  font-weight: 700;
  line-height: 1.05;
`;

/** Chiffre ou score : toujours tabulaire, jamais coupé. */
export const Figure = styled.span<{ $size?: number }>`
  font-family: ${font.display};
  font-size: ${({ $size = 32 }) => $size}px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  white-space: nowrap;
`;

/** Score d'une rencontre, en très grand. */
export const BigScore = styled(Figure).attrs({ as: "p" })`
  margin: 0;
  font-size: 64px;

  ${desktop} {
    font-size: 104px;
  }
`;

/** Chapô, une fois par section. */
export const Lead = styled.p`
  margin: 0;
  max-width: 52ch;
  font-size: 19px;
  line-height: 1.5;
`;

/** Texte courant ; garde les retours à la ligne saisis dans l'administration. */
export const Text = styled.p`
  margin: 0;
  max-width: 68ch;
  white-space: pre-line;
  overflow-wrap: anywhere;
`;

export const Small = styled.span<{ $soft?: boolean }>`
  font-size: 15px;
  line-height: 1.45;
  color: ${({ $soft }) => ($soft ? color.inkSoft : "inherit")};
`;

export const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;
