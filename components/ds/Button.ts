import styled, { css } from "styled-components";
import { color, radius } from "./tokens";

type Variant = "primary" | "second" | "light" | "ink" | "danger";

const colors = (background: string, border: string, text: string, hover: string, hoverText = text) => css`
  background: ${background};
  border-color: ${border};
  color: ${text};

  &:hover:not(:disabled) {
    background: ${hover};
    border-color: ${hover};
    color: ${hoverText};
  }
`;

const variants: Record<Variant, ReturnType<typeof css>> = {
  primary: colors(color.primary, color.primary, color.surface, color.primaryDeep),
  second: colors("transparent", color.primary, color.primary, color.primary, color.surface),
  /** Sur fond coloré. */
  light: colors(color.surface, color.surface, color.primary, color.skySoft),
  /** Sur le rose. */
  ink: colors(color.ink, color.ink, color.surface, color.primaryDeep),
  danger: colors("transparent", color.danger, color.danger, color.danger, color.surface),
};

/** Une action. Un seul bouton plein par bloc ; le libellé dit ce qui va se passer. */
export const Button = styled.button<{ $variant?: Variant; $block?: boolean }>`
  display: ${({ $block }) => ($block ? "flex" : "inline-flex")};
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: ${({ $block }) => ($block ? "100%" : "auto")};
  max-width: 100%;
  min-height: 48px;
  padding: 6px 22px;
  border: 2px solid;
  border-radius: ${radius.sm};
  font-family: inherit;
  font-size: 17px;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  ${({ $variant = "primary" }) => variants[$variant]};

  &:disabled {
    background: ${color.border};
    border-color: ${color.border};
    color: ${color.inkSoft};
    cursor: not-allowed;
  }
`;

/** Action secondaire ou lien vers une page, dans le fil du texte. */
export const TextLink = styled.a`
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: ${color.primary};
  font: inherit;
  font-weight: 600;
  text-align: left;
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

/** Bouton réduit à un signe ; `aria-label` obligatoire. */
export const IconButton = styled.button`
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: ${radius.sm};
  background: none;
  color: ${color.ink};
  font-family: inherit;
  font-size: 22px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: ${color.skySoft};
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
`;
