import { useEffect, useState } from "react";
import AuthCookie from "../utils/AuthCookie";
import UserCookie from "../utils/UserCookie";
import { api } from "./api";

/*
|--------------------------------------------------------------------------
| Session du visiteur
|--------------------------------------------------------------------------
|
| Le cookie n'est lisible que dans le navigateur : `ready` reste faux pendant
| le rendu statique. Les droits réels sont vérifiés par le serveur.
|
*/

type SessionUser = NonNullable<ReturnType<typeof UserCookie.get>>;

export function useSession() {
  const [session, setSession] = useState<{ ready: boolean; user: SessionUser | null }>({ ready: false, user: null });

  useEffect(() => {
    const sync = () => setSession({ ready: true, user: AuthCookie.getToken() ? UserCookie.get() : null });
    sync();
    // Une page remise à l'écran par « Précédent » peut dater d'avant la connexion.
    window.addEventListener("pageshow", sync);
    return () => window.removeEventListener("pageshow", sync);
  }, []);

  return { ...session, isAdmin: session.user?.role === "admin" };
}

export function signOut() {
  AuthCookie.clearToken();
  UserCookie.clear();
  window.location.assign("/");
}

type AuthResponse = {
  token?: Parameters<typeof AuthCookie.setToken>[0];
  user?: Omit<SessionUser, "role"> & { role?: string };
};

function openSession({ token, user }: AuthResponse) {
  if (!token || !user) {
    throw new Error("La réponse de connexion est incomplète. Réessaie dans un instant.");
  }

  AuthCookie.setToken(token);
  UserCookie.set({ ...user, role: user.role?.toLowerCase() === "admin" ? "admin" : "user" });
}

export async function signIn(input: { email: string; password: string }) {
  openSession(await api.post<AuthResponse>("/login", input, "none"));
}

export async function signUp(input: {
  email: string;
  password: string;
  username: string;
  firstName: string;
  lastName: string;
}) {
  openSession(await api.post<AuthResponse>("/create_user", input, "none"));
}

/** Page où revenir après la connexion : une adresse du site uniquement, jamais un lien externe. */
export function safeNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) {
    return "/";
  }

  try {
    const base = "https://site.invalid";
    const url = new URL(value, base);
    return url.origin === base ? `${url.pathname}${url.search}` : "/";
  } catch {
    return "/";
  }
}

export const signInUrl = (next: string) => `/signin?next=${encodeURIComponent(next)}`;
