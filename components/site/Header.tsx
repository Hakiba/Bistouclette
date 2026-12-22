import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { fiveApi } from "../../lib/five";
import { signOut, useSession } from "../../lib/session";
import { Button, Jersey, VisuallyHidden, color, desktopScreen, font, layout, radius, shadow } from "../ds";
import { NAV_ITEMS, type NavKey } from "./navigation";

const Bar = styled.header`
  position: relative;
  z-index: 4;
  border-bottom: 1px solid ${color.border};
  background: ${color.surface};
`;

const Inner = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 62px;
  padding-inline: max(${layout.gutter}, calc((100% - ${layout.max}) / 2));

  ${desktopScreen} {
    gap: 36px;
    min-height: 76px;
  }
`;

const Brand = styled(Link)`
  display: flex;
  align-items: center;
  gap: 12px;
  font: 800 26px/1 ${font.display};

  img {
    width: auto;
    height: 44px;
  }

  span {
    display: none;
  }

  ${desktopScreen} {
    img {
      height: 54px;
    }

    span {
      display: inline;
    }
  }
`;

const Nav = styled.nav`
  display: none;

  ${desktopScreen} {
    display: flex;
    align-self: stretch;
    gap: 28px;
    margin-right: auto;
  }

  a {
    display: flex;
    align-items: center;
    border-block: 4px solid transparent;
    font-weight: 600;
  }

  a:hover,
  a[aria-current] {
    color: ${color.primary};
  }

  a[aria-current] {
    border-bottom-color: ${color.accent};
  }
`;

const Account = styled.div`
  position: relative;
  min-height: 48px;
`;

const AccountButton = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  max-width: 220px;
  padding: 0 4px;
  border: 0;
  background: none;
  color: ${color.ink};
  font-family: inherit;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;

  > span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const Menu = styled.div`
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  display: grid;
  min-width: 230px;
  padding: 8px;
  border-radius: ${radius.md};
  background: ${color.surface};
  box-shadow: ${shadow};

  a,
  button {
    display: flex;
    align-items: center;
    min-height: 48px;
    padding: 0 14px;
    border: 0;
    border-radius: ${radius.sm};
    background: none;
    color: ${color.ink};
    font-family: inherit;
    font-size: 17px;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
  }

  a:hover,
  button:hover {
    background: ${color.skySoft};
  }
`;

/** Rang déjà connu : évite de le redemander, et de le voir clignoter, à chaque page. */
let knownRank: number | null = null;

/** Rang du joueur connecté, qui sert de numéro à son maillot. */
function useRank(connected: boolean) {
  const [rank, setRank] = useState(knownRank);

  useEffect(() => {
    if (!connected || knownRank !== null) {
      return;
    }

    let current = true;
    fiveApi
      .me()
      .then(({ stats }) => {
        knownRank = stats.rank;
        if (current) setRank(knownRank);
      })
      // Sans rang, le maillot porte l'initiale : la navigation ne doit pas en dépendre.
      .catch(() => {});

    return () => {
      current = false;
    };
  }, [connected]);

  return rank;
}

function AccountMenu({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const rank = useRank(true);

  useEffect(() => {
    if (!open) {
      return;
    }

    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <Account ref={root}>
      <AccountButton ref={button} type='button' aria-expanded={open} aria-controls='account-menu' onClick={() => setOpen(!open)}>
        <Jersey size={44} color={rank === 1 ? "highlight" : "primary"}>
          <span aria-hidden='true'>{rank ?? name.charAt(0).toUpperCase()}</span>
        </Jersey>
        <VisuallyHidden>Mon compte : </VisuallyHidden>
        <span>{name}</span>
      </AccountButton>
      {open && (
        <Menu id='account-menu'>
          <Link href='/prono?vue=classement' onClick={() => setOpen(false)}>
            Mon classement
          </Link>
          {isAdmin && <Link href='/admin'>Administration</Link>}
          <button type='button' onClick={signOut}>
            Se déconnecter
          </button>
        </Menu>
      )}
    </Account>
  );
}

export function Header({ current }: { current: NavKey | null }) {
  const { ready, user, isAdmin } = useSession();

  return (
    <Bar>
      <Inner>
        <Brand href='/' aria-label='Bistouclette, accueil'>
          <Image src='/logo.svg' alt='' width={54} height={54} priority />
          <span>Bistouclette</span>
        </Brand>
        <Nav aria-label='Navigation principale'>
          {NAV_ITEMS.map(({ key, label, href }) => (
            <Link key={key} href={href} aria-current={key === current ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </Nav>
        {!ready && <Account />}
        {ready && user && <AccountMenu name={user.firstName || user.username || user.email} isAdmin={isAdmin} />}
        {ready && !user && (
          <Button as={Link} href='/signin' $variant='second'>
            Se connecter
          </Button>
        )}
      </Inner>
    </Bar>
  );
}
