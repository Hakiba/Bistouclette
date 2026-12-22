import Link from "next/link";
import styled from "styled-components";
import { color, radius } from "./tokens";

const Bar = styled.nav`
  display: flex;
  gap: 28px;
  border-bottom: 2px solid ${color.border};
  overflow-x: auto;
  scrollbar-width: none;

  a {
    display: flex;
    flex: none;
    align-items: center;
    min-height: 50px;
    border-bottom: 4px solid transparent;
    color: ${color.inkSoft};
    font-weight: 600;
  }

  a[aria-current] {
    border-color: ${color.accent};
    color: ${color.primary};
  }

  a:focus-visible {
    outline-offset: -4px;
  }
`;

/** Découpe une page. Chaque onglet a son adresse : on peut le partager et revenir en arrière. */
export function Tabs({
  label,
  items,
  current,
}: {
  label: string;
  items: { id: string; label: string; href: string }[];
  current: string;
}) {
  return (
    <Bar aria-label={label}>
      {items.map((item) => (
        <Link key={item.id} href={item.href} shallow scroll={false} aria-current={item.id === current ? "page" : undefined}>
          {item.label}
        </Link>
      ))}
    </Bar>
  );
}

const Group = styled.div`
  display: flex;
  border: 2px solid ${color.borderStrong};
  border-radius: ${radius.sm};
  /* Au-delà de quatre choix, la rangée défile au lieu de se tasser. */
  overflow-x: auto;
  scrollbar-width: none;

  button {
    flex: 1 0 auto;
    min-height: 44px;
    padding: 0 10px;
    border: 0;
    background: ${color.surface};
    color: ${color.ink};
    font-family: inherit;
    font-size: 16px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
  }

  button + button {
    border-left: 2px solid ${color.borderStrong};
  }

  button[aria-pressed="true"] {
    background: ${color.ink};
    color: ${color.surface};
  }

  button:focus-visible {
    outline-color: ${color.accent};
    outline-offset: -5px;
  }
`;

/** Un choix parmi quelques-uns, sans changer de page. */
export function Picker<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <Group role='group' aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type='button' aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </Group>
  );
}
