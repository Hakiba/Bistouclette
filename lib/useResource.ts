import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "./api";

type Resource<T> = {
  data: T | null;
  error: string | null;
  reload: () => Promise<void>;
};

/**
 * Charge une donnée de l'API et suit son état.
 *
 * `load` doit être stable (`useCallback`) : la donnée est rechargée quand il
 * change. `null` met le chargement en attente, par exemple tant que l'adresse
 * de la page n'est pas connue. Une réponse arrivée trop tard est ignorée.
 */
export function useResource<T>(load: (() => Promise<T>) | null): Resource<T> {
  const [state, setState] = useState<{ data: T | null; error: string | null }>({ data: null, error: null });

  useEffect(() => {
    if (!load) {
      return;
    }

    let current = true;
    setState({ data: null, error: null });
    load()
      .then((data) => current && setState({ data, error: null }))
      .catch((cause) => current && setState({ data: null, error: errorMessage(cause) }));

    return () => {
      current = false;
    };
  }, [load]);

  /** Relit la donnée en gardant l'ancienne à l'écran, même en cas d'échec. */
  const reload = useCallback(async () => {
    if (!load) {
      return;
    }

    try {
      const data = await load();
      setState({ data, error: null });
    } catch (cause) {
      setState(({ data }) => ({ data, error: errorMessage(cause) }));
    }
  }, [load]);

  return { ...state, reload };
}
