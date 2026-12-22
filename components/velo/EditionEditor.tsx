import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { errorMessage } from "../../lib/api";
import {
  BLOCK_HELP,
  BLOCK_LABEL,
  BlockType,
  EditionBlock,
  EditionDraft,
  blockSummary,
  createBlock,
  veloApi,
} from "../../lib/velo";
import { insertAt, moveItem, removeAt } from "../../utils/list";
import ConfirmDialog from "../ConfirmDialog";
import {
  Badge,
  Banner,
  Button,
  ButtonRow,
  Field,
  IconButton,
  Input,
  Panel,
  Spinner,
  Tab,
  TabBar,
  bp,
  shrinkable,
  theme,
} from "../ui";
import BlockFields, { Upload } from "./BlockFields";
import BlockIcon from "./BlockIcon";
import EditionPreview from "./EditionPreview";

/*
|--------------------------------------------------------------------------
| Éditeur d'une édition vélo
|--------------------------------------------------------------------------
|
| À gauche la liste des blocs, un seul ouvert à la fois ; à droite la page en
| direct. Cliquer un bloc dans l'aperçu l'ouvre à gauche.
|
*/

const TopBar = styled(Panel)`
  position: sticky;
  top: 10px;
  z-index: 20;
  display: grid;
  gap: 10px;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.96);

  /* Sur mobile elle couvrirait un quart de l'écran. */
  @media (max-width: ${bp.sm}) {
    position: static;
  }
`;

const TopRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
`;

const Identity = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  min-width: 0;

  h1 {
    margin: 0;
    font-size: 1.2rem;
    ${shrinkable};
  }

  small {
    color: ${theme.inkSoft};
    font-weight: 600;
  }
`;

const MobileTabs = styled.div`
  display: none;
  margin-top: 14px;

  @media (max-width: ${bp.lg}) {
    display: block;
  }
`;

const Columns = styled.div<{ $view: "edit" | "preview" }>`
  display: grid;
  grid-template-columns: minmax(360px, 460px) minmax(0, 1fr);
  align-items: start;
  gap: 24px;
  margin-top: 18px;

  /* Une seule colonne : on bascule entre l'édition et l'aperçu. */
  @media (max-width: ${bp.lg}) {
    grid-template-columns: minmax(0, 1fr);

    > :nth-child(${({ $view }) => ($view === "edit" ? 2 : 1)}) {
      display: none;
    }
  }
`;

const Stack = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
`;

const PreviewPane = styled.section`
  position: sticky;
  top: 96px;
  max-height: calc(100vh - 112px);
  overflow-y: auto;
  border-radius: 20px;
  border: 1px solid ${theme.border};
  background: rgba(255, 255, 255, 0.25);

  @media (max-width: ${bp.lg}) {
    position: static;
    max-height: none;
  }
`;

const BlockCard = styled.article<{ $open: boolean; $drop: "before" | "after" | null }>`
  border: 1px solid ${({ $open }) => ($open ? theme.primary : theme.border)};
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.86);
  color: ${theme.ink};
  box-shadow: ${({ $drop }) =>
    $drop ? `0 ${$drop === "before" ? -5 : 5}px 0 -1px ${theme.primary}` : "none"};
  /* La barre du haut est collante : le bloc ouvert ne doit pas passer dessous. */
  scroll-margin-top: 110px;

  @media (max-width: ${bp.sm}) {
    scroll-margin-top: 12px;
  }
`;

const BlockHead = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px;
`;

const Handle = styled.span`
  padding: 8px 6px;
  color: ${theme.inkFaint};
  cursor: grab;
  user-select: none;

  /* Le glisser-déposer natif n'existe pas au doigt : les flèches prennent le relais. */
  @media (pointer: coarse) {
    display: none;
  }
`;

const Toggle = styled.button`
  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 6px;
  border: none;
  border-radius: 10px;
  background: none;
  color: ${theme.primary};
  text-align: left;
  cursor: pointer;

  > span {
    min-width: 0;
  }

  strong,
  small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    color: ${theme.ink};
  }

  small {
    color: ${theme.inkSoft};
  }

  &:focus-visible {
    outline: 3px solid rgba(45, 91, 217, 0.45);
  }
`;

const BlockBody = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  padding: 6px 16px 16px;
`;

const Palette = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
`;

const PaletteButton = styled.button`
  display: grid;
  gap: 6px;
  align-content: start;
  padding: 12px;
  border: 1px solid ${theme.border};
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.86);
  color: ${theme.primary};
  text-align: left;
  cursor: pointer;

  strong {
    color: ${theme.ink};
  }

  small {
    color: ${theme.inkSoft};
  }

  &:hover,
  &:focus-visible {
    border-color: ${theme.primary};
    outline: none;
  }
`;

type Feedback = { tone: "success" | "danger"; message: string } | null;
type Confirmation = "leave" | "unpublish" | null;

const CONFIRM = {
  leave: {
    title: "Quitter sans enregistrer ?",
    message: "Les modifications non enregistrées seront perdues.",
    label: "Quitter",
  },
  unpublish: {
    title: "Retirer cette édition du site ?",
    message: "Elle repassera en brouillon et les visiteurs ne la verront plus. Tu pourras la republier.",
    label: "Retirer du site",
  },
};

interface EditionEditorProps {
  initial: EditionDraft;
  onClose: () => void;
}

export default function EditionEditor({ initial, onClose }: EditionEditorProps) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [openId, setOpenId] = useState<string | null>(initial.id === null ? initial.blocks[0]?.id ?? null : null);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState({ done: 0, total: 0 });
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [removed, setRemoved] = useState<{ block: EditionBlock; index: number } | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ id: string; side: "before" | "after" } | null>(null);
  const cards = useRef<Record<string, HTMLElement | null>>({});

  const published = draft.status === "published";
  const locked = busy || uploads.total > 0;

  useEffect(() => {
    if (!dirty) {
      return;
    }

    const warnUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Navigation interne : Next n'offre pas d'annulation, lever une erreur est l'usage.
    const warnRoute = () => {
      if (!window.confirm("Quitter sans enregistrer ? Les modifications seront perdues.")) {
        router.events.emit("routeChangeError");
        throw new Error("Navigation annulée : modifications non enregistrées.");
      }
    };

    window.addEventListener("beforeunload", warnUnload);
    router.events.on("routeChangeStart", warnRoute);
    return () => {
      window.removeEventListener("beforeunload", warnUnload);
      router.events.off("routeChangeStart", warnRoute);
    };
  }, [dirty, router.events]);

  const edit = (update: (current: EditionDraft) => EditionDraft) => {
    setDraft(update);
    setDirty(true);
    setFeedback(null);
  };

  const editBlocks = (update: (blocks: EditionBlock[]) => EditionBlock[]) =>
    edit((current) => ({ ...current, blocks: update(current.blocks) }));

  /** Ouvre un bloc et l'amène à l'écran, une fois rendu. */
  const reveal = (id: string) => {
    setOpenId(id);
    setView("edit");
    setTimeout(() => cards.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const addBlock = (type: BlockType) => {
    const block = createBlock(type);
    editBlocks((blocks) => blocks.concat(block));
    setRemoved(null);
    reveal(block.id);
  };

  const removeBlock = (index: number) => {
    setRemoved({ block: draft.blocks[index], index });
    editBlocks((blocks) => removeAt(blocks, index));
  };

  const undoRemove = () => {
    if (removed) {
      editBlocks((blocks) => insertAt(blocks, removed.index, removed.block));
      setRemoved(null);
    }
  };

  const drop = () => {
    const dragged = draft.blocks.find((block) => block.id === draggedId);

    if (!dragged || !dropTarget || dropTarget.id === draggedId) {
      return;
    }

    editBlocks((blocks) => {
      const others = blocks.filter((block) => block.id !== dragged.id);
      const target = others.findIndex((block) => block.id === dropTarget.id);
      return insertAt(others, dropTarget.side === "before" ? target : target + 1, dragged);
    });
  };

  const upload: Upload = async (...tasks) => {
    let remaining = tasks.length;
    // Plusieurs envois peuvent se chevaucher : le compteur repart à zéro quand tous sont finis.
    const finish = (count: number) =>
      setUploads(({ done, total }) =>
        done + count >= total ? { done: 0, total: 0 } : { done: done + count, total },
      );

    setUploads(({ done, total }) => ({ done, total: total + tasks.length }));
    setFeedback(null);

    try {
      for (const task of tasks) {
        await task();
        remaining -= 1;
        finish(1);
      }
    } catch (error) {
      setFeedback({ tone: "danger", message: errorMessage(error) });
      finish(remaining);
    }
  };

  const save = async (status: EditionDraft["status"]) => {
    setBusy(true);
    setFeedback(null);

    try {
      const { edition } = await veloApi.save({ ...draft, status });
      setDraft(edition);
      setDirty(false);
      setRemoved(null);
      setFeedback({
        tone: "success",
        message:
          status === "published"
            ? "C’est en ligne."
            : published
              ? "L’édition n’est plus visible sur le site."
              : "Brouillon enregistré.",
      });
    } catch (error) {
      setFeedback({ tone: "danger", message: errorMessage(error) });
    } finally {
      setBusy(false);
      setConfirmation(null);
    }
  };

  const state =
    uploads.total > 0
      ? `Envoi ${uploads.done + 1}/${uploads.total}…`
      : busy
        ? "Enregistrement…"
        : dirty
          ? "Modifications non enregistrées"
          : draft.id === null
            ? "Pas encore enregistrée"
            : "Tout est enregistré";

  return (
    <>
      <TopBar>
        <TopRow>
          <Identity>
            <Button
              type='button'
              $small
              $variant='secondary'
              disabled={locked}
              onClick={() => (dirty ? setConfirmation("leave") : onClose())}
            >
              ← Éditions
            </Button>
            <h1>{draft.title || "Sans titre"}</h1>
            <Badge $tone={published ? "success" : "neutral"}>{published ? "Publiée" : "Brouillon"}</Badge>
            <small role='status'>
              {locked && <Spinner aria-hidden='true' style={{ width: 12, height: 12, marginRight: 6 }} />}
              {state}
            </small>
          </Identity>
          <ButtonRow>
            {published ? (
              <>
                <Button as={Link} href={`/velo?edition=${draft.year}`} target='_blank' $small $variant='secondary'>
                  Voir la page ↗
                </Button>
                <Button type='button' $small $variant='secondary' disabled={locked} onClick={() => setConfirmation("unpublish")}>
                  Retirer du site
                </Button>
                <Button type='button' $small disabled={locked || !dirty} onClick={() => save("published")}>
                  Mettre à jour le site
                </Button>
              </>
            ) : (
              <>
                <Button type='button' $small $variant='secondary' disabled={locked} onClick={() => save("draft")}>
                  Enregistrer le brouillon
                </Button>
                <Button type='button' $small disabled={locked} onClick={() => save("published")}>
                  Publier
                </Button>
              </>
            )}
          </ButtonRow>
        </TopRow>
        {feedback && (
          <Banner $tone={feedback.tone} role={feedback.tone === "danger" ? "alert" : "status"}>
            {feedback.message}
          </Banner>
        )}
        {removed && (
          <Banner $tone='info' role='status' style={{ alignItems: "center" }}>
            <span>Bloc « {BLOCK_LABEL[removed.block.type]} » retiré.</span>
            <Button type='button' $small $variant='secondary' onClick={undoRemove}>
              Annuler
            </Button>
          </Banner>
        )}
      </TopBar>

      <MobileTabs>
        <TabBar role='tablist' aria-label='Affichage'>
          <Tab type='button' role='tab' aria-selected={view === "edit"} $active={view === "edit"} onClick={() => setView("edit")}>
            Modifier
          </Tab>
          <Tab type='button' role='tab' aria-selected={view === "preview"} $active={view === "preview"} onClick={() => setView("preview")}>
            Aperçu
          </Tab>
        </TabBar>
      </MobileTabs>

      <Columns $view={view}>
        <Stack>
          <Panel>
            <div style={{ display: "grid", gridTemplateColumns: "96px minmax(0, 1fr)", gap: 12 }}>
              <Field>
                Année
                <Input
                  type='number'
                  min={1900}
                  max={2100}
                  value={draft.year || ""}
                  onChange={(event) => edit((current) => ({ ...current, year: Number(event.target.value) }))}
                />
              </Field>
              <Field>
                Nom de l’édition
                <Input
                  value={draft.title}
                  maxLength={160}
                  onChange={(event) => edit((current) => ({ ...current, title: event.target.value }))}
                />
              </Field>
            </div>
          </Panel>

          {draft.blocks.map((block, index) => {
            const isOpen = block.id === openId;
            const label = BLOCK_LABEL[block.type];

            return (
              <BlockCard
                key={block.id}
                ref={(element) => {
                  cards.current[block.id] = element;
                }}
                $open={isOpen}
                $drop={dropTarget?.id === block.id && draggedId !== block.id ? dropTarget.side : null}
                onDragOver={(event) => {
                  // Ignore les fichiers glissés : ils visent les zones d'envoi.
                  if (draggedId) {
                    event.preventDefault();
                    const box = event.currentTarget.getBoundingClientRect();
                    const side = event.clientY < box.top + box.height / 2 ? "before" : "after";
                    if (dropTarget?.id !== block.id || dropTarget.side !== side) {
                      setDropTarget({ id: block.id, side });
                    }
                  }
                }}
                onDrop={(event) => {
                  if (draggedId) {
                    event.preventDefault();
                    drop();
                  }
                }}
              >
                <BlockHead>
                  <Handle
                    draggable
                    title='Glisser pour déplacer'
                    aria-hidden='true'
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", block.id);
                      const card = cards.current[block.id];
                      if (card) {
                        event.dataTransfer.setDragImage(card, 12, 24);
                      }
                      setDraggedId(block.id);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDropTarget(null);
                    }}
                  >
                    ⠿
                  </Handle>
                  <Toggle type='button' aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : block.id)}>
                    <BlockIcon type={block.type} />
                    <span>
                      <strong>{label}</strong>
                      <small>{blockSummary(block)}</small>
                    </span>
                  </Toggle>
                  <IconButton
                    type='button'
                    $variant='ghost'
                    disabled={index === 0}
                    aria-label={`Monter le bloc ${label}`}
                    onClick={() => editBlocks((blocks) => moveItem(blocks, index, index - 1))}
                  >
                    ↑
                  </IconButton>
                  <IconButton
                    type='button'
                    $variant='ghost'
                    disabled={index === draft.blocks.length - 1}
                    aria-label={`Descendre le bloc ${label}`}
                    onClick={() => editBlocks((blocks) => moveItem(blocks, index, index + 1))}
                  >
                    ↓
                  </IconButton>
                </BlockHead>
                {isOpen && (
                  <BlockBody>
                    <BlockFields
                      block={block}
                      upload={upload}
                      change={(update) =>
                        editBlocks((blocks) => blocks.map((item) => (item.id === block.id ? update(item) : item)))
                      }
                    />
                    <ButtonRow style={{ justifyContent: "flex-end" }}>
                      <Button type='button' $small $variant='danger' onClick={() => removeBlock(index)}>
                        Retirer ce bloc
                      </Button>
                    </ButtonRow>
                  </BlockBody>
                )}
              </BlockCard>
            );
          })}

          <h2 style={{ margin: "14px 0 0", fontSize: "1.1rem", color: theme.ink }}>Ajouter un bloc</h2>
          <Palette>
            {(Object.keys(BLOCK_LABEL) as BlockType[]).map((type) => (
              <PaletteButton key={type} type='button' onClick={() => addBlock(type)}>
                <BlockIcon type={type} />
                <strong>{BLOCK_LABEL[type]}</strong>
                <small>{BLOCK_HELP[type]}</small>
              </PaletteButton>
            ))}
          </Palette>
        </Stack>

        <PreviewPane aria-label='Aperçu de la page'>
          <EditionPreview blocks={draft.blocks} selectedId={openId} onSelect={reveal} />
        </PreviewPane>
      </Columns>

      <ConfirmDialog
        open={confirmation !== null}
        title={CONFIRM[confirmation ?? "leave"].title}
        message={CONFIRM[confirmation ?? "leave"].message}
        confirmLabel={CONFIRM[confirmation ?? "leave"].label}
        busy={busy}
        onConfirm={() => (confirmation === "unpublish" ? save("draft") : onClose())}
        onCancel={() => setConfirmation(null)}
      />
    </>
  );
}
