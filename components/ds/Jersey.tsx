import type { ReactNode } from "react";
import styled from "styled-components";
import { color, desktop, font } from "./tokens";

/** Contour du maillot, sur une grille de 100. Partagé avec la carte et les dessins de match. */
export const JERSEY_PATH = "M33 8Q50 18 67 8L96 24L86 48L76 43V94H24V43L14 48L4 24Z";
export const JERSEY_SHADE =
  "M67 8L96 24L86 48L76 43V94H62Q70 50 67 8ZM24 43L14 48L4 24L12 19Q22 30 24 43Z";

export const JERSEY_COLORS = {
  sky: { fill: color.sky, text: color.ink },
  primary: { fill: color.primary, text: color.surface },
  highlight: { fill: color.highlight, text: color.ink },
  accent: { fill: color.accent, text: color.ink },
  white: { fill: color.surface, text: color.ink },
  turf: { fill: color.turf, text: color.surface },
} as const;

export type JerseyColor = keyof typeof JERSEY_COLORS;

/** Couleurs des étapes, dans l'ordre, puis on recommence : le numéro reste le vrai repère. */
export const STAGE_COLORS: JerseyColor[] = ["primary", "accent", "highlight", "sky", "white", "turf"];
export const stageColor = (index: number) => STAGE_COLORS[index % STAGE_COLORS.length];

const Shirt = styled.span<{ $color: JerseyColor; $size: number; $desktop: number; $tilt: number }>`
  --size: ${({ $size }) => $size}px;
  position: relative;
  display: inline-grid;
  flex: none;
  place-items: center;
  width: var(--size);
  height: var(--size);
  color: ${({ $color }) => JERSEY_COLORS[$color].text};
  font: 800 calc(var(--size) * 0.44) / 1 ${font.display};
  transform: ${({ $tilt }) => ($tilt ? `rotate(${$tilt}deg)` : "none")};

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .base {
    fill: ${({ $color }) => JERSEY_COLORS[$color].fill};
    stroke: ${color.ink};
    stroke-width: 3;
    stroke-linejoin: round;
  }

  .shade {
    fill: ${color.ink};
    opacity: 0.16;
  }

  b {
    position: relative;
    top: 7%;
    font-weight: 800;
  }

  ${desktop} {
    --size: ${({ $desktop }) => $desktop}px;
  }
`;

interface JerseyProps {
  children?: ReactNode;
  color?: JerseyColor;
  size?: number;
  /** Taille sur ordinateur, si elle diffère. */
  desktopSize?: number;
  tilt?: number;
}

/** Le maillot du club : rang d'un joueur, étape d'un parcours, équipe d'un match. */
export function Jersey({ children, color: tint = "sky", size = 56, desktopSize = size, tilt = 0 }: JerseyProps) {
  return (
    <Shirt $color={tint} $size={size} $desktop={desktopSize} $tilt={tilt}>
      <svg viewBox='0 0 100 100' aria-hidden='true'>
        <path className='base' d={JERSEY_PATH} />
        <path className='shade' d={JERSEY_SHADE} />
      </svg>
      <b>{children}</b>
    </Shirt>
  );
}

/** Maillot d'un joueur au classement : jaune pour le premier, indigo pour soi. */
export function RankJersey({ rank, mine = false, size = 44 }: { rank: number; mine?: boolean; size?: number }) {
  return (
    <Jersey size={size} color={rank === 1 ? "highlight" : mine ? "primary" : "sky"}>
      {rank}
    </Jersey>
  );
}
