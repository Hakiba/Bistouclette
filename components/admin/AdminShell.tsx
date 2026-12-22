import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import styled from "styled-components";
import UserCookie from "../../utils/UserCookie";
import SiteShell from "../SiteShell";
import { Button, ButtonRow, Panel, PanelHeader, Section, bp, theme } from "../ui";

/*
|--------------------------------------------------------------------------
| Cadre commun de l'administration
|--------------------------------------------------------------------------
|
| Une page par sujet, une seule navigation et un seul contrôle d'accès. Les
| droits réels sont vérifiés par le serveur à chaque appel.
|
*/

const SECTIONS = [
  { href: "/admin", label: "Vue d’ensemble" },
  { href: "/admin/prono", label: "BistouProno" },
  { href: "/admin/velo", label: "Page vélo" },
] as const;

const Nav = styled.nav`
  display: flex;
  gap: 4px;
  margin: 14px 0 20px;
  border-bottom: 1px solid rgba(22, 33, 61, 0.16);
  overflow-x: auto;
  scrollbar-width: none;
`;

const NavLink = styled(Link)<{ $active: boolean }>`
  padding: 12px 16px;
  margin-bottom: -1px;
  border-bottom: 3px solid ${({ $active }) => ($active ? theme.primary : "transparent")};
  color: ${({ $active }) => ($active ? theme.primary : theme.inkSoft)};
  font-weight: 700;
  white-space: nowrap;

  &:hover {
    color: ${theme.primary};
  }

  @media (max-width: ${bp.sm}) {
    padding: 12px 10px;
  }
`;

const Heading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
  color: ${theme.ink};

  h1 {
    margin: 0;
    font-size: clamp(1.6rem, 4vw, 2.2rem);
    line-height: 1.15;
  }

  p {
    margin: 4px 0 0;
    color: ${theme.inkSoft};
  }
`;

interface AdminShellProps {
  section: (typeof SECTIONS)[number]["href"];
  title?: string;
  description?: string;
  /** Action principale de la page, à droite du titre. */
  action?: ReactNode;
  /** Le serveur a refusé l'accès : session expirée ou compte sans droits. */
  denied?: boolean;
  wide?: boolean;
  children: ReactNode;
}

export default function AdminShell({
  section,
  title,
  description,
  action,
  denied = false,
  wide = false,
  children,
}: AdminShellProps) {
  // Le cookie n'est lisible que dans le navigateur : `null` tant qu'on ne sait pas.
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    setIsAdmin(UserCookie.get()?.role === "admin");
  }, []);

  if (isAdmin === null) {
    return <SiteShell currentPath='/admin'>{null}</SiteShell>;
  }

  if (!isAdmin || denied) {
    return (
      <SiteShell currentPath='/admin'>
        <Section>
          <Panel>
            <PanelHeader>
              <h2>Accès réservé aux administrateurs</h2>
            </PanelHeader>
            <p style={{ marginTop: 0, color: theme.inkSoft }}>
              Connecte-toi avec un compte administrateur pour gérer le site.
            </p>
            <ButtonRow $stackOnMobile>
              <Button as={Link} href='/signin'>
                Se connecter
              </Button>
              <Button as={Link} href='/' $variant='secondary'>
                Retour au site
              </Button>
            </ButtonRow>
          </Panel>
        </Section>
      </SiteShell>
    );
  }

  return (
    <SiteShell currentPath='/admin' wide={wide}>
      <Nav aria-label='Administration'>
        {SECTIONS.map(({ href, label }) => (
          <NavLink key={href} href={href} $active={href === section} aria-current={href === section ? "page" : undefined}>
            {label}
          </NavLink>
        ))}
      </Nav>
      {title && (
        <Heading>
          <div>
            <h1>{title}</h1>
            {description && <p>{description}</p>}
          </div>
          {action}
        </Heading>
      )}
      {children}
    </SiteShell>
  );
}
