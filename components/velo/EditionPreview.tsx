import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { BLOCK_LABEL, EditionBlock, isBlockEmpty } from "../../lib/velo";
import { PageContainer } from "../ds";
import { theme } from "../ui";
import { BlockView, isShownOnMap } from "./EditionView";

/** Largeur du contenu de la page publique sur ordinateur. */
const PAGE_WIDTH = 1280;
/** Marge autour de la page réduite, pour ne pas rogner le cadre du bloc choisi. */
const GUTTER = 8;

const Viewport = styled.div`
  overflow: hidden;
`;

const Page = styled.div`
  transform-origin: top left;
  color: ${theme.ink};
`;

const Item = styled.div<{ $selected: boolean }>`
  position: relative;
  border-radius: 24px;
  outline: ${({ $selected }) => ($selected ? `4px solid ${theme.primary}` : "none")};
  outline-offset: 6px;

  &:not(:first-child) {
    margin-top: 16px;
  }
`;

const SelectButton = styled.button`
  position: absolute;
  inset: 0;
  z-index: 2;
  border: none;
  border-radius: 24px;
  background: transparent;
  cursor: pointer;

  &:hover {
    background: rgba(45, 91, 217, 0.08);
  }

  &:focus-visible {
    outline: 4px solid ${theme.primary};
  }
`;

const Placeholder = styled.div`
  padding: 32px;
  border: 3px dashed rgba(22, 33, 61, 0.25);
  border-radius: 24px;
  color: ${theme.inkSoft};
  font-size: 1.4rem;
  text-align: center;
`;

interface EditionPreviewProps {
  blocks: EditionBlock[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** La page telle qu'elle sera publiée, réduite à la place disponible. */
export default function EditionPreview({ blocks, selectedId, onSelect }: EditionPreviewProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const viewport = viewportRef.current;
    const page = pageRef.current;

    if (!viewport || !page) {
      return;
    }

    // offsetHeight ignore la réduction : c'est la hauteur réelle de la page.
    const measure = () => setSize({ width: viewport.clientWidth, height: page.offsetHeight });
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(page);
    return () => observer.disconnect();
  }, []);

  // Sur mobile les blocs s'adaptent déjà à l'écran : rien à réduire.
  const isMobile = typeof window !== "undefined" && window.innerWidth <= 860;
  const scale = isMobile || size.width === 0 ? 1 : Math.min(1, (size.width - 2 * GUTTER) / PAGE_WIDTH);

  return (
    <Viewport ref={viewportRef} style={{ height: size.height ? size.height * scale + 2 * GUTTER : undefined, padding: GUTTER }}>
      <Page
        ref={pageRef}
        style={{ width: isMobile ? "100%" : PAGE_WIDTH, padding: 10, boxSizing: "border-box", transform: `scale(${scale})` }}
      >
        {blocks.map((block) => (
          <Item key={block.id} $selected={block.id === selectedId} data-preview={block.id}>
            {/* `inert` : liens et photos de l'aperçu ne captent ni clic ni focus.
                Posé à la main, car React 18 n'écrit pas cet attribut. */}
            <div ref={(element) => element?.setAttribute("inert", "")}>
              <PageContainer>
                {isBlockEmpty(block) ? (
                  <Placeholder>{BLOCK_LABEL[block.type]} : à remplir</Placeholder>
                ) : isShownOnMap(block, blocks) ? (
                  <Placeholder>{BLOCK_LABEL[block.type]} : affichés sur la carte du parcours</Placeholder>
                ) : (
                  <BlockView block={block} blocks={blocks} />
                )}
              </PageContainer>
            </div>
            <SelectButton type='button' aria-label={`Modifier : ${BLOCK_LABEL[block.type]}`} onClick={() => onSelect(block.id)} />
          </Item>
        ))}
      </Page>
    </Viewport>
  );
}
