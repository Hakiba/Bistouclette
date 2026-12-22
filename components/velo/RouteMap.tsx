import type { ReactNode } from "react";
import styled from "styled-components";
import { mediaUrl } from "../../lib/velo";
import type { Track } from "../../lib/tracks";
import { JERSEY_COLORS, JERSEY_PATH, color, desktop, font, radius, stageColor } from "../ds";

const Svg = styled.svg`
  display: block;
  width: 100%;
  height: 100%;

  .line {
    fill: none;
    stroke-width: 9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .halo {
    stroke-width: 17;
  }

  text {
    fill: ${color.ink};
    stroke: ${color.surface};
    stroke-width: 7;
    stroke-linejoin: round;
    paint-order: stroke;
    font: 700 31px/1 ${font.display};
  }

  circle {
    fill: ${color.surface};
    stroke: ${color.ink};
    stroke-width: 5;
  }

  .town text {
    font-size: 44px;
    font-weight: 800;
  }

  .place text {
    display: none;
  }

  .summit text {
    font: 600 30px/1 ${font.body};
  }

  .summit path {
    fill: ${color.ink};
    stroke: ${color.surface};
    stroke-width: 3;
  }

  .badge text {
    stroke: none;
    font-size: 54px;
    font-weight: 800;
  }

  .stage {
    transition: opacity 0.2s;
  }

  .stage[data-dimmed="true"] {
    opacity: 0.25;
  }

  ${desktop} {
    .town text {
      font-size: 38px;
    }

    .place text {
      display: inline;
    }

    .summit text {
      font-size: 25px;
    }
  }
`;

/** Un trait clair est cerné d'encre, un trait foncé de blanc : tous ressortent sur le relief. */
const haloOf = (index: number) => (JERSEY_COLORS[stageColor(index)].text === color.ink && stageColor(index) !== "accent" ? color.ink : color.surface);

interface RouteMapProps {
  track: Track;
  /** Étape mise en avant ; toutes si `null`. */
  selected?: number | null;
  /** `focus` : serré sur le parcours. `full` : toute l'image, pour une section pleine largeur. `left` : pareil, calée sur le parcours, à gauche. */
  framing?: "focus" | "full" | "left";
  /** Dessin par-dessus la carte, dans ses coordonnées. */
  children?: ReactNode;
}

/** Le parcours sur le vrai relief : une couleur et un maillot numéroté par étape. */
export function RouteMap({ track, selected = null, framing = "focus", children }: RouteMapProps) {
  const [width, height] = track.size;
  const names = track.stages.map((stage) => stage.from).concat(track.stages[track.stages.length - 1].to);
  const dimmed = (index: number) => selected !== null && selected !== index;

  return (
    <Svg
      viewBox={framing !== "focus" ? `0 0 ${width} ${height}` : track.focus.join(" ")}
      preserveAspectRatio={framing === "left" ? "xMinYMid slice" : "xMidYMid slice"}
      role='img'
      aria-label={`Carte en relief du parcours, étape par étape : ${names.join(", ")}`}
    >
      <image href={mediaUrl(track.relief)} width={width} height={height} />
      {track.stages.map((stage, index) => (
        <g key={index} className='stage' data-dimmed={dimmed(index)}>
          <path className='line halo' d={stage.path} stroke={haloOf(index)} />
          <path className='line' d={stage.path} stroke={JERSEY_COLORS[stageColor(index)].fill} />
        </g>
      ))}
      {track.places.map(({ name, kind, x, y, dx, dy, anchor }) => (
        <g key={name} className={kind}>
          {kind === "summit" ? (
            <path d={`M${x - 11} ${y + 9}h22l-11 -19z`} />
          ) : (
            <circle cx={x} cy={y} r={kind === "town" ? 12 : 7} />
          )}
          <text x={x + dx} y={y + dy} textAnchor={anchor}>
            {name}
          </text>
        </g>
      ))}
      {track.stages.map(({ badge: [x, y] }, index) => {
        const { fill, text } = JERSEY_COLORS[stageColor(index)];

        return (
          <g
            key={index}
            className='stage badge'
            data-dimmed={dimmed(index)}
            transform={`translate(${x - 38} ${y - 38}) scale(.76)`}
          >
            <path d={JERSEY_PATH} fill={fill} stroke={color.ink} strokeWidth={5} strokeLinejoin='round' />
            <text x={50} y={74} textAnchor='middle' style={{ fill: text }}>
              {index + 1}
            </text>
          </g>
        );
      })}
      {children}
    </Svg>
  );
}

/** Mention obligatoire de la source du relief. */
export const ReliefCredit = styled.span.attrs({ children: "Relief : Terrain Tiles (Mapzen, AWS)" })`
  position: absolute;
  top: 10px;
  left: 12px;
  z-index: 1;
  padding: 1px 7px;
  border-radius: ${radius.sm};
  background: ${color.surface};
  color: ${color.ink};
  font-size: 14px;

  ${desktop} {
    top: auto;
    bottom: 12px;
  }
`;
