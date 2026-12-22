import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { BLOCK_LABEL, isBlockEmpty, type EditionBlock } from "../../../lib/velo";
import { PageContainer, Picker, Row, Title3, color, desktop, radius } from "../../ds";
import { BlockView, isShownOnMap } from "../../velo/EditionView";

const WIDTHS = { phone: 390, computer: 1280 };

const Pane = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;

  ${desktop} {
    position: sticky;
    top: 88px;
  }
`;

const Viewport = styled.div`
  overflow: hidden auto;
  border: 4px solid ${color.ink};
  border-radius: ${radius.md};
  background: ${color.surface};

  ${desktop} {
    max-height: calc(100vh - 170px);
  }
`;

const Item = styled.div`
  position: relative;

  > button {
    position: absolute;
    inset: 0;
    z-index: 2;
    border: 0;
    background: transparent;
    cursor: pointer;
  }

  > button:hover,
  > button:focus-visible,
  &[data-selected="true"] > button {
    outline: 5px solid ${color.primary};
    outline-offset: -5px;
  }
`;

const Placeholder = styled.p`
  margin: 16px;
  padding: 24px;
  border: 3px dashed ${color.borderStrong};
  border-radius: ${radius.sm};
  color: ${color.inkSoft};
  text-align: center;
`;

interface EditionPreviewProps {
  blocks: EditionBlock[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** La page telle qu'elle sera publiée, réduite à la place disponible. */
export function EditionPreview({ blocks, selectedId, onSelect }: EditionPreviewProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<keyof typeof WIDTHS>("phone");
  const [size, setSize] = useState({ width: 0, height: 0 });
  const scale = size.width ? Math.min(1, size.width / WIDTHS[device]) : 1;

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

  return (
    <Pane aria-label='Aperçu de la page'>
      <Row $between>
        <Title3 as='h2'>Aperçu</Title3>
        <Picker
          label='Écran de l’aperçu'
          value={device}
          onChange={setDevice}
          options={[
            { value: "phone", label: "Téléphone" },
            { value: "computer", label: "Ordinateur" },
          ]}
        />
      </Row>
      <Viewport ref={viewportRef}>
        <div style={{ height: size.height ? size.height * scale : undefined, overflow: "hidden" }}>
          <PageContainer
            ref={pageRef}
            style={{
              width: WIDTHS[device],
              marginInline: scale === 1 ? "auto" : 0,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            {blocks.map((block) => (
              <Item key={block.id} data-selected={block.id === selectedId} data-preview={block.id}>
                {/* `inert` : liens et photos de l'aperçu ne captent ni clic ni focus.
                    Posé à la main, car React 18 n'écrit pas cet attribut. */}
                <div ref={(element) => element?.setAttribute("inert", "")}>
                  {isBlockEmpty(block) ? (
                    <Placeholder>{BLOCK_LABEL[block.type]} : à remplir</Placeholder>
                  ) : isShownOnMap(block, blocks) ? (
                    <Placeholder>{BLOCK_LABEL[block.type]} : affichés sur la carte du parcours</Placeholder>
                  ) : (
                    <BlockView block={block} blocks={blocks} />
                  )}
                </div>
                <button
                  type='button'
                  aria-label={`Modifier : ${BLOCK_LABEL[block.type]}`}
                  onClick={() => onSelect(block.id)}
                />
              </Item>
            ))}
          </PageContainer>
        </div>
      </Viewport>
    </Pane>
  );
}
