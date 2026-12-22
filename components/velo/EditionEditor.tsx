import { useCallback, useEffect, useState } from "react";
import styled from "styled-components";
import { errorMessage } from "../../lib/api";
import {
  BLOCK_LABEL,
  BlockType,
  EditionBlock,
  EditionDraft,
  EditionImage,
  EditionSummary,
  STAT_ICONS,
  StatIcon,
  createBlock,
  createDraft,
  mediaUrl,
  uploadGpx,
  uploadPhoto,
  veloApi,
} from "../../lib/velo";
import ConfirmDialog from "../ConfirmDialog";
import {
  Badge,
  Banner,
  Button,
  ButtonRow,
  EmptyState,
  Field,
  Input,
  Panel,
  PanelHeader,
  Section,
  Select,
  Spinner,
  Textarea,
  bp,
  theme,
} from "../ui";
import EditionView from "./EditionView";

/*
|--------------------------------------------------------------------------
| Éditeur des éditions vélo
|--------------------------------------------------------------------------
|
| Une édition est une liste de blocs prédéfinis, à remplir et à réordonner.
| L'aperçu utilise le même rendu que la page publique.
|
*/

const Stack = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
`;

const Card = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  padding: 16px;
  border-radius: 18px;
  background: ${theme.surfaceSoft};
  border: 1px solid ${theme.border};
`;

const Row = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
`;

const Columns = styled.div<{ $template?: string }>`
  display: grid;
  grid-template-columns: ${({ $template = "repeat(2, minmax(0, 1fr))" }) => $template};
  align-items: end;
  gap: 12px;

  @media (max-width: ${bp.sm}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const Thumbnail = styled.img`
  display: block;
  width: 160px;
  max-width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 12px;
`;

/* C'est la section qui colle : un panneau collant resterait borné à elle. */
const SaveBar = styled(Section)`
  position: sticky;
  bottom: 12px;
  z-index: 5;

  > div {
    background: ${theme.surfaceStrong};
  }

  /* Sur mobile la barre couvrirait la moitié de l'écran. */
  @media (max-width: ${bp.sm}) {
    position: static;
  }
`;

type Feedback = { tone: "success" | "danger"; message: string } | null;
type Confirmation = { kind: "leave" } | { kind: "restore" } | { kind: "delete"; edition: EditionSummary } | null;

function move<T>(items: T[], index: number, offset: number): T[] {
  const next = items.slice();
  const [item] = next.splice(index, 1);
  next.splice(index + offset, 0, item);
  return next;
}

const replaceAt = <T,>(items: T[], index: number, value: T) =>
  items.map((item, position) => (position === index ? value : item));

const removeAt = <T,>(items: T[], index: number) => items.filter((_, position) => position !== index);

/** Boutons monter / descendre / retirer, communs aux blocs et à leurs éléments. */
function OrderButtons({
  label,
  index,
  count,
  onMove,
  onRemove,
}: {
  label: string;
  index: number;
  count: number;
  onMove: (offset: number) => void;
  onRemove: () => void;
}) {
  return (
    <ButtonRow>
      <Button type='button' $small $variant='secondary' disabled={index === 0} aria-label={`Monter ${label}`} onClick={() => onMove(-1)}>
        ↑
      </Button>
      <Button type='button' $small $variant='secondary' disabled={index === count - 1} aria-label={`Descendre ${label}`} onClick={() => onMove(1)}>
        ↓
      </Button>
      <Button type='button' $small $variant='danger' aria-label={`Retirer ${label}`} onClick={onRemove}>
        Retirer
      </Button>
    </ButtonRow>
  );
}

/** Envoi de fichiers suivi par l'éditeur : l'enregistrement attend la fin. */
type Upload = (...tasks: (() => Promise<void>)[]) => Promise<void>;

function FileField({
  label,
  accept,
  multiple = false,
  onFiles,
}: {
  label: string;
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}) {
  return (
    <Field>
      {label}
      <Input
        type='file'
        accept={accept}
        multiple={multiple}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          // Permet de choisir à nouveau le même fichier après une erreur.
          event.target.value = "";
          if (files.length > 0) {
            onFiles(files);
          }
        }}
      />
    </Field>
  );
}

function AltField({ image, onChange }: { image: EditionImage; onChange: (image: EditionImage) => void }) {
  return (
    <Field>
      Description de la photo
      <Input
        value={image.alt}
        maxLength={160}
        placeholder='Ex. Le groupe au sommet du col'
        onChange={(event) => onChange({ ...image, alt: event.target.value })}
      />
    </Field>
  );
}

type Change = (update: (block: EditionBlock) => EditionBlock) => void;

function BlockFields({ block, change, upload }: { block: EditionBlock; change: Change; upload: Upload }) {
  // Les envois finissent plus tard : on repart toujours de l'état courant du
  // bloc, jamais de celui capturé au moment du clic.
  const patch = (values: object) => change((current) => ({ ...current, ...values }) as EditionBlock);

  const titleField = "title" in block && (
    <Field>
      Titre
      <Input value={block.title} maxLength={160} onChange={(event) => patch({ title: event.target.value })} />
    </Field>
  );

  const textField = "text" in block && (
    <Field>
      Texte
      <Textarea value={block.text} maxLength={10000} onChange={(event) => patch({ text: event.target.value })} />
    </Field>
  );

  const imageField = "image" in block && (
    <>
      {block.image && (
        <>
          <Row>
            <Thumbnail src={mediaUrl(block.image.src)} alt={block.image.alt} />
            <Button type='button' $small $variant='danger' onClick={() => patch({ image: null })}>
              Retirer la photo
            </Button>
          </Row>
          <AltField image={block.image} onChange={(image) => patch({ image })} />
        </>
      )}
      <FileField
        label={block.image ? "Remplacer la photo" : "Photo"}
        accept='image/*'
        onFiles={([file]) =>
          upload(async () => {
            const image = await uploadPhoto(file);
            patch({ image });
          })
        }
      />
    </>
  );

  switch (block.type) {
    case "hero":
    case "text":
      return (
        <>
          {titleField}
          {textField}
          {imageField}
        </>
      );

    case "media":
      return (
        <>
          {titleField}
          {textField}
          {imageField}
          <Field>
            Position de la photo
            <Select value={block.side} onChange={(event) => patch({ side: event.target.value })}>
              <option value='left'>À gauche du texte</option>
              <option value='right'>À droite du texte</option>
            </Select>
          </Field>
        </>
      );

    case "gallery":
      return (
        <>
          {titleField}
          {block.images.map((image, index) => (
            <Card key={`${image.src}-${index}`}>
              <Row>
                <Thumbnail src={mediaUrl(image.src)} alt={image.alt} />
                <OrderButtons
                  label={`la photo ${index + 1}`}
                  index={index}
                  count={block.images.length}
                  onMove={(offset) => patch({ images: move(block.images, index, offset) })}
                  onRemove={() => patch({ images: removeAt(block.images, index) })}
                />
              </Row>
              <AltField image={image} onChange={(next) => patch({ images: replaceAt(block.images, index, next) })} />
            </Card>
          ))}
          <FileField
            label='Ajouter des photos'
            accept='image/*'
            multiple
            onFiles={(files) =>
              upload(
                ...files.map((file) => async () => {
                  const image = await uploadPhoto(file);
                  change((current) =>
                    current.type === "gallery" ? { ...current, images: current.images.concat(image) } : current,
                  );
                }),
              )
            }
          />
        </>
      );

    case "stats":
      return (
        <>
          {block.items.map((item, index) => (
            <Columns key={index} $template='minmax(0, 1fr) minmax(0, 1fr) auto'>
              <Field>
                Icône
                <Select
                  value={item.icon}
                  onChange={(event) =>
                    patch({ items: replaceAt(block.items, index, { ...item, icon: event.target.value as StatIcon }) })
                  }
                >
                  {(Object.keys(STAT_ICONS) as StatIcon[]).map((icon) => (
                    <option key={icon} value={icon}>
                      {STAT_ICONS[icon].label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field>
                Valeur
                <Input
                  value={item.value}
                  maxLength={160}
                  placeholder='Ex. 358 km'
                  onChange={(event) =>
                    patch({ items: replaceAt(block.items, index, { ...item, value: event.target.value }) })
                  }
                />
              </Field>
              <OrderButtons
                label={`le chiffre ${index + 1}`}
                index={index}
                count={block.items.length}
                onMove={(offset) => patch({ items: move(block.items, index, offset) })}
                onRemove={() => patch({ items: removeAt(block.items, index) })}
              />
            </Columns>
          ))}
          <ButtonRow>
            <Button
              type='button'
              $small
              $variant='secondary'
              onClick={() => patch({ items: block.items.concat({ icon: "distance", value: "" }) })}
            >
              Ajouter un chiffre
            </Button>
          </ButtonRow>
        </>
      );

    case "cards":
      return (
        <>
          {titleField}
          {block.items.map((item, index) => (
            <Card key={index}>
              <Row>
                <strong>Carte {index + 1}</strong>
                <OrderButtons
                  label={`la carte ${index + 1}`}
                  index={index}
                  count={block.items.length}
                  onMove={(offset) => patch({ items: move(block.items, index, offset) })}
                  onRemove={() => patch({ items: removeAt(block.items, index) })}
                />
              </Row>
              <Field>
                Titre de la carte
                <Input
                  value={item.title}
                  maxLength={160}
                  onChange={(event) =>
                    patch({ items: replaceAt(block.items, index, { ...item, title: event.target.value }) })
                  }
                />
              </Field>
              <Field>
                Texte de la carte
                <Textarea
                  value={item.text}
                  maxLength={10000}
                  onChange={(event) =>
                    patch({ items: replaceAt(block.items, index, { ...item, text: event.target.value }) })
                  }
                />
              </Field>
            </Card>
          ))}
          <ButtonRow>
            <Button
              type='button'
              $small
              $variant='secondary'
              onClick={() => patch({ items: block.items.concat({ title: "", text: "" }) })}
            >
              Ajouter une carte
            </Button>
          </ButtonRow>
        </>
      );

    case "route":
      return (
        <>
          {titleField}
          {imageField}
          {block.gpx && (
            <Row>
              <span>Fichier actuel : {block.gpx.name}</span>
              <Button type='button' $small $variant='danger' onClick={() => patch({ gpx: null })}>
                Retirer le GPX
              </Button>
            </Row>
          )}
          <FileField
            label={block.gpx ? "Remplacer le fichier GPX" : "Fichier GPX"}
            accept='.gpx'
            onFiles={([file]) =>
              upload(async () => {
                const gpx = await uploadGpx(file);
                patch({ gpx });
              })
            }
          />
        </>
      );
  }
}

export default function EditionEditor() {
  const [editions, setEditions] = useState<EditionSummary[] | null>(null);
  const [draft, setDraft] = useState<EditionDraft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState({ done: 0, total: 0 });
  const [newBlock, setNewBlock] = useState<BlockType>("text");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [confirmation, setConfirmation] = useState<Confirmation>(null);

  const load = useCallback(async () => {
    try {
      setEditions((await veloApi.list()).editions);
    } catch (error) {
      setEditions((current) => current ?? []);
      setFeedback({ tone: "danger", message: errorMessage(error) });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!dirty) {
      return;
    }

    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit = (update: (current: EditionDraft) => EditionDraft) => {
    setDraft((current) => current && update(current));
    setDirty(true);
  };

  const open = (next: EditionDraft | null) => {
    setDraft(next);
    setDirty(false);
    setPreview(false);
    setConfirmation(null);
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setFeedback(null);

    try {
      await action();
    } catch (error) {
      setFeedback({ tone: "danger", message: errorMessage(error) });
    } finally {
      setBusy(false);
    }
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

  const save = (status: EditionDraft["status"]) =>
    run(async () => {
      if (!draft) {
        return;
      }

      const { message, edition } = await veloApi.save({ ...draft, status });
      setDraft(edition);
      setDirty(false);
      setFeedback({ tone: "success", message });
      await load();
    });

  const remove = (edition: EditionSummary) =>
    run(async () => {
      try {
        const { message } = await veloApi.remove(edition.id);
        setFeedback({ tone: "success", message });
        await load();
      } finally {
        setConfirmation(null);
      }
    });

  const restore = () =>
    run(async () => {
      try {
        const { message } = await veloApi.restore2023();
        setFeedback({ tone: "success", message });
        await load();
      } finally {
        setConfirmation(null);
      }
    });

  const confirmCopy = {
    leave: {
      title: "Quitter sans enregistrer ?",
      message: "Les modifications non enregistrées seront perdues.",
      label: "Quitter",
      action: () => open(null),
    },
    restore: {
      title: "Rétablir l’édition 2023 d’origine ?",
      message: "La page d’origine sera remise en ligne. Les modifications faites depuis sur l’édition 2023 seront perdues.",
      label: "Rétablir",
      action: restore,
    },
    delete: {
      title: "Supprimer cette édition ?",
      message:
        confirmation?.kind === "delete"
          ? `« ${confirmation.edition.title} » sera supprimée. Cette action est définitive.`
          : "",
      label: "Supprimer",
      action: () => confirmation?.kind === "delete" && remove(confirmation.edition),
    },
  }[confirmation?.kind ?? "leave"];

  const createEdition = () => {
    // Première année libre, à partir de l'année en cours.
    let year = new Date().getFullYear();
    while (editions?.some((edition) => edition.year === year)) {
      year += 1;
    }
    setFeedback(null);
    open(createDraft(year));
  };

  const locked = busy || uploads.total > 0;

  const feedbackBanner = feedback && (
    <Banner $tone={feedback.tone} role={feedback.tone === "danger" ? "alert" : "status"}>
      {feedback.message}
    </Banner>
  );

  const dialog = (
    <ConfirmDialog
      open={confirmation !== null}
      title={confirmCopy.title}
      message={confirmCopy.message}
      confirmLabel={confirmCopy.label}
      busy={busy}
      onConfirm={confirmCopy.action}
      onCancel={() => setConfirmation(null)}
    />
  );

  if (!draft) {
    return (
      <Section>
        <Panel>
          <PanelHeader>
            <h2>Éditions vélo</h2>
            <span>La plus récente publiée s’affiche sur /velo</span>
          </PanelHeader>
          <Stack>
            {feedbackBanner}
            <ButtonRow>
              <Button type='button' onClick={createEdition} disabled={locked || editions === null}>
                Nouvelle édition
              </Button>
              <Button
                type='button'
                $variant='secondary'
                onClick={() => setConfirmation({ kind: "restore" })}
                disabled={locked || editions === null}
              >
                Rétablir l’édition 2023 d’origine
              </Button>
            </ButtonRow>
            {editions === null && (
              <ButtonRow>
                <Spinner aria-hidden='true' />
                <span>Chargement des éditions…</span>
              </ButtonRow>
            )}
            {editions?.length === 0 && <EmptyState>Aucune édition enregistrée.</EmptyState>}
            {editions?.map((edition) => (
              <Card key={edition.id}>
                <Row>
                  <div>
                    <strong>
                      {edition.year} · {edition.title}
                    </strong>{" "}
                    <Badge $tone={edition.status === "published" ? "success" : "neutral"}>
                      {edition.status === "published" ? "Publiée" : "Brouillon"}
                    </Badge>
                  </div>
                  <ButtonRow>
                    <Button
                      type='button'
                      $small
                      $variant='secondary'
                      disabled={locked}
                      onClick={() => run(async () => open((await veloApi.find(edition.id)).edition))}
                    >
                      Modifier
                    </Button>
                    <Button
                      type='button'
                      $small
                      $variant='danger'
                      disabled={locked}
                      onClick={() => setConfirmation({ kind: "delete", edition })}
                    >
                      Supprimer
                    </Button>
                  </ButtonRow>
                </Row>
              </Card>
            ))}
          </Stack>
        </Panel>
        {dialog}
      </Section>
    );
  }

  const published = draft.status === "published";

  return (
    <>
      <Section>
        <Panel>
          <PanelHeader>
            <h2>{draft.id === null ? "Nouvelle édition" : `Modifier l’édition ${draft.year}`}</h2>
            <span>{published ? "Publiée" : "Brouillon"}</span>
          </PanelHeader>
          <Columns $template='140px minmax(0, 1fr)'>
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
              Titre de l’édition
              <Input
                value={draft.title}
                maxLength={160}
                onChange={(event) => edit((current) => ({ ...current, title: event.target.value }))}
              />
            </Field>
          </Columns>
        </Panel>
      </Section>

      {preview ? (
        <Section aria-label='Aperçu de la page'>
          <EditionView blocks={draft.blocks} />
        </Section>
      ) : (
        <Section>
          <Stack>
            {draft.blocks.map((block, index) => (
              <Panel key={block.id}>
                <Stack>
                  <Row>
                    <h3 style={{ margin: 0 }}>
                      {index + 1}. {BLOCK_LABEL[block.type]}
                    </h3>
                    <OrderButtons
                      label={`le bloc ${index + 1}`}
                      index={index}
                      count={draft.blocks.length}
                      onMove={(offset) =>
                        edit((current) => ({ ...current, blocks: move(current.blocks, index, offset) }))
                      }
                      onRemove={() => edit((current) => ({ ...current, blocks: removeAt(current.blocks, index) }))}
                    />
                  </Row>
                  <BlockFields
                    block={block}
                    upload={upload}
                    change={(update) =>
                      edit((current) => ({
                        ...current,
                        blocks: current.blocks.map((item) => (item.id === block.id ? update(item) : item)),
                      }))
                    }
                  />
                </Stack>
              </Panel>
            ))}

            <Panel>
              <Columns $template='minmax(0, 1fr) auto'>
                <Field>
                  Ajouter un bloc
                  <Select value={newBlock} onChange={(event) => setNewBlock(event.target.value as BlockType)}>
                    {(Object.keys(BLOCK_LABEL) as BlockType[]).map((type) => (
                      <option key={type} value={type}>
                        {BLOCK_LABEL[type]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Button
                  type='button'
                  $variant='secondary'
                  onClick={() =>
                    edit((current) => ({ ...current, blocks: current.blocks.concat(createBlock(newBlock)) }))
                  }
                >
                  Ajouter
                </Button>
              </Columns>
            </Panel>
          </Stack>
        </Section>
      )}

      <SaveBar>
        <Panel>
          <Stack>
            {feedbackBanner}
            {uploads.total > 0 && (
              <ButtonRow role='status'>
                <Spinner aria-hidden='true' />
                <span>
                  Envoi {uploads.done + 1}/{uploads.total}…
                </span>
              </ButtonRow>
            )}
            <ButtonRow>
              <Button type='button' disabled={locked} onClick={() => save("published")}>
                {published ? "Enregistrer et mettre en ligne" : "Publier"}
              </Button>
              <Button type='button' $variant='secondary' disabled={locked} onClick={() => save("draft")}>
                {published ? "Repasser en brouillon" : "Enregistrer le brouillon"}
              </Button>
              <Button type='button' $variant='secondary' onClick={() => setPreview((current) => !current)}>
                {preview ? "Revenir à l’édition" : "Aperçu"}
              </Button>
              <Button
                type='button'
                $variant='ghost'
                disabled={locked}
                onClick={() => (dirty ? setConfirmation({ kind: "leave" }) : open(null))}
              >
                Retour à la liste
              </Button>
            </ButtonRow>
          </Stack>
        </Panel>
      </SaveBar>
      {dialog}
    </>
  );
}
