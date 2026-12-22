import styled from "styled-components";
import { JERSEY_COLORS, JERSEY_PATH, JERSEY_SHADE, Photo, color, type JerseyColor } from "../ds";
import { mediaUrl } from "../../lib/velo";

const Svg = styled.svg`
  display: block;
  width: 100%;
  height: 100%;

  .line {
    fill: none;
    stroke: ${color.surface};
    stroke-width: 9;
  }
`;

const Shirt = ({ x, y, size, tint, tilt }: { x: number; y: number; size: number; tint: JerseyColor; tilt: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size})`}>
    <path d={JERSEY_PATH} fill={JERSEY_COLORS[tint].fill} stroke={color.ink} strokeWidth={3} strokeLinejoin='round' />
    <path d={JERSEY_SHADE} fill={color.ink} opacity={0.16} />
  </g>
);

const Ball = ({ x, y, radius }: { x: number; y: number; radius: number }) => (
  <g transform={`translate(${x} ${y}) scale(${radius / 50})`}>
    <ellipse cx={25} cy={47} rx={60} ry={15} fill={color.ink} opacity={0.3} />
    <circle r={50} fill={color.surface} stroke={color.ink} strokeWidth={4} />
    <path
      d='M0-18L17-6L11 15H-11L-17-6ZM0-18V-48M17-6L45-16M11 15L29 39M-11 15L-29 39M-17-6L-45-16'
      fill={color.ink}
      stroke={color.ink}
      strokeWidth={4}
    />
  </g>
);

const DRAWINGS = [
  <>
    <circle cx={300} cy={210} r={150} className='line' />
    <path d='M300 0V400' className='line' />
    <Ball x={300} y={210} radius={64} />
  </>,
  <>
    <path d='M0 330H600M300 330V400' className='line' />
    <Shirt x={80} y={95} size={2.2} tint='sky' tilt={-6} />
    <Shirt x={315} y={95} size={2.2} tint='white' tilt={6} />
  </>,
  <>
    <path d='M60 400V60H600M60 150A90 90 0 0 0 150 60' className='line' />
    <Ball x={150} y={150} radius={42} />
    <Shirt x={310} y={120} size={2.2} tint='sky' tilt={4} />
  </>,
];

/** Dessin de terrain, en attendant une vraie photo. Purement décoratif. */
function MatchScene({ seed }: { seed: number }) {
  return (
    <Svg viewBox='0 0 600 400' preserveAspectRatio='xMidYMid slice' aria-hidden='true'>
      <path d='M0 0H600V400H0z' fill={color.turf} />
      {[0, 120, 240, 360, 480, 600].map((x) => (
        <path key={x} d={`M${x} 0h60l-40 400h-60z`} fill={color.turfLight} />
      ))}
      {DRAWINGS[seed % DRAWINGS.length]}
    </Svg>
  );
}

/** Couverture d'un album ou d'un match : la photo si elle existe, sinon le dessin. */
export function Cover({ url, seed }: { url?: string | null; seed: number }) {
  return url ? <Photo src={mediaUrl(url)} alt='' loading='lazy' /> : <MatchScene seed={seed} />;
}
