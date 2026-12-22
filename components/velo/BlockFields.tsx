import { useState } from "react";
import styled from "styled-components";
import {
  EditionBlock,
  EditionImage,
  STAT_ICONS,
  StatIcon,
  mediaUrl,
  uploadGpx,
  uploadPhoto,
} from "../../lib/velo";
import { moveItem, removeAt, replaceAt } from "../../utils/list";
import { Button, ButtonRow, Field, IconButton, Input, Select, Textarea, theme } from "../ui";

/** Champs de saisie d'un bloc, selon son type. */

const Card = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  padding: 12px;
  border-radius: 14px;
  background: ${theme.surfaceSoft};
  border: 1px solid ${theme.border};
`;

const Row = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
`;

const Controls = styled.div`
  display: flex;
  flex-shrink: 0;
  gap: 4px;
`;

const StatRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
`;

const PhotoRow = styled.div`
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  align-items: center;
  gap: 12px;

  img {
    display: block;
    width: 96px;
    height: 72px;
    object-fit: cover;
    border-radius: 10px;
  }
`;

const Drop = styled.label<{ $over: boolean }>`
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: 16px;
  border: 2px dashed ${({ $over }) => ($over ? theme.primary : "rgba(45, 91, 217, 0.35)")};
  border-radius: ${theme.radiusSmall};
  background: ${({ $over }) => ($over ? theme.info : "rgba(255, 255, 255, 0.6)")};
  text-align: center;
  cursor: pointer;

  strong {
    color: ${theme.primary};
  }

  span {
    color: ${theme.inkSoft};
    font-size: 0.86rem;
  }

  &:focus-within {
    outline: 3px solid rgba(45, 91, 217, 0.45);
    outline-offset: 2px;
  }

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }
`;

/** Envoi de fichiers suivi par l'éditeur : l'enregistrement attend la fin. */
export type Upload = (...tasks: (() => Promise<void>)[]) => Promise<void>;

function FileDrop({
  label,
  hint,
  accept,
  multiple = false,
  onFiles,
}: {
  label: string;
  hint: string;
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const [over, setOver] = useState(false);
  const send = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length > 0) {
      onFiles(multiple ? files : files.slice(0, 1));
    }
  };

  return (
    <Drop
      $over={over}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        send(event.dataTransfer.files);
      }}
    >
      <strong>{label}</strong>
      <span>{hint}</span>
      <input
        type='file'
        accept={accept}
        multiple={multiple}
        aria-label={label}
        onChange={(event) => {
          send(event.target.files);
          // Permet de choisir à nouveau le même fichier après une erreur.
          event.target.value = "";
        }}
      />
    </Drop>
  );
}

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
    <Controls>
      <IconButton type='button' $variant='ghost' disabled={index === 0} aria-label={`Monter ${label}`} onClick={() => onMove(-1)}>
        ↑
      </IconButton>
      <IconButton type='button' $variant='ghost' disabled={index === count - 1} aria-label={`Descendre ${label}`} onClick={() => onMove(1)}>
        ↓
      </IconButton>
      <IconButton type='button' $variant='ghost' aria-label={`Retirer ${label}`} onClick={onRemove}>
        ✕
      </IconButton>
    </Controls>
  );
}

function AltInput({ image, onChange }: { image: EditionImage; onChange: (image: EditionImage) => void }) {
  return (
    <Input
      value={image.alt}
      maxLength={160}
      aria-label='Légende de la photo'
      placeholder='Légende (facultatif)'
      onChange={(event) => onChange({ ...image, alt: event.target.value })}
    />
  );
}

const STAT_EXAMPLE: Record<StatIcon, string> = {
  distance: "Ex. 358 km",
  elevation: "Ex. 5 800 m D+",
  days: "Ex. 5 jours",
  people: "Ex. 6 riders",
};

export type Change = (update: (block: EditionBlock) => EditionBlock) => void;

export default function BlockFields({ block, change, upload }: { block: EditionBlock; change: Change; upload: Upload }) {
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

  const imageField = ("image" in block || block.type === "cards") && (
    <>
      {block.image && (
        <Card>
          <PhotoRow>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaUrl(block.image.src)} alt='' />
            <AltInput image={block.image} onChange={(image) => patch({ image })} />
          </PhotoRow>
          <ButtonRow>
            <Button type='button' $small $variant='danger' onClick={() => patch({ image: null })}>
              Retirer la photo
            </Button>
          </ButtonRow>
        </Card>
      )}
      <FileDrop
        label={block.image ? "Remplacer la photo" : "Choisir une photo"}
        hint='ou glisse-la ici'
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
              <PhotoRow>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(image.src)} alt='' />
                <div>
                  <OrderButtons
                    label={`la photo ${index + 1}`}
                    index={index}
                    count={block.images.length}
                    onMove={(offset) => patch({ images: moveItem(block.images, index, index + offset) })}
                    onRemove={() => patch({ images: removeAt(block.images, index) })}
                  />
                  <AltInput image={image} onChange={(next) => patch({ images: replaceAt(block.images, index, next) })} />
                </div>
              </PhotoRow>
            </Card>
          ))}
          <FileDrop
            label='Ajouter des photos'
            hint='Plusieurs à la fois, ou glisse-les ici'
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
            <StatRow key={index}>
              <Select
                value={item.icon}
                aria-label={`Type du chiffre ${index + 1}`}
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
              <Input
                value={item.value}
                maxLength={160}
                aria-label={`Valeur du chiffre ${index + 1}`}
                placeholder={STAT_EXAMPLE[item.icon]}
                onChange={(event) =>
                  patch({ items: replaceAt(block.items, index, { ...item, value: event.target.value }) })
                }
              />
              <IconButton
                type='button'
                $variant='ghost'
                aria-label={`Retirer le chiffre ${index + 1}`}
                onClick={() => patch({ items: removeAt(block.items, index) })}
              >
                ✕
              </IconButton>
            </StatRow>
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
          {imageField}
          {block.items.map((item, index) => (
            <Card key={index}>
              <Row>
                <strong>Carte {index + 1}</strong>
                <OrderButtons
                  label={`la carte ${index + 1}`}
                  index={index}
                  count={block.items.length}
                  onMove={(offset) => patch({ items: moveItem(block.items, index, index + offset) })}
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
              <span style={{ overflowWrap: "anywhere" }}>{block.gpx.name}</span>
              <Button type='button' $small $variant='danger' onClick={() => patch({ gpx: null })}>
                Retirer le GPX
              </Button>
            </Row>
          )}
          <FileDrop
            label={block.gpx ? "Remplacer le fichier GPX" : "Choisir un fichier GPX"}
            hint='Les visiteurs pourront le télécharger'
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
