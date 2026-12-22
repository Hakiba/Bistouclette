import Link from "next/link";
import styled from "styled-components";
import { color, desktopScreen, layout } from "../ds";
import { NAV_ITEMS, type NavKey } from "./navigation";

const Bar = styled.nav`
  position: sticky;
  bottom: 0;
  z-index: 3;
  display: grid;
  /* « BistouProno » est plus long que les autres : les colonnes suivent les mots. */
  grid-template-columns: repeat(4, auto);
  padding-bottom: env(safe-area-inset-bottom);
  border-top: 1px solid ${color.borderStrong};
  background: ${color.surface};

  a {
    display: grid;
    place-items: center;
    min-height: ${layout.dock};
    padding: 0 6px;
    border-top: 4px solid transparent;
    color: ${color.inkSoft};
    font-size: 15px;
    font-weight: 600;
  }

  a[aria-current] {
    border-color: ${color.accent};
    color: ${color.primary};
  }

  a:focus-visible {
    outline-offset: -4px;
  }

  ${desktopScreen} {
    display: none;
  }
`;

/** Navigation du téléphone, en bas de l'écran, à portée de pouce. */
export function Dock({ current }: { current: NavKey | null }) {
  return (
    <Bar aria-label='Navigation principale'>
      {NAV_ITEMS.map(({ key, label, href }) => (
        <Link key={key} href={href} aria-current={key === current ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </Bar>
  );
}
