import { useState } from "react";
import styled from "styled-components";
import type { Track } from "../../lib/tracks";
import {
  Button,
  Container,
  Picker,
  Section,
  Small,
  Stack,
  Stats,
  Title2,
  color,
  desktop,
  layout,
  radius,
  shadow,
  type Stat,
} from "../ds";
import { ReliefCredit, RouteMap } from "./RouteMap";
import { Stages } from "./Stages";

const Frame = styled.section`
  position: relative;
  overflow: hidden;

  .map {
    height: min(118cqw, 640px);
  }

  .map-full {
    display: none;
  }

  ${desktop} {
    .map {
      /* Garde les proportions de la carte sur un très grand écran, sans rogner le parcours. */
      height: max(820px, 52cqw);
    }

    .map-full {
      display: block;
    }

    .map-focus {
      display: none;
    }
  }
`;

const Card = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
  padding: 28px ${layout.gutter};

  ${desktop} {
    position: absolute;
    top: 50%;
    right: max(${layout.gutter}, calc((100% - ${layout.max}) / 2));
    width: 410px;
    padding: 28px;
    border-radius: ${radius.md};
    background: ${color.surface};
    box-shadow: ${shadow};
    transform: translateY(-50%);
  }
`;

interface TerrainProps {
  title: string;
  track: Track;
  stats: Stat[];
  download: { href: string; name: string };
}

/** Le parcours d'une édition : carte, chiffres, choix de l'étape et téléchargement. */
export function Terrain({ title, track, stats, download }: TerrainProps) {
  const [selected, setSelected] = useState(-1);
  const stage = selected < 0 ? null : selected;

  return (
    <>
      <Frame>
        <div className='map map-focus'>
          <RouteMap track={track} selected={stage} />
        </div>
        <div className='map map-full'>
          <RouteMap track={track} selected={stage} framing='full' />
        </div>
        <ReliefCredit />
        <Card>
          <Title2>{title}</Title2>
          {stats.length > 0 && <Stats columns={2} items={stats} />}
          {track.stages.length > 1 && (
            <Picker
              label='Étape affichée sur la carte'
              value={selected}
              onChange={setSelected}
              options={[
                { value: -1, label: "Tout" },
                ...track.stages.map((_, index) => ({ value: index, label: `Étape ${index + 1}` })),
              ]}
            />
          )}
          <Button as='a' $block href={download.href} download={download.name}>
            Télécharger le GPX
          </Button>
        </Card>
      </Frame>
      <Section>
        <Container>
          <Stack>
            <Title2>{track.title}</Title2>
            <Stages track={track} />
            <Small $soft>Distances et altitudes calculées sur le fichier GPX.</Small>
          </Stack>
        </Container>
      </Section>
    </>
  );
}
