import type { ReactNode } from "react";
import styled from "styled-components";
import { toneStyle, type Tone } from "./Layout";
import { desktop, gridMargin, layout, wide } from "./tokens";

type Side = "left" | "right";

const Frame = styled.section<{ $tone?: Tone; $side: Side; $minHeight: number; $wideHeight?: string }>`
  ${toneStyle};
  display: grid;
  grid-template-columns: minmax(0, 1fr);

  ${desktop} {
    grid-template-columns: ${({ $side }) =>
      $side === "left" ? "minmax(0, 1.12fr) minmax(0, 1fr)" : "minmax(0, 1fr) minmax(0, 1fr)"};
    min-height: ${({ $minHeight }) => $minHeight}px;
  }

  ${wide} {
    /* Par défaut, les proportions du cadre à 1280 px, jusqu'à la hauteur d'un écran. */
    min-height: ${({ $minHeight, $wideHeight }) =>
      $wideHeight ?? `min(${($minHeight / 12.8).toFixed(2)}cqw, ${Math.round($minHeight * 1.55)}px)`};
  }
`;

const Media = styled.div<{ $side: Side; $last: boolean; $height: string }>`
  position: relative;
  order: ${({ $last }) => ($last ? 1 : 0)};
  height: ${({ $height }) => $height};
  overflow: hidden;
  clip-path: ${({ $last }) =>
    $last ? "polygon(0 16%, 100% 0, 100% 100%, 0 100%)" : "polygon(0 0, 100% 0, 100% 90%, 0 100%)"};

  > * {
    position: absolute;
    inset: 0;
  }

  ${desktop} {
    order: ${({ $side }) => ($side === "right" ? 1 : 0)};
    height: auto;
    clip-path: ${({ $side }) =>
      $side === "right" ? "polygon(15% 0, 100% 0, 100% 100%, 0 100%)" : "polygon(0 0, 100% 0, 87% 100%, 0 100%)"};
  }
`;

const Copy = styled.div<{ $side: Side; $last: boolean }>`
  min-width: 0;
  padding: ${({ $last }) => ($last ? "48px" : "24px")} ${layout.gutter} ${({ $last }) => ($last ? "28px" : "52px")};

  ${desktop} {
    align-self: center;
    padding-block: 56px;
    padding-left: ${({ $side }) => ($side === "right" ? gridMargin : "28px")};
    padding-right: ${({ $side }) => ($side === "right" ? "28px" : gridMargin)};
  }
`;

interface SplitProps {
  /** Photo, carte ou dessin : remplit tout le cadre. */
  media: ReactNode;
  side?: Side;
  tone?: Tone;
  /** Sur téléphone, place l'image sous le texte. */
  mediaLast?: boolean;
  /** Hauteur de l'image sur téléphone. */
  mediaHeight?: string;
  minHeight?: number;
  /** Hauteur sur grand écran. */
  wideHeight?: string;
  className?: string;
  children: ReactNode;
}

/** Une image et un texte côte à côte, coupés en biais comme le logo. */
export function Split({
  media,
  side = "left",
  tone,
  mediaLast = false,
  mediaHeight = "340px",
  minHeight = 560,
  wideHeight,
  className,
  children,
}: SplitProps) {
  return (
    <Frame className={className} $tone={tone} $side={side} $minHeight={minHeight} $wideHeight={wideHeight}>
      <Media $side={side} $last={mediaLast} $height={mediaHeight}>
        {media}
      </Media>
      <Copy $side={side} $last={mediaLast}>
        {children}
      </Copy>
    </Frame>
  );
}
