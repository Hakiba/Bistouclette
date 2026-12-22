import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { IconButton, theme } from "../ui";

const MENU_WIDTH = 230;

const List = styled.div`
  position: absolute;
  z-index: 40;
  display: grid;
  width: ${MENU_WIDTH}px;
  padding: 6px;
  border: 1px solid ${theme.border};
  border-radius: ${theme.radiusSmall};
  background: #fff;
  box-shadow: ${theme.shadow};
`;

const Item = styled.button<{ $danger?: boolean }>`
  padding: 10px 12px;
  border: none;
  border-radius: 10px;
  background: none;
  color: ${({ $danger }) => ($danger ? theme.danger : theme.ink)};
  font-weight: 600;
  text-align: left;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    background: ${({ $danger }) => ($danger ? theme.dangerSoft : theme.info)};
    outline: none;
  }
`;

export type MenuAction = { label: string; danger?: boolean; onSelect: () => void };

/** Actions secondaires regroupées derrière un bouton « … ». */
export default function ActionMenu({ label, actions }: { label: string; actions: MenuAction[] }) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const open = position !== null;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const toggle = () => {
    const box = buttonRef.current?.getBoundingClientRect();
    setPosition(
      open || !box
        ? null
        : { top: box.bottom + window.scrollY + 6, left: Math.max(8, box.right + window.scrollX - MENU_WIDTH) },
    );
  };

  useEffect(() => {
    if (!open) {
      return;
    }

    listRef.current?.querySelector("button")?.focus();

    const closeOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!buttonRef.current?.contains(target) && !listRef.current?.contains(target)) {
        setPosition(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPosition(null);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <>
      <IconButton
        ref={buttonRef}
        type='button'
        $variant='secondary'
        aria-label={label}
        aria-expanded={open}
        onClick={toggle}
      >
        ⋯
      </IconButton>
      {/* Portail : l'effet verre des panneaux ferait passer le menu sous le panneau suivant. */}
      {position &&
        createPortal(
          <List ref={listRef} style={position}>
            {actions.map((action) => (
              <Item
                key={action.label}
                type='button'
                $danger={action.danger}
                onClick={() => {
                  setPosition(null);
                  action.onSelect();
                }}
              >
                {action.label}
              </Item>
            ))}
          </List>,
          document.body,
        )}
    </>
  );
}
