import { useEffect, useSyncExternalStore } from "react";
import { errorMessage } from "./api";

type State<T> = { data: T | null; error: string | null };

/**
 * Donnée de l'API partagée entre plusieurs composants et gardée d'une page à
 * l'autre : la page suivante s'affiche tout de suite, puis se met à jour.
 */
export function sharedResource<T>(load: () => Promise<T>) {
  const empty: State<T> = { data: null, error: null };
  let state = empty;
  let pending: Promise<void> | null = null;
  let turn = 0;
  const listeners = new Set<() => void>();

  /** Relit la donnée. L'ancienne reste à l'écran, même en cas d'échec. */
  const reload = () => {
    const mine = ++turn;
    const publish = (next: State<T>) => {
      // Une réponse plus ancienne que la dernière demande est ignorée.
      if (mine === turn) {
        state = next;
        pending = null;
        listeners.forEach((listener) => listener());
      }
    };
    pending = load().then(
      (data) => publish({ data, error: null }),
      (cause) => publish({ data: state.data, error: errorMessage(cause) }),
    );
    return pending;
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  function useShared() {
    const current = useSyncExternalStore(
      subscribe,
      () => state,
      () => empty,
    );

    useEffect(() => {
      if (!pending) void reload();
    }, []);

    return { ...current, reload };
  }

  return { use: useShared, reload };
}
