import styled from "styled-components";
import {
  STAT_ICONS,
  blockSummary,
  mediaUrl,
  trackOf,
  uploadPhoto,
  type EditionBlock,
  type EditionImage,
  type StatIcon,
} from "../../../lib/velo";
import { moveItem, removeAt, replaceAt } from "../../../utils/list";
import { Button, Field, FileDrop, IconButton, Photo, Row, Select, Small, Stack, TextArea, color, radius } from "../../ds";

/** Champs de saisie d'un bloc, selon son type. */

const Item = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid ${color.border};
`;

const ImagePair = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: center;
  gap: 12px;

  img {
    height: 130px;
    border-radius: ${radius.sm};
  }
`;

const Controls = styled.div`
  display: flex;
`;

const StatRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 44px;
  align-items: end;
  gap: 8px;

  > button {
    margin-bottom: 3px;
  }
`;

/** Envoi de fichiers suivi par l'éditeur : l'enregistrement attend la fin. */
export type Upload = (...tasks: (() => Promise<void>)[]) => Promise<void>;
export type Change = (update: (block: EditionBlock) => EditionBlock) => void;

/** Monter, descendre, retirer. */
export function OrderButtons({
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
  onRemove?: () => void;
}) {
  return (
    <Controls>
      <IconButton type='button' disabled={index === 0} aria-label={`Monter ${label}`} onClick={() => onMove(-1)}>
        ↑
      </IconButton>
      <IconButton
        type='button'
        disabled={index === count - 1}
        aria-label={`Descendre ${label}`}
        onClick={() => onMove(1)}
      >
        ↓
      </IconButton>
      {onRemove && (
        <IconButton type='button' aria-label={`Retirer ${label}`} onClick={onRemove}>
          ✕
        </IconButton>
      )}
    </Controls>
  );
}

function AltField({ image, onChange }: { image: EditionImage; onChange: (image: EditionImage) => void }) {
  return (
    <Field
      label='Description de la photo (facultatif)'
      value={image.alt}
      maxLength={160}
      onChange={(event) => onChange({ ...image, alt: event.target.value })}
    />
  );
}

const STAT_EXAMPLE: Record<StatIcon, string> = {
  distance: "358 km",
  elevation: "5 800 m",
  days: "5 jours",
  people: "6 cyclistes",
};

interface BlockFieldsProps {
  block: EditionBlock;
  change: Change;
  upload: Upload;
  /** Ouvre la préparation du parcours. */
  onRoute: () => void;
}

export function BlockFields({ block, change, upload, onRoute }: BlockFieldsProps) {
  // Les envois finissent plus tard : on repart toujours de l'état courant du
  // bloc, jamais de celui capturé au moment du clic.
  const patch = (values: object) => change((current) => ({ ...current, ...values }) as EditionBlock);

  const titleField = "title" in block && (
    <Field label='Titre' value={block.title} maxLength={160} onChange={(event) => patch({ title: event.target.value })} />
  );

  const textField = "text" in block && (
    <TextArea
      label='Texte'
      value={block.text}
      maxLength={10000}
      onChange={(event) => patch({ text: event.target.value })}
    />
  );

  const photoDrop = (
    <FileDrop
      label={"image" in block && block.image ? "Remplacer la photo" : "Choisir une photo"}
      hint='ou glisse-la ici'
      accept='image/*'
      onFiles={([file]) =>
        void upload(async () => {
          const image = await uploadPhoto(file);
          patch({ image });
        })
      }
    />
  );

  const imageField =
    ("image" in block || block.type === "cards") &&
    (block.image ? (
      <Stack>
        <ImagePair>
          <Photo src={mediaUrl(block.image.src)} alt='' />
          {photoDrop}
        </ImagePair>
        <AltField image={block.image} onChange={(image) => patch({ image })} />
        <Row>
          <Button type='button' $variant='danger' onClick={() => patch({ image: null })}>
            Retirer la photo
          </Button>
        </Row>
      </Stack>
    ) : (
      photoDrop
    ));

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
          <Select
            label='Sur ordinateur, la photo est'
            value={block.side}
            onChange={(event) => patch({ side: event.target.value })}
          >
            <option value='left'>à gauche du texte</option>
            <option value='right'>à droite du texte</option>
          </Select>
        </>
      );

    case "gallery":
      return (
        <>
          {titleField}
          <FileDrop
            label='Ajouter des photos'
            hint='Plusieurs à la fois, ou glisse-les ici'
            accept='image/*'
            multiple
            onFiles={(files) =>
              void upload(
                ...files.map((file) => async () => {
                  const image = await uploadPhoto(file);
                  change((current) =>
                    current.type === "gallery" ? { ...current, images: current.images.concat(image) } : current,
                  );
                }),
              )
            }
          />
          {block.images.map((image, index) => (
            <Item key={`${image.src}-${index}`}>
              <ImagePair>
                <Photo src={mediaUrl(image.src)} alt='' />
                <OrderButtons
                  label={`la photo ${index + 1}`}
                  index={index}
                  count={block.images.length}
                  onMove={(offset) => patch({ images: moveItem(block.images, index, index + offset) })}
                  onRemove={() => patch({ images: removeAt(block.images, index) })}
                />
              </ImagePair>
              <AltField image={image} onChange={(next) => patch({ images: replaceAt(block.images, index, next) })} />
            </Item>
          ))}
        </>
      );

    case "stats":
      return (
        <>
          {block.items.map((item, index) => (
            <StatRow key={index}>
              <Select
                label={`Chiffre ${index + 1}`}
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
              <Field
                label='Valeur'
                value={item.value}
                maxLength={160}
                placeholder={STAT_EXAMPLE[item.icon]}
                onChange={(event) =>
                  patch({ items: replaceAt(block.items, index, { ...item, value: event.target.value }) })
                }
              />
              <IconButton
                type='button'
                aria-label={`Retirer le chiffre ${index + 1}`}
                onClick={() => patch({ items: removeAt(block.items, index) })}
              >
                ✕
              </IconButton>
            </StatRow>
          ))}
          <Button
            type='button'
            $variant='second'
            $block
            onClick={() => patch({ items: block.items.concat({ icon: "distance", value: "" }) })}
          >
            Ajouter un chiffre
          </Button>
        </>
      );

    case "cards":
      return (
        <>
          {titleField}
          {imageField}
          {block.items.map((item, index) => (
            <Item key={index}>
              <Row $between>
                <strong>Carte {index + 1}</strong>
                <OrderButtons
                  label={`la carte ${index + 1}`}
                  index={index}
                  count={block.items.length}
                  onMove={(offset) => patch({ items: moveItem(block.items, index, index + offset) })}
                  onRemove={() => patch({ items: removeAt(block.items, index) })}
                />
              </Row>
              <Field
                label='Titre de la carte'
                value={item.title}
                maxLength={160}
                onChange={(event) =>
                  patch({ items: replaceAt(block.items, index, { ...item, title: event.target.value }) })
                }
              />
              <TextArea
                label='Texte de la carte'
                value={item.text}
                maxLength={10000}
                onChange={(event) =>
                  patch({ items: replaceAt(block.items, index, { ...item, text: event.target.value }) })
                }
              />
            </Item>
          ))}
          <Button
            type='button'
            $variant='second'
            $block
            onClick={() => patch({ items: block.items.concat({ title: "", text: "" }) })}
          >
            Ajouter une carte
          </Button>
        </>
      );

    case "route": {
      const track = trackOf(block);
      return (
        <>
          {titleField}
          {block.gpx && (
            <Stack $gap={1}>
              <strong style={{ overflowWrap: "anywhere" }}>{block.gpx.name}</strong>
              <Small $soft>{track ? blockSummary(block) : "Pas encore de carte en relief."}</Small>
            </Stack>
          )}
          <Row>
            <Button type='button' onClick={onRoute}>
              {track ? "Modifier le parcours" : block.gpx ? "Dessiner la carte" : "Importer un GPX"}
            </Button>
            {block.gpx && (
              <Button type='button' $variant='danger' onClick={() => patch({ gpx: null, track: null })}>
                Retirer le parcours
              </Button>
            )}
          </Row>
          {/* L'image ne sert que si le parcours n'est pas dessiné sur le relief. */}
          {!track && (
            <Stack $gap={3}>
              <Small $soft>Sans fichier GPX, tu peux montrer une simple image de la carte.</Small>
              {imageField}
            </Stack>
          )}
        </>
      );
    }
  }
}
