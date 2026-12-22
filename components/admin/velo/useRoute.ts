import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { errorMessage } from "../../../lib/api";
import { joinRoutes, parseGpx, writeGpx, type Route } from "../../../lib/gpx";
import { loadRelief, type Relief } from "../../../lib/relief";
import {
  MAX_PLACES,
  MAX_STAGES,
  buildTrack,
  defaultPlaces,
  defaultStages,
  measure,
  nearest,
  pointAt,
  restoreStages,
  type Measured,
  type PlaceDraft,
  type StageDraft,
} from "../../../lib/tracks/build";
import { mediaUrl, trackOf, uploadGpx, uploadRelief, type EditionBlock } from "../../../lib/velo";

type RouteBlock = Extract<EditionBlock, { type: "route" }>;
export type RouteResult = Pick<RouteBlock, "gpx" | "track">;
export type PlaceChoice = PlaceDraft & { shown: boolean };

type Loaded = {
  name: string;
  route: Route;
  measured: Measured;
  relief: Relief;
  /** Adresse locale du fond de carte, le temps de la préparation. */
  preview: string;
  /** Fichier déjà enregistré, repris tel quel. */
  source: string | null;
};

type Draft = { title: string; stages: StageDraft[]; places: PlaceChoice[] };

/** Parcours en préparation : lecture du GPX, coupes, noms, puis envoi. */
export function useRoute(block: RouteBlock) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [draft, setDraft] = useState<Draft>({ title: "", stages: [], places: [] });
  const [history, setHistory] = useState<StageDraft[][]>([]);
  const [cursor, setCursor] = useState(0);
  const [changed, setChanged] = useState(false);
  const [work, setWork] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Fichier lu dont la carte n'a pas pu être dessinée. */
  const [pending, setPending] = useState<{ route: Route; name: string; source: string | null } | null>(null);
  // Seul le dernier fichier choisi compte, et rien n'est affiché après avoir quitté la page.
  const turn = useRef(0);

  const open = useCallback(
    async (route: Route, name: string, source: string | null) => {
      const mine = ++turn.current;
      setWork("Dessin de la carte en relief…");
      setError(null);
      setPending(null);

      try {
        const relief = await loadRelief(route.points);
        if (mine !== turn.current) return;
        const measured = measure(route, relief);
        const saved = source ? trackOf(block) : null;
        const stages = (saved && restoreStages(measured, saved)) || defaultStages(route);
        setLoaded({ name, route, measured, relief, source, preview: URL.createObjectURL(relief.image) });
        setDraft({
          title: saved?.title ?? (stages.length > 1 ? "Les étapes" : "Le profil"),
          stages,
          places: defaultPlaces(route, relief, stages, saved),
        });
        setHistory([]);
        setCursor(measured.total / 2);
        setChanged(!saved || !block.track);
      } catch (cause) {
        if (mine !== turn.current) return;
        setError(errorMessage(cause));
        setPending({ route, name, source });
      }

      setWork(null);
    },
    [block],
  );

  const preview = loaded?.preview;
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  // Le parcours déjà enregistré est rouvert une seule fois, à l'arrivée.
  const openSaved = useCallback(async () => {
    if (!block.gpx) return;
    const mine = ++turn.current;
    setWork("Lecture du parcours…");
    setError(null);

    try {
      const response = await fetch(mediaUrl(block.gpx.src));
      if (!response.ok) throw new Error("Le fichier GPX enregistré est introuvable. Importe-le à nouveau.");
      const route = parseGpx(await response.text());
      if (mine === turn.current) await open(route, block.gpx.name, block.gpx.src);
    } catch (cause) {
      if (mine !== turn.current) return;
      setError(errorMessage(cause));
      setWork(null);
    }
  }, [block.gpx, open]);

  const [initial] = useState(() => openSaved);
  useEffect(() => {
    void initial();
    return () => {
      turn.current += 1;
    };
  }, [initial]);

  /** Lit des fichiers. `add` : à la suite du parcours affiché, sinon à sa place. */
  const importFiles = async (files: File[], add: boolean) => {
    setError(null);

    try {
      const routes = await Promise.all(files.map(async (file) => parseGpx(await file.text())));
      const all = add && loaded ? [loaded.route, ...routes] : routes;
      await open(all.reduce(joinRoutes), all.length === 1 ? files[0].name : "parcours.gpx", null);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  };

  const edit = (update: (current: Draft) => Draft) => {
    setDraft(update);
    setChanged(true);
  };

  const setStages = (stages: StageDraft[]) => {
    setHistory((past) => past.concat([draft.stages]));
    edit((current) => ({ ...current, stages }));
  };

  /* Le point sous le curseur : son indice, son étape et le lieu connu le plus proche. */
  const point = loaded ? pointAt(loaded.measured, cursor) : 0;
  const stageIndex = Math.max(0, draft.stages.findLastIndex((stage) => stage.start <= point));
  const near = loaded ? nearest(draft.places, loaded.route.points[point]) : null;

  const canCut = (() => {
    if (!loaded || draft.stages.length >= MAX_STAGES) return false;
    const { distances, total } = loaded.measured;
    const from = distances[draft.stages[stageIndex].start];
    const to = draft.stages[stageIndex + 1] ? distances[draft.stages[stageIndex + 1].start] : total;
    const margin = Math.min(0.5, total / 50);
    return cursor - from > margin && to - cursor > margin;
  })();

  const cut = () => {
    const stage = draft.stages[stageIndex];
    const name = near && near.distance < 3 ? near.name : "";
    setStages([
      ...draft.stages.slice(0, stageIndex),
      { ...stage, to: name },
      { start: point, from: name, to: stage.to },
      ...draft.stages.slice(stageIndex + 1),
    ]);
  };

  /** Réunit une étape et la suivante. */
  const merge = (index: number) =>
    setStages([
      ...draft.stages.slice(0, index),
      { ...draft.stages[index], to: draft.stages[index + 1].to },
      ...draft.stages.slice(index + 2),
    ]);

  const undo = () => {
    edit((current) => ({ ...current, stages: history[history.length - 1] }));
    setHistory((past) => past.slice(0, -1));
  };

  const rename = (index: number, side: "from" | "to", name: string) =>
    edit((current) => ({
      ...current,
      stages: current.stages.map((stage, position) => {
        if (position === index) return { ...stage, [side]: name };
        // L'arrivée d'une étape est le départ de la suivante tant qu'on n'a pas dit le contraire.
        const linked = side === "to" ? position === index + 1 : position === index - 1;
        const other = side === "to" ? "from" : "to";
        return linked && stage[other] === current.stages[index][side] ? { ...stage, [other]: name } : stage;
      }),
    }));

  const togglePlace = (name: string) =>
    edit((current) => ({
      ...current,
      places: current.places.map((place) => (place.name === name ? { ...place, shown: !place.shown } : place)),
    }));

  const namePoint = (name: string) => {
    if (!loaded) return;
    // « Puy », « Col »… : un sommet reste nommé sur téléphone.
    const kind = /^(puy|col|pic|mont|crêt|roc|sommet)\s/i.test(name) ? "summit" : "place";
    edit((current) => ({
      ...current,
      places: current.places
        .filter((place) => place.name !== name)
        .concat({ name, kind, at: loaded.route.points[point], shown: true }),
    }));
  };

  const shown = useMemo(() => draft.places.filter((place) => place.shown), [draft.places]);
  const track = useMemo(
    () =>
      loaded &&
      buildTrack(loaded.measured, loaded.relief, {
        title: draft.title,
        relief: loaded.preview,
        stages: draft.stages,
        places: shown,
      }),
    [loaded, draft.title, draft.stages, shown],
  );

  /** Envoie la carte et le fichier. Renvoie de quoi compléter le bloc, `null` en cas d'échec. */
  const save = async (): Promise<RouteResult | null> => {
    if (!loaded || !track) return null;
    setWork("Envoi de la carte…");
    setError(null);

    try {
      // Même fichier : la carte déjà envoyée est exactement la même.
      const relief = (loaded.source && block.track?.relief) || (await uploadRelief(loaded.relief.image));
      const gpx =
        loaded.source && block.gpx ? block.gpx : await uploadGpx(writeGpx(loaded.route), loaded.name);
      return { gpx, track: { ...track, relief } };
    } catch (cause) {
      setError(errorMessage(cause));
      return null;
    } finally {
      setWork(null);
    }
  };

  /** Garde le fichier à télécharger quand la carte ne peut pas être dessinée. */
  const saveFileOnly = async (): Promise<RouteResult | null> => {
    if (!pending) return null;
    setWork("Envoi du fichier…");
    try {
      return { gpx: await uploadGpx(writeGpx(pending.route), pending.name), track: null };
    } catch (cause) {
      setError(errorMessage(cause));
      return null;
    } finally {
      setWork(null);
    }
  };

  return {
    loaded,
    track,
    title: draft.title,
    stages: draft.stages,
    places: draft.places,
    placesLeft: MAX_PLACES - shown.length,
    cursor,
    setCursor,
    point,
    near,
    canCut,
    canUndo: history.length > 0,
    changed,
    work,
    error,
    pending,
    retry: () => (pending ? open(pending.route, pending.name, pending.source) : openSaved()),
    importFiles,
    setTitle: (title: string) => edit((current) => ({ ...current, title })),
    cut,
    merge,
    undo,
    rename,
    togglePlace,
    namePoint,
    save,
    saveFileOnly,
  };
}
