import styled from "styled-components";
import type { Track } from "../../lib/tracks";
import { JERSEY_COLORS, Jersey, TeamName, color, desktop, font, stageColor } from "../ds";

const Grid = styled.ol`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 40px;
  margin: 28px 0 20px;
  padding: 0;
  list-style: none;

  ${desktop} {
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  }

  header {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 76px;
  }

  svg.profile {
    display: block;
    width: 100%;
    height: 120px;
    margin-top: 14px;
    border-bottom: 3px solid ${color.ink};
  }

  .crest {
    fill: none;
    stroke: ${color.ink};
    stroke-width: 3;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  dl {
    display: flex;
    gap: 32px;
    margin: 14px 0 0;
  }

  dl div {
    display: flex;
    flex-direction: column-reverse;
  }

  dt {
    font-size: 16px;
  }

  dd {
    margin: 0;
    font: 800 34px/1 ${font.display};
  }
`;

/** Espace insécable ordinaire : l'espace fine de Barlow Condensed ne se voit pas. */
const meters = (value: number) => new Intl.NumberFormat("fr-FR").format(value).replace(/\s/g, "\u00a0");

/** Une étape par colonne. Les profils partagent la même échelle : on peut les comparer. */
export function Stages({ track }: { track: Track }) {
  const altitudes = track.stages.flatMap((stage) => stage.profile);
  const low = Math.min(...altitudes) - 60;
  const high = Math.max(...altitudes) + 60;

  return (
    <Grid>
      {track.stages.map(({ from, to, distance, highest, profile }, index) => {
        const crest = profile
          .map((altitude, step) => {
            const x = (step / (profile.length - 1)) * 300;
            const y = 100 - ((altitude - low) / (high - low)) * 100;
            return `${x.toFixed(1)} ${y.toFixed(1)}`;
          })
          .join("L");

        return (
          <li key={index}>
            <header>
              <Jersey size={72} color={stageColor(index)}>
                {index + 1}
              </Jersey>
              <TeamName as='h3'>
                {from}
                <br />
                <span aria-hidden='true'>→ </span>
                {to}
              </TeamName>
            </header>
            <svg className='profile' viewBox='0 0 300 100' preserveAspectRatio='none' aria-hidden='true'>
              <path d={`M0 100L${crest}L300 100Z`} fill={JERSEY_COLORS[stageColor(index)].fill} />
              <path className='crest' d={`M${crest}`} />
            </svg>
            <dl>
              <div>
                <dt>Distance</dt>
                <dd>{distance} km</dd>
              </div>
              <div>
                <dt>Point haut</dt>
                <dd>{meters(highest)} m</dd>
              </div>
            </dl>
          </li>
        );
      })}
    </Grid>
  );
}
