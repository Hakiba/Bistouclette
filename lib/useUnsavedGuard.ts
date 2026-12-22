import { useRouter } from "next/router";
import { useCallback, useEffect, useRef } from "react";

/**
 * Prévient avant de quitter une page modifiée. `allows` laisse passer les
 * adresses qui gardent la saisie. Renvoie `release`, à appeler juste avant de
 * changer d'adresse après un enregistrement réussi.
 */
export function useUnsavedGuard(dirty: boolean, allows?: (url: string) => boolean) {
  const { events } = useRouter();
  const current = useRef({ dirty, allows });
  const released = useRef(false);

  useEffect(() => {
    current.current = { dirty, allows };
    if (!dirty) released.current = false;
  });

  useEffect(() => {
    const guarded = () => current.current.dirty && !released.current;
    const warnUnload = (event: BeforeUnloadEvent) => {
      if (guarded()) event.preventDefault();
    };
    // Navigation interne : Next n'offre pas d'annulation, lever une erreur est l'usage.
    const warnRoute = (url: string) => {
      if (
        guarded() &&
        !current.current.allows?.(url) &&
        !window.confirm("Quitter sans enregistrer ? Les modifications seront perdues.")
      ) {
        events.emit("routeChangeError");
        throw new Error("Navigation annulée : modifications non enregistrées.");
      }
    };

    // Un laissez-passer ne vaut que pour une navigation.
    const rearm = () => {
      released.current = false;
    };

    window.addEventListener("beforeunload", warnUnload);
    events.on("routeChangeStart", warnRoute);
    events.on("routeChangeComplete", rearm);
    return () => {
      window.removeEventListener("beforeunload", warnUnload);
      events.off("routeChangeStart", warnRoute);
      events.off("routeChangeComplete", rearm);
    };
  }, [events]);

  return useCallback(() => {
    released.current = true;
  }, []);
}
