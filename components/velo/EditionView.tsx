import styled from "styled-components";
import { findTrack, type Track } from "../../lib/tracks";
import { isBlockEmpty, mediaUrl, type EditionBlock, type EditionImage, type StatIcon } from "../../lib/velo";
import {
  Button,
  Container,
  Lead,
  Photo,
  Section,
  Split,
  Stack,
  Stats,
  TeamPhoto,
  Text,
  Title1,
  Title2,
  Title3,
  desktop,
  layout,
  wide,
  type Stat,
} from "../ds";
import { PhotoGrid, ZoomPhoto } from "../gallery/PhotoGrid";
import { Terrain } from "./Terrain";

/*
| Page publique d'une édition. L'aperçu de l'administration utilise les mêmes
| blocs : ce qu'on y voit est ce qui sera publié.
*/

type Block<T extends EditionBlock["type"]> = Extract<EditionBlock, { type: T }>;

const STAT_LABEL: Record<StatIcon, string> = {
  distance: "parcourus",
  elevation: "de dénivelé positif",
  days: "sur la route",
  people: "au départ",
};

/** « 358.27 km » devient « 358 km », « 5 804m D+ » devient « 5 804 m » : le libellé dit le reste. */
export function formatStat(value: string): string {
  return value
    .replace(/\s*D\+\s*$/i, "")
    .replace(/(\d{3,})[.,]\d+/, "$1")
    .replace(/(\d)([a-z])/gi, "$1 $2")
    .trim();
}

const statsOf = (block: Block<"stats">): Stat[] =>
  block.items
    .filter((item) => item.value)
    .map((item) => ({ value: formatStat(item.value), label: STAT_LABEL[item.icon] }));

const trackOf = (block: EditionBlock): Track | null =>
  block.type === "route" ? findTrack(block.gpx?.src) : null;

/** Quand le parcours est dessiné, les chiffres clés rejoignent sa fiche au lieu de former une section. */
export function isShownOnMap(block: EditionBlock, blocks: EditionBlock[]): boolean {
  return block.type === "stats" && blocks.some(trackOf) && blocks.find((item) => item.type === "stats") === block;
}

const toViewer = (image: EditionImage) => ({ src: mediaUrl(image.src), alt: image.alt });

/** La photo du club existe en plusieurs tailles ; les autres sont servies telles quelles. */
function BlockPhoto({ image, focus }: { image: EditionImage; focus?: string }) {
  return image.src === "/dos.png" ? (
    <TeamPhoto alt={image.alt} $focus={focus} sizes='(min-width: 761px) 60vw, 100vw' />
  ) : (
    <Photo src={mediaUrl(image.src)} alt={image.alt} loading='lazy' />
  );
}

const HeroPhoto = styled.div`
  height: min(80cqw, 420px);
  overflow: hidden;
  clip-path: polygon(0 0, 100% 0, 100% 90%, 0 100%);

  ${desktop} {
    height: 520px;
    clip-path: polygon(0 0, 100% 0, 100% 84%, 0 100%);
  }

  /* Alignée sur le contenu : sur toute la largeur, il n'en resterait qu'une bande. */
  ${wide} {
    height: auto;
    max-width: ${layout.max};
    margin-inline: auto;
    aspect-ratio: 16 / 9;
  }
`;

const HeroRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px 48px;

  ${desktop} {
    grid-template-columns: minmax(0, 1fr) minmax(0, 36ch);
    align-items: end;
  }
`;

const CardGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 28px 40px;

  ${desktop} {
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  }
`;

const Narrow = styled.div`
  max-width: 860px;
`;

function Cards({ block }: { block: Block<"cards"> }) {
  const items = block.items.filter((item) => item.title || item.text);
  const cards = items.map((item, index) => (
    <Stack key={index} $gap={2}>
      {item.title && <Title3>{item.title}</Title3>}
      {item.text && <Text>{item.text}</Text>}
    </Stack>
  ));

  if (block.image) {
    return (
      <Split media={<BlockPhoto image={block.image} focus='46% 60%' />} minHeight={660}>
        <Stack $gap={5}>
          {block.title && <Title2>{block.title}</Title2>}
          {cards}
        </Stack>
      </Split>
    );
  }

  return (
    <Section>
      <Container>
        <Stack $gap={5}>
          {block.title && <Title2>{block.title}</Title2>}
          <CardGrid>{cards}</CardGrid>
        </Stack>
      </Container>
    </Section>
  );
}

function Route({ block, stats }: { block: Block<"route">; stats: Stat[] }) {
  const track = trackOf(block);
  const download = block.gpx && { href: mediaUrl(block.gpx.src), name: block.gpx.name };

  if (track && download) {
    return <Terrain title={block.title || "Le parcours"} track={track} stats={stats} download={download} />;
  }

  return (
    <Section>
      <Container>
        <Stack $gap={5}>
          {block.title && <Title2>{block.title}</Title2>}
          {block.image && <ZoomPhoto image={toViewer(block.image)} natural />}
          {download && (
            <div>
              <Button as='a' href={download.href} download={download.name}>
                Télécharger le GPX
              </Button>
            </div>
          )}
        </Stack>
      </Container>
    </Section>
  );
}

/** Un bloc tel qu'affiché sur la page publique. `blocks` : tous ceux de l'édition. */
export function BlockView({ block, blocks }: { block: EditionBlock; blocks: EditionBlock[] }) {
  if (isBlockEmpty(block) || isShownOnMap(block, blocks)) {
    return null;
  }

  switch (block.type) {
    case "hero":
      return (
        <>
          <Section $tight style={{ paddingBottom: 32 }}>
            <Container>
              <HeroRow>
                {block.title && <Title1>{block.title}</Title1>}
                {block.text && <Lead as={Text}>{block.text}</Lead>}
              </HeroRow>
            </Container>
          </Section>
          {block.image && (
            <HeroPhoto>
              <BlockPhoto image={block.image} focus='50% 47%' />
            </HeroPhoto>
          )}
        </>
      );

    case "stats":
      return (
        <Section $tight>
          <Container>
            <Stats items={statsOf(block)} />
          </Container>
        </Section>
      );

    case "text":
      return (
        <Section>
          <Container>
            <Stack>
              {block.title && <Title2>{block.title}</Title2>}
              {block.text && <Text>{block.text}</Text>}
            </Stack>
          </Container>
        </Section>
      );

    case "media":
      if (!block.image || (!block.title && !block.text)) {
        return (
          <Section>
            <Container>
              <Narrow>
                <Stack>
                  {block.image && <ZoomPhoto image={toViewer(block.image)} natural />}
                  {block.title && <Title2>{block.title}</Title2>}
                  {block.text && <Text>{block.text}</Text>}
                </Stack>
              </Narrow>
            </Container>
          </Section>
        );
      }

      return (
        <Split side={block.side} media={<ZoomPhoto image={toViewer(block.image)} />}>
          <Stack>
            {block.title && <Title2>{block.title}</Title2>}
            {block.text && <Text>{block.text}</Text>}
          </Stack>
        </Split>
      );

    case "gallery":
      return (
        <Section>
          <Container>
            <Stack $gap={5}>
              {block.title && <Title2>{block.title}</Title2>}
              {block.images.length === 1 ? (
                <Narrow>
                  <ZoomPhoto image={toViewer(block.images[0])} natural />
                </Narrow>
              ) : (
                <PhotoGrid images={block.images.map(toViewer)} lead={block.images.length > 4} />
              )}
            </Stack>
          </Container>
        </Section>
      );

    case "cards":
      return <Cards block={block} />;

    case "route": {
      const stats = blocks.find((item): item is Block<"stats"> => item.type === "stats");
      return <Route block={block} stats={stats ? statsOf(stats) : []} />;
    }
  }
}

export default function EditionView({ blocks }: { blocks: EditionBlock[] }) {
  return (
    <>
      {blocks.map((block) => (
        <BlockView key={block.id} block={block} blocks={blocks} />
      ))}
    </>
  );
}
