import Link from "next/link";
import { useSession } from "../../lib/session";
import { TextLink } from "../ds";

/** Raccourci vers l'administration, visible seulement par ceux qui y ont accès. */
export function AdminLink({ href, children }: { href: string; children: string }) {
  const { isAdmin } = useSession();

  return isAdmin ? (
    <div>
      <TextLink as={Link} href={href}>
        {children}
      </TextLink>
    </div>
  ) : null;
}
