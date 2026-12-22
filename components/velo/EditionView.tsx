import Image from "next/image";
import { useCallback, useState } from "react";
import styled from "styled-components";
import { EditionBlock, EditionImage, STAT_ICONS, mediaUrl } from "../../lib/velo";
import Lightbox from "../Lightbox";
import { bp, fluidColumns, shrinkable, theme } from "../ui";

/** Rendu public d'une édition, réutilisé tel quel pour l'aperçu de l'admin. */

const Hero = styled.section<{ $single: boolean }>`
  display: grid;
  grid-template-columns: ${({ $single }) => ($single ? "1fr" : "1.1fr 0.9fr")};
  gap: 22px;
  align-items: center;
  margin-bottom: 28px;

  @media (max-width: ${bp.md}) {
    grid-template-columns: 1fr;
    gap: 18px;
    margin-bottom: 20px;
  }
`;

const HeroPanel = styled.div`
  position: relative;
  min-width: 0;
  padding: clamp(20px, 4vw, 40px);
  background:
    radial-gradient(130% 90% at 100% 0%, ${theme.glowPrimary}, transparent 55%),
    radial-gradient(120% 90% at 0% 100%, ${theme.glowAccent}, transparent 55%),
    ${theme.surface};
  backdrop-filter: ${theme.glassBlur};
  -webkit-backdrop-filter: ${theme.glassBlur};
  border: 1px solid ${theme.glassBorder};
  border-radius: 28px;
  box-shadow: ${theme.shadow}, ${theme.highlight};

  h1 {
    margin: 0 0 16px;
    font-size: clamp(2rem, 7vw, 4rem);
    line-height: 1.08;
    color: #16213d;
    ${shrinkable};
  }

  p {
    margin: 0;
    white-space: pre-line;
    color: rgba(22, 33, 61, 0.8);
    font-size: 1.04rem;
    max-width: 58ch;
  }

  @media (max-width: ${bp.sm}) {
    border-radius: 22px;
  }
`;

const HeroMedia = styled.div`
  overflow: hidden;
  border-radius: 28px;
  border: 1px solid ${theme.glassBorder};
  box-shadow: ${theme.shadow}, ${theme.highlight};

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* Même cadrage qu'en desktop une fois la grille passée sur une colonne. */
  @media (max-width: ${bp.md}) {
    aspect-ratio: 16 / 10;
    border-radius: 22px;
  }
`;

const Stats = styled.section`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 28px;

  @media (max-width: ${bp.md}) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 20px;
  }

  /* On reste sur deux colonnes jusqu'en bas : une seule colonne donnait des
     tuiles très larges et presque vides. */
  @media (max-width: ${bp.xs}) {
    gap: 10px;
  }
`;

const StatCard = styled.article`
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  padding: 18px 20px;
  border-radius: 20px;
  background:
    radial-gradient(120% 90% at 100% 0%, rgba(92, 125, 245, 0.12), transparent 60%),
    ${theme.surface};
  backdrop-filter: ${theme.glassBlur};
  -webkit-backdrop-filter: ${theme.glassBlur};
  border: 1px solid ${theme.glassBorder};
  color: #121a2d;
  box-shadow: ${theme.shadow}, ${theme.highlight};

  img {
    width: 42px;
    height: 42px;
    flex-shrink: 0;
  }

  h3 {
    margin: 0;
    font-size: clamp(1.05rem, 3.6vw, 1.35rem);
    line-height: 1.2;
    ${shrinkable};
  }

  @media (max-width: ${bp.md}) {
    gap: 10px;
    padding: 14px 16px;

    img {
      width: 32px;
      height: 32px;
    }
  }
`;

const Section = styled.section`
  margin-top: 24px;
  min-width: 0;

  @media (max-width: ${bp.sm}) {
    margin-top: 20px;
  }
`;

const SectionTitle = styled.h2`
  margin: 0 0 18px;
  font-size: clamp(1.6rem, 5vw, 2.5rem);
  line-height: 1.15;
  ${shrinkable};

  @media (max-width: ${bp.sm}) {
    margin-bottom: 14px;
  }
`;

const TraceCard = styled.div`
  min-width: 0;
  background: ${theme.surface};
  backdrop-filter: ${theme.glassBlur};
  -webkit-backdrop-filter: ${theme.glassBlur};
  border: 1px solid ${theme.glassBorder};
  border-radius: 28px;
  padding: 20px;
  box-shadow: ${theme.shadow}, ${theme.highlight};

  @media (max-width: ${bp.sm}) {
    padding: 14px;
    border-radius: 22px;
  }
`;

const Picture = styled.div`
  overflow: hidden;
  border-radius: 22px;
  margin-bottom: 18px;

  img {
    display: block;
    width: 100%;
    height: auto;
  }
`;

const Prose = styled.p`
  margin: 0;
  color: rgba(22, 33, 61, 0.8);
  line-height: 1.7;
  /* Les retours à la ligne saisis par l'admin sont conservés. */
  white-space: pre-line;
  ${shrinkable};
`;

const MediaRow = styled.div<{ $side: "left" | "right"; $single: boolean }>`
  display: grid;
  grid-template-columns: ${({ $single }) => ($single ? "1fr" : "repeat(2, minmax(0, 1fr))")};
  gap: 24px;
  align-items: center;

  img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 22px;
  }

  > button {
    order: ${({ $side }) => ($side === "right" ? 1 : 0)};
  }

  /* Sur mobile la photo passe toujours au-dessus du texte. */
  @media (max-width: ${bp.md}) {
    grid-template-columns: 1fr;
    gap: 16px;

    > button {
      order: 0;
    }
  }
`;

const ZoomButton = styled.button`
  display: block;
  width: 100%;
  min-width: 0;
  padding: 0;
  border: none;
  border-radius: 22px;
  background: none;
  cursor: zoom-in;

  &:focus-visible {
    outline: 3px solid ${theme.primary};
    outline-offset: 2px;
  }
`;

const Gallery = styled.div<{ $single: boolean }>`
  display: grid;
  ${({ $single }) => ($single ? "grid-template-columns: 1fr" : fluidColumns("260px"))};
  gap: 16px;

  img {
    display: block;
    width: 100%;
    height: ${({ $single }) => ($single ? "auto" : "100%")};
    aspect-ratio: ${({ $single }) => ($single ? "auto" : "4 / 3")};
    object-fit: cover;
    border-radius: 22px;
    border: 1px solid ${theme.glassBorder};
    box-shadow: ${theme.shadow};
  }
`;

const DownloadLink = styled.a`
  display: inline-block;
  text-align: center;
  text-decoration: none;
  border: none;
  border-radius: 999px;
  padding: 0.9rem 1.4rem;
  background: linear-gradient(135deg, #4776ea 0%, #6d8eff 100%);
  color: white;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 12px 22px rgba(71, 118, 234, 0.24);

  @media (max-width: ${bp.sm}) {
    width: 100%;
  }`;

const HighlightGrid = styled.div`
  display: grid;
  ${fluidColumns("260px")};
  gap: 18px;

  @media (max-width: ${bp.sm}) {
    grid-template-columns: 1fr;
    gap: 14px;
  }
`;

const Highlight = styled.article`
  min-width: 0;
  padding: 22px;
  border-radius: 22px;
  background:
    radial-gradient(120% 80% at 100% 0%, rgba(92, 125, 245, 0.1), transparent 55%),
    ${theme.surface};
  backdrop-filter: ${theme.glassBlur};
  -webkit-backdrop-filter: ${theme.glassBlur};
  border: 1px solid ${theme.glassBorder};
  box-shadow: ${theme.shadow}, ${theme.highlight};
  color: ${theme.ink};
  transition: transform 0.25s ease, box-shadow 0.25s ease;

  &:hover {
    transform: translateY(-4px);
    box-shadow: ${theme.shadowHover}, ${theme.highlight};
  }

  h3 {
    margin: 0 0 12px;
    font-size: 1.3rem;
    ${shrinkable};
  }

  p {
    margin: 0;
    white-space: pre-line;
    color: rgba(22, 33, 61, 0.8);
    line-height: 1.7;
    ${shrinkable};
  }

  @media (max-width: ${bp.sm}) {
    padding: 20px;
    border-radius: 20px;
  }
`;

function Photo({ image, width = 1200, height = 800 }: { image: EditionImage; width?: number; height?: number }) {
  return <Image src={mediaUrl(image.src)} alt={image.alt} width={width} height={height} />;
}

/** Photos cliquables : chacune s'ouvre en grand et on passe de l'une à l'autre. */
function ZoomablePhotos({ images, height }: { images: EditionImage[]; height?: number }) {
  const [opened, setOpened] = useState<number | null>(null);
  const close = useCallback(() => setOpened(null), []);

  return (
    <>
      {images.map((image, index) => (
        <ZoomButton
          key={`${image.src}-${index}`}
          type='button'
          aria-label={`Agrandir la photo${image.alt ? ` : ${image.alt}` : ` ${index + 1}`}`}
          onClick={() => setOpened(index)}
        >
          <Photo image={image} height={height} />
        </ZoomButton>
      ))}
      {opened !== null && images[opened] && (
        <Lightbox
          images={images.map((image) => ({ src: mediaUrl(image.src), alt: image.alt }))}
          index={opened}
          onChange={setOpened}
          onClose={close}
        />
      )}
    </>
  );
}

function Block({ block }: { block: EditionBlock }) {
  switch (block.type) {
    case "hero":
      return (
        <Hero $single={!block.image}>
          <HeroPanel>
            {block.title && <h1>{block.title}</h1>}
            {block.text && <p>{block.text}</p>}
          </HeroPanel>
          {block.image && (
            <HeroMedia>
              <Photo image={block.image} width={1000} height={850} />
            </HeroMedia>
          )}
        </Hero>
      );

    case "stats": {
      const items = block.items.filter((item) => item.value);

      return items.length === 0 ? null : (
        <Stats>
          {items.map((item, index) => (
            <StatCard key={index}>
              <Image src={STAT_ICONS[item.icon].src} alt={STAT_ICONS[item.icon].label} width={40} height={40} />
              <div>
                <h3>{item.value}</h3>
              </div>
            </StatCard>
          ))}
        </Stats>
      );
    }

    case "text":
      return !block.title && !block.text ? null : (
        <Section>
          {block.title && <SectionTitle>{block.title}</SectionTitle>}
          {block.text && (
            <Highlight as='div'>
              <Prose>{block.text}</Prose>
            </Highlight>
          )}
        </Section>
      );

    case "media":
      return !block.image && !block.title && !block.text ? null : (
        <Section>
          <TraceCard>
            <MediaRow $side={block.side} $single={!block.image || (!block.title && !block.text)}>
              {block.image && <ZoomablePhotos images={[block.image]} />}
              {(block.title || block.text) && (
                <div>
                  {block.title && <SectionTitle>{block.title}</SectionTitle>}
                  {block.text && <Prose>{block.text}</Prose>}
                </div>
              )}
            </MediaRow>
          </TraceCard>
        </Section>
      );

    case "gallery":
      return block.images.length === 0 ? null : (
        <Section>
          {block.title && <SectionTitle>{block.title}</SectionTitle>}
          <Gallery $single={block.images.length === 1}>
            <ZoomablePhotos images={block.images} />
          </Gallery>
        </Section>
      );

    case "cards": {
      const items = block.items.filter((item) => item.title || item.text);

      return items.length === 0 ? null : (
        <Section>
          {block.title && <SectionTitle>{block.title}</SectionTitle>}
          <HighlightGrid>
            {items.map((item, index) => (
              <Highlight key={index}>
                {item.title && <h3>{item.title}</h3>}
                {item.text && <Prose>{item.text}</Prose>}
              </Highlight>
            ))}
          </HighlightGrid>
        </Section>
      );
    }

    case "route":
      return !block.image && !block.gpx ? null : (
        <Section>
          {block.title && <SectionTitle>{block.title}</SectionTitle>}
          <TraceCard>
            {block.image && (
              <Picture>
                <ZoomablePhotos images={[block.image]} height={700} />
              </Picture>
            )}
            {block.gpx && (
              <DownloadLink href={mediaUrl(block.gpx.src)} download={block.gpx.name}>
                Télécharger le GPX
              </DownloadLink>
            )}
          </TraceCard>
        </Section>
      );
  }
}

export default function EditionView({ blocks }: { blocks: EditionBlock[] }) {
  return (
    <>
      {blocks.map((block) => (
        <Block key={block.id} block={block} />
      ))}
    </>
  );
}
