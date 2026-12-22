import { useRouter } from "next/router";
import { useEffect, useState } from "react";

/**
 * Paramètres de l'adresse, `null` au premier rendu.
 *
 * Le site est exporté en HTML statique, sans paramètres : attendre un rendu
 * garde la page identique à ce HTML, sinon React la redessine entièrement.
 */
export function useQuery(): Record<string, string | undefined> | null {
  const { isReady, query } = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted || !isReady) {
    return null;
  }

  return Object.fromEntries(Object.entries(query).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]));
}
