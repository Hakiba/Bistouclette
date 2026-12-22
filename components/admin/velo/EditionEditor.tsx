import Link from "next/link";
import { useRef, useState } from "react";
import styled from "styled-components";
import { errorMessage } from "../../../lib/api";
import {
  BLOCK_HELP,
  BLOCK_LABEL,
  blockSummary,
  createBlock,
  veloApi,
  type BlockType,
  type Edition,
  type EditionBlock,
  type EditionDraft,
} from "../../../lib/velo";
import { insertAt, moveItem, removeAt } from "../../../utils/list";
import { useUnsavedGuard } from "../../../lib/useUnsavedGuard";
import {
  Button,
  Confirm,
  Field,
  List,
  Message,
  Modal,
  Panel,
  PanelBody,
  Row,
  Small,
  Tag,
  TextLink,
  color,
  desktop,
  radius,
} from "../../ds";
import { AdminLayout } from "../AdminLayout";
import { BlockFields, OrderButtons, type Upload } from "./BlockFields";
import { BlockIcon } from "./BlockIcon";
import { EditionPreview } from "./EditionPreview";
import { RouteEditor } from "./RouteEditor";

/*
|--------------------------------------------------------------------------
| Éditeur d'une édition vélo
|--------------------------------------------------------------------------
|
| La liste des blocs, les champs du bloc choisi et la page en direct. Sur
| téléphone les deux premiers se suivent, et l'aperçu prend leur place.
|
*/

const Layout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 12px;

  > .edit {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: 12px;
  }

  &[data-view="edit"] > .preview,
  &[data-view="preview"] > .edit {
    display: none;
  }

  ${desktop} {
    grid-template-columns: minmax(0, 7fr) minmax(280px, 4fr);
    gap: 20px;

    > .edit {
      gap: 20px;
    }

    && > .edit {
      display: grid;
    }

    && > .preview {
      display: block;
    }
  }

  @container page (min-width: 1040px) {
    > .edit {
      grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    }
  }
`;

const BlockItem = styled.li`
  display: flex;
  align-items: center;
  border-bottom: 1px solid ${color.border};
  padding-right: 6px;

  &[data-open="true"] {
    background: ${color.skySoft};
    box-shadow: inset 4px 0 ${color.primary};
  }

  > button {
    flex: 1;
    min-width: 0;
    min-height: 60px;
    padding: 8px 8px 8px 16px;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    line-height: 1.3;
    cursor: pointer;
  }

  > button:hover b {
    color: ${color.primary};
  }

  b,
  small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  b {
    font-weight: 600;
  }

  small {
    color: ${color.inkSoft};
    font-size: 15px;
  }
`;

const Palette = styled.div`
  display: grid;
  gap: 8px;

  button {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 60px;
    padding: 8px 14px;
    border: 2px solid ${color.border};
    border-radius: ${radius.sm};
    background: ${color.surface};
    color: ${color.primary};
    font: inherit;
    line-height: 1.3;
    text-align: left;
    cursor: pointer;
  }

  button:hover {
    border-color: ${color.primary};
  }

  b,
  small {
    display: block;
    color: ${color.ink};
  }

  small {
    font-size: 15px;
  }
`;

const Identity = styled.div`
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  gap: 12px;
`;

/** Visible sur téléphone seulement : sur ordinateur l'aperçu est toujours là. */
const PhoneButton = styled(Button)`
  ${desktop} {
    display: none;
  }
`;

type Feedback = { tone: "ok" | "error"; message: string } | null;

interface EditionEditorProps {
  initial: EditionDraft;
  /** Bloc parcours ouvert, d'après l'adresse. */
  routeOpen: boolean;
  onRouteOpen: (open: boolean) => void;
  /** Adresses qui restent dans cet éditeur. */
  staysHere: (url: string) => boolean;
  onSaved: (edition: Edition) => Promise<void>;
}

export function EditionEditor({ initial, routeOpen, onRouteOpen, staysHere, onSaved }: EditionEditorProps) {
  const [draft, setDraft] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [routeDirty, setRouteDirty] = useState(false);
  const [openId, setOpenId] = useState<string | null>(initial.blocks[0]?.id ?? null);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState({ done: 0, total: 0 });
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [removed, setRemoved] = useState<{ block: EditionBlock; index: number } | null>(null);
  const [unpublishing, setUnpublishing] = useState(false);
  const fields = useRef<HTMLDivElement>(null);

  const published = draft.status === "published";
  const locked = busy || uploads.total > 0;
  const open = draft.blocks.find((block) => block.id === openId);
  // L'adresse ne dit pas lequel : le bloc choisi s'il est un parcours, sinon le premier.
  const route = [open, ...draft.blocks].find(
    (block): block is Extract<EditionBlock, { type: "route" }> => block?.type === "route",
  );

  const release = useUnsavedGuard(dirty || routeDirty, (url) => !routeDirty && staysHere(url));

  const edit = (update: (current: EditionDraft) => EditionDraft) => {
    setDraft(update);
    setDirty(true);
    setFeedback(null);
  };

  const editBlocks = (update: (blocks: EditionBlock[]) => EditionBlock[]) =>
    edit((current) => ({ ...current, blocks: update(current.blocks) }));

  const changeBlock = (id: string, update: (block: EditionBlock) => EditionBlock) =>
    editBlocks((blocks) => blocks.map((block) => (block.id === id ? update(block) : block)));

  /** Ouvre un bloc et amène ses champs à l'écran, une fois rendus. */
  const reveal = (id: string) => {
    setOpenId(id);
    setView("edit");
    setTimeout(() => {
      const box = fields.current?.getBoundingClientRect();
      if (box && (box.top < 70 || box.top > window.innerHeight / 2)) {
        fields.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 50);
  };

  const addBlock = (type: BlockType) => {
    const block = createBlock(type);
    editBlocks((blocks) => blocks.concat(block));
    setRemoved(null);
    setAdding(false);
    reveal(block.id);
  };

  const removeBlock = (block: EditionBlock) => {
    const index = draft.blocks.indexOf(block);
    editBlocks((blocks) => removeAt(blocks, index));
    setRemoved({ block, index });
    setOpenId(null);
  };

  const undoRemove = () => {
    if (removed) {
      editBlocks((blocks) => insertAt(blocks, removed.index, removed.block));
      setOpenId(removed.block.id);
      setRemoved(null);
    }
  };

  const upload: Upload = async (...tasks) => {
    let remaining = tasks.length;
    // Plusieurs envois peuvent se chevaucher : le compteur repart à zéro quand tous sont finis.
    const finish = (count: number) =>
      setUploads(({ done, total }) => (done + count >= total ? { done: 0, total: 0 } : { done: done + count, total }));

    setUploads(({ done, total }) => ({ done, total: total + tasks.length }));
    setFeedback(null);

    try {
      for (const task of tasks) {
        await task();
        remaining -= 1;
        finish(1);
      }
    } catch (error) {
      setFeedback({ tone: "error", message: errorMessage(error) });
      finish(remaining);
    }
  };

  const save = async (status: EditionDraft["status"]) => {
    setBusy(true);
    setFeedback(null);

    try {
      const { edition } = await veloApi.save({ ...draft, status });
      release();
      setDraft(edition);
      setDirty(false);
      setRemoved(null);
      setFeedback({
        tone: "ok",
        message:
          status === "published"
            ? "C’est en ligne."
            : published
              ? "L’édition n’est plus visible sur le site."
              : "Brouillon enregistré.",
      });
      await onSaved(edition);
    } catch (error) {
      setFeedback({ tone: "error", message: errorMessage(error) });
    }

    setBusy(false);
    setUnpublishing(false);
  };

  if (routeOpen && route) {
    const stats = draft.blocks.find((block) => block.type === "stats");
    const distance = stats?.type === "stats" ? stats.items.findIndex((item) => item.icon === "distance") : -1;

    return (
      <RouteEditor
        key={route.id}
        block={route}
        year={draft.year}
        announced={stats?.type === "stats" && distance >= 0 ? stats.items[distance].value : null}
        onAnnounce={(value) =>
          stats &&
          changeBlock(stats.id, (block) =>
            block.type === "stats"
              ? {
                  ...block,
                  items: block.items.map((item, index) => (index === distance ? { ...item, value } : item)),
                }
              : block,
          )
        }
        onChanged={setRouteDirty}
        onSave={(result) => {
          changeBlock(route.id, (block) => ({ ...block, ...result }) as EditionBlock);
          release();
          setOpenId(route.id);
          setFeedback({ tone: "ok", message: "Parcours prêt. Il reste à enregistrer l’édition pour le voir sur le site." });
          onRouteOpen(false);
        }}
        onBack={() => onRouteOpen(false)}
      />
    );
  }

  const state =
    uploads.total > 0
      ? `Envoi ${uploads.done + 1} sur ${uploads.total}…`
      : busy
        ? "Enregistrement…"
        : dirty
          ? "Modifications non enregistrées"
          : draft.id === null
            ? "Pas encore enregistrée"
            : "Tout est enregistré";

  return (
    <AdminLayout
      section='velo'
      title={draft.title || "Sans titre"}
      back='/admin/velo'
      status={
        <Row $gap={2}>
          <Tag $tone={published ? "ok" : "draft"}>{published ? "En ligne" : "Brouillon"}</Tag>
          <Small $soft role='status'>
            {state}
          </Small>
        </Row>
      }
      phoneSave={
        <PhoneButton type='button' $variant='second' onClick={() => {
            setView(view === "edit" ? "preview" : "edit");
            window.scrollTo(0, 0);
          }}
        >
          {view === "edit" ? "Aperçu" : "Modifier"}
        </PhoneButton>
      }
      save={
        published ? (
          <Button type='button' disabled={locked || !dirty} onClick={() => save("published")}>
            Mettre à jour
          </Button>
        ) : (
          <>
            <Button type='button' $variant='second' disabled={locked} onClick={() => save("draft")}>
              Enregistrer
            </Button>
            <Button type='button' disabled={locked} onClick={() => save("published")}>
              Publier
            </Button>
          </>
        )
      }
    >
      {feedback && <Message tone={feedback.tone}>{feedback.message}</Message>}
      {removed && (
        <Message>
          Bloc « {BLOCK_LABEL[removed.block.type]} » retiré.{" "}
          <TextLink as='button' type='button' onClick={undoRemove}>
            Le remettre
          </TextLink>
        </Message>
      )}

      <Layout data-view={view}>
        <div className='edit'>
          <Panel flush title='Blocs de la page'>
            <List>
              {draft.blocks.map((block, index) => (
                <BlockItem key={block.id} data-open={block.id === openId}>
                  <button type='button' aria-current={block.id === openId} onClick={() => reveal(block.id)}>
                    <b>{BLOCK_LABEL[block.type]}</b>
                    <small>{blockSummary(block)}</small>
                  </button>
                  <OrderButtons
                    label={`le bloc ${BLOCK_LABEL[block.type]}`}
                    index={index}
                    count={draft.blocks.length}
                    onMove={(offset) => editBlocks((blocks) => moveItem(blocks, index, index + offset))}
                  />
                </BlockItem>
              ))}
            </List>
            <PanelBody>
              <Button type='button' $variant='second' $block onClick={() => setAdding(true)}>
                Ajouter un bloc
              </Button>
            </PanelBody>
          </Panel>

          {/* Le bandeau du haut est collant : le bloc ouvert ne doit pas passer dessous. */}
          <div ref={fields} style={{ display: "grid", gap: 12, minWidth: 0, scrollMarginTop: 84 }}>
            {open && (
              <Panel
                key={open.id}
                title={BLOCK_LABEL[open.type]}
                aside={
                  <TextLink as='button' type='button' onClick={() => removeBlock(open)}>
                    Retirer ce bloc
                  </TextLink>
                }
              >
                <BlockFields
                  block={open}
                  upload={upload}
                  change={(update) => changeBlock(open.id, update)}
                  onRoute={() => onRouteOpen(true)}
                />
              </Panel>
            )}
            <Panel title='Édition'>
              <Identity>
                <Field
                  label='Année'
                  type='number'
                  min={1900}
                  max={2100}
                  value={draft.year || ""}
                  onChange={(event) => edit((current) => ({ ...current, year: Number(event.target.value) }))}
                />
                <Field
                  label='Nom'
                  value={draft.title}
                  maxLength={160}
                  onChange={(event) => edit((current) => ({ ...current, title: event.target.value }))}
                />
              </Identity>
              {published && (
                <Row>
                  <Button as={Link} href={`/velo?edition=${draft.year}`} target='_blank' $variant='second'>
                    Voir la page
                  </Button>
                  <Button type='button' $variant='danger' disabled={locked} onClick={() => setUnpublishing(true)}>
                    Retirer du site
                  </Button>
                </Row>
              )}
            </Panel>
          </div>
        </div>

        <div className='preview'>
          <EditionPreview blocks={draft.blocks} selectedId={openId} onSelect={reveal} />
        </div>
      </Layout>

      {adding && (
        <Modal title='Ajouter un bloc' onClose={() => setAdding(false)}>
          <Palette>
            {(Object.keys(BLOCK_LABEL) as BlockType[]).map((type) => (
              <button key={type} type='button' onClick={() => addBlock(type)}>
                <BlockIcon type={type} />
                <span>
                  <b>{BLOCK_LABEL[type]}</b>
                  <small>{BLOCK_HELP[type]}</small>
                </span>
              </button>
            ))}
          </Palette>
        </Modal>
      )}
      {unpublishing && (
        <Confirm
          title='Retirer cette édition du site ?'
          message='Elle repassera en brouillon et les visiteurs ne la verront plus. Tu pourras la republier.'
          confirmLabel='Retirer du site'
          busy={busy}
          onConfirm={() => save("draft")}
          onCancel={() => setUnpublishing(false)}
        />
      )}
    </AdminLayout>
  );
}
