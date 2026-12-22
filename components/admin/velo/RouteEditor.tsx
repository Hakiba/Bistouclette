import { useEffect, useState, type FormEvent } from "react";
import styled from "styled-components";
import { MAP_FOCUS } from "../../../lib/relief";
import { roundDistance, stageFigures } from "../../../lib/tracks/build";
import { formatNumber, plural } from "../../../lib/text";
import { trackLength, type EditionBlock } from "../../../lib/velo";
import {
  Button,
  Columns,
  Field,
  FileDrop,
  Jersey,
  Loader,
  Message,
  Panel,
  PanelBody,
  Row,
  Small,
  Stack,
  Text,
  TextLink,
  Title3,
  color,
  radius,
  stageColor,
} from "../../ds";
import { formatStat } from "../../velo/EditionView";
import { RouteMap } from "../../velo/RouteMap";
import { AdminLayout } from "../AdminLayout";
import { RouteProfile } from "./RouteProfile";
import { useRoute, type RouteResult } from "./useRoute";

const Map = styled.div`
  /* Proportions du cadrage : aucun nom n'est rogné. */
  aspect-ratio: ${MAP_FOCUS[2]} / ${MAP_FOCUS[3]};
  overflow: hidden;
`;

const Stage = styled.section`
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  gap: 12px 14px;
  padding: 16px;

  & + & {
    border-top: 1px solid ${color.border};
  }

  .names {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
    gap: 12px;
  }

  .figures {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 16px;
    grid-column: 1 / -1;
  }
`;

const Chip = styled.button`
  min-height: 44px;
  padding: 6px 14px;
  border: 2px solid ${color.borderStrong};
  border-radius: ${radius.sm};
  background: ${color.surface};
  color: ${color.ink};
  font: inherit;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;

  &[aria-pressed="true"] {
    border-color: ${color.ink};
    background: ${color.ink};
    color: ${color.surface};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const NameForm = styled.form`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;

  > div {
    flex: 1 1 180px;
  }
`;

interface RouteEditorProps {
  block: Extract<EditionBlock, { type: "route" }>;
  year: number;
  /** Distance annoncée dans les chiffres clés, telle que saisie. */
  announced: string | null;
  onAnnounce: (value: string) => void;
  onChanged: (changed: boolean) => void;
  onSave: (result: RouteResult) => void;
  onBack: () => void;
}

/** Du fichier GPX à la carte de la page : étapes, noms et profil. */
export function RouteEditor({ block, year, announced, onAnnounce, onChanged, onSave, onBack }: RouteEditorProps) {
  const route = useRoute(block);
  const { loaded, track, stages, work, error } = route;
  const [placeName, setPlaceName] = useState("");
  const [announcedNow, setAnnouncedNow] = useState(announced);

  // Prévenir l'éditeur dès le premier changement, pour qu'il protège la saisie.
  useEffect(() => {
    onChanged(route.changed);
    return () => onChanged(false);
  }, [onChanged, route.changed]);

  const finish = async (save: () => Promise<RouteResult | null>) => {
    const result = await save();
    if (result) onSave(result);
  };

  const length = track ? trackLength(track) : 0;
  const shownLength = Number.parseFloat((announcedNow ?? "").replace(/\s/g, "").replace(",", "."));
  const height = loaded ? loaded.measured.heights[Math.round(route.cursor / loaded.measured.step)] : 0;
  const where = [
    `${formatNumber(Math.round(route.cursor * 10) / 10)} km`,
    `${formatNumber(Math.round(height ?? 0))} m`,
    route.near &&
      (route.near.distance < 1 ? route.near.name : `à ${Math.round(route.near.distance)} km de ${route.near.name}`),
  ]
    .filter(Boolean)
    .join(", ");
  const towns = new Set(stages.flatMap((stage) => [stage.from, stage.to]));
  const cursorAt = loaded?.relief.project(loaded.route.points[route.point]);

  const picker = (label: string, hint: string, add: boolean) => (
    <FileDrop
      label={label}
      hint={hint}
      accept='.gpx,application/gpx+xml'
      multiple
      disabled={work !== null}
      onFiles={(files) => void route.importFiles(files, add)}
    />
  );

  return (
    <AdminLayout
      section='velo'
      title={`Parcours ${year}`}
      back={onBack}
      status={track && <Small $soft>{`${plural(stages.length, "étape")}, ${length} km`}</Small>}
      save={
        track && (
          <Button type='button' disabled={work !== null || !route.changed} onClick={() => finish(route.save)}>
            Utiliser ce parcours
          </Button>
        )
      }
    >
      {work && <Loader>{work}</Loader>}
      {error && (
        <Stack $gap={3}>
          <Message tone='error'>{error}</Message>
          {(route.pending || (!loaded && block.gpx)) && !work && (
            <Row>
              <Button type='button' onClick={route.retry}>
                Réessayer
              </Button>
              {route.pending && (
                <Button type='button' $variant='second' onClick={() => finish(route.saveFileOnly)}>
                  Garder le GPX sans carte
                </Button>
              )}
            </Row>
          )}
        </Stack>
      )}

      {!loaded && !work && (
        <Panel title='Fichier GPX'>
          <Text>
            Le tracé est dessiné sur le relief et découpé en étapes. Tu pourras ensuite corriger les noms et les coupes.
          </Text>
          {picker("Choisir un fichier GPX", "Un seul, ou un par étape : ils sont mis bout à bout", false)}
        </Panel>
      )}

      {loaded && track && cursorAt && (
        <Columns $template='minmax(0, 4fr) minmax(0, 3fr)' $align='start' style={{ gap: 20 }}>
          <Stack>
            <Panel flush>
              <Map>
                <RouteMap track={track}>
                  <circle cx={cursorAt[0]} cy={cursorAt[1]} r={15} style={{ fill: color.highlight }} />
                </RouteMap>
              </Map>
              <PanelBody>
                <RouteProfile
                  route={loaded.measured}
                  stages={stages}
                  cursor={route.cursor}
                  onCursor={route.setCursor}
                  description={where}
                />
                <Title3 as='p'>{where}</Title3>
                <Row>
                  <Button type='button' disabled={!route.canCut} onClick={route.cut}>
                    Couper l’étape ici
                  </Button>
                  <Button type='button' $variant='second' disabled={!route.canUndo} onClick={route.undo}>
                    Annuler la dernière coupe
                  </Button>
                </Row>
              </PanelBody>
            </Panel>
            <Panel title={loaded.name}>
              <Small $soft>
                {loaded.route.breaks.length === 1
                  ? "Un seul tracé dans le fichier."
                  : `${loaded.route.breaks.length} tracés trouvés dans le fichier.`}{" "}
                {loaded.route.elevations
                  ? "Altitudes lues dans le fichier."
                  : "Altitudes ajoutées depuis le relief : le fichier n’en contient pas."}{" "}
                Relief : Terrain Tiles (Mapzen, AWS).
              </Small>
              {picker("Remplacer le parcours", "Un ou plusieurs fichiers GPX", false)}
              {picker("Ajouter un GPX à la suite", "Pour une étape enregistrée à part", true)}
            </Panel>
          </Stack>

          <Stack>
            <Panel flush title='Étapes'>
              {stages.map((stage, index) => {
                const { distance, climb, highest } = stageFigures(loaded.measured, stages, index);
                return (
                  <Stage key={stage.start} aria-label={`Étape ${index + 1}`}>
                    <Jersey size={54} color={stageColor(index)}>
                      {index + 1}
                    </Jersey>
                    <div className='names'>
                      <Field
                        label='Départ'
                        value={stage.from}
                        maxLength={160}
                        onChange={(event) => route.rename(index, "from", event.target.value)}
                      />
                      <Field
                        label='Arrivée'
                        value={stage.to}
                        maxLength={160}
                        onChange={(event) => route.rename(index, "to", event.target.value)}
                      />
                    </div>
                    <div className='figures'>
                      <b>{formatNumber(roundDistance(distance))} km</b>
                      <span>
                        <b>+{formatNumber(Math.round(climb / 50) * 50)} m</b> env.
                      </span>
                      <span>
                        Point haut <b>{formatNumber(Math.round(highest / 10) * 10)} m</b>
                      </span>
                      {index < stages.length - 1 && (
                        <TextLink as='button' type='button' onClick={() => route.merge(index)}>
                          Fusionner avec l’étape {index + 2}
                        </TextLink>
                      )}
                    </div>
                  </Stage>
                );
              })}
              <PanelBody>
                <Field
                  label='Titre au-dessus des étapes'
                  value={route.title}
                  maxLength={160}
                  onChange={(event) => route.setTitle(event.target.value)}
                />
              </PanelBody>
            </Panel>

            {announcedNow !== null && !(Math.abs(shownLength - length) < 1) && (
              <Panel title='Chiffres clés'>
                <Text>
                  {announcedNow
                    ? `La page affiche ${formatStat(announcedNow)}, le tracé en mesure ${length}.`
                    : "La distance n’est pas encore remplie."}
                </Text>
                <Row>
                  <Button
                    type='button'
                    $variant='second'
                    onClick={() => {
                      const value = `${formatNumber(length)} km`;
                      setAnnouncedNow(value);
                      onAnnounce(value);
                    }}
                  >
                    Afficher {length} km
                  </Button>
                </Row>
              </Panel>
            )}

            <Panel title='Lieux nommés sur la carte'>
              <Small $soft>Les départs et les arrivées sont toujours affichés.</Small>
              {route.places.length > 0 && (
                <Row $gap={2}>
                  {route.places
                    .filter((place) => !towns.has(place.name))
                    .map((place) => (
                      <Chip
                        key={place.name}
                        type='button'
                        aria-pressed={place.shown}
                        disabled={!place.shown && route.placesLeft <= 0}
                        onClick={() => route.togglePlace(place.name)}
                      >
                        {place.name}
                      </Chip>
                    ))}
                </Row>
              )}
              <NameForm
                onSubmit={(event: FormEvent) => {
                  event.preventDefault();
                  route.namePoint(placeName.trim());
                  setPlaceName("");
                }}
              >
                <Field
                  label='Nommer le point du curseur'
                  value={placeName}
                  maxLength={60}
                  required
                  pattern='.*\S.*'
                  title='Un nom de lieu'
                  onChange={(event) => setPlaceName(event.target.value)}
                />
                <Button type='submit' $variant='second' disabled={route.placesLeft <= 0}>
                  Ajouter
                </Button>
              </NameForm>
            </Panel>
          </Stack>
        </Columns>
      )}
    </AdminLayout>
  );
}
