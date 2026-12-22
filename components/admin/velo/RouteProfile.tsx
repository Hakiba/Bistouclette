import styled from "styled-components";
import { stageFigures, type Measured, type StageDraft } from "../../../lib/tracks/build";
import { JERSEY_COLORS, color, stageColor } from "../../ds";

const Svg = styled.svg`
  display: block;
  width: 100%;
  height: 130px;

  line {
    stroke: ${color.ink};
    stroke-width: 2.5;
    vector-effect: non-scaling-stroke;
  }

  .cursor {
    stroke-dasharray: 6 5;
  }

  .ridge {
    fill: none;
    stroke: ${color.ink};
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }
`;

const Slider = styled.input`
  display: block;
  width: 100%;
  height: 44px;
  margin: 0;
  accent-color: ${color.primary};
  cursor: pointer;
`;

const WIDTH = 1000;
const HEIGHT = 130;

interface RouteProfileProps {
  route: Measured;
  stages: StageDraft[];
  /** Position choisie, en kilomètres. */
  cursor: number;
  onCursor: (distance: number) => void;
  description: string;
}

/** Profil de tout le parcours, une couleur par étape, et le curseur qui s'y déplace. */
export function RouteProfile({ route, stages, cursor, onCursor, description }: RouteProfileProps) {
  const low = Math.min(...route.heights);
  const span = Math.max(100, Math.max(...route.heights) - low);
  const x = (distance: number) => (route.total ? (distance / route.total) * WIDTH : 0).toFixed(1);
  const y = (height: number) => (HEIGHT - 14 - ((height - low) / span) * (HEIGHT - 26)).toFixed(1);

  return (
    <div>
      <Svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio='none' aria-hidden='true'>
        {stages.map((stage, index) => {
          const start = route.distances[stage.start];
          const { distance, heights } = stageFigures(route, stages, index);
          const points = heights
            .map((height, step) => `${x(start + (step / Math.max(1, heights.length - 1)) * distance)} ${y(height)}`)
            .join("L");
          return (
            <g key={stage.start}>
              <path
                d={`M${x(start)} ${HEIGHT}L${points}L${x(start + distance)} ${HEIGHT}Z`}
                fill={JERSEY_COLORS[stageColor(index)].fill}
              />
              <path className='ridge' d={`M${points}`} />
              {index > 0 && <line x1={x(start)} x2={x(start)} y1={0} y2={HEIGHT} />}
            </g>
          );
        })}
        <line className='cursor' x1={x(cursor)} x2={x(cursor)} y1={0} y2={HEIGHT} />
      </Svg>
      <Slider
        type='range'
        min={0}
        max={route.total}
        step={route.step}
        value={cursor}
        aria-label='Position sur le parcours'
        aria-valuetext={description}
        onChange={(event) => onCursor(Number(event.target.value))}
      />
    </div>
  );
}
