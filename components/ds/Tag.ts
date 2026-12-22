import styled from "styled-components";
import { color, radius } from "./tokens";

type TagTone = "info" | "urgent" | "ok" | "off" | "draft";

const tones: Record<TagTone, { background: string; text: string }> = {
  info: { background: color.skySoft, text: color.primary },
  /** Clôture proche et score exact, rien d'autre. */
  urgent: { background: color.highlight, text: color.ink },
  ok: { background: color.successSoft, text: color.success },
  draft: { background: color.warningSoft, text: color.warning },
  off: { background: color.surfaceSoft, text: color.inkSoft },
};

/** Qualifie un match ou un résultat en quelques mots. */
export const Tag = styled.span<{ $tone?: TagTone }>`
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 2px 9px;
  border-radius: ${radius.sm};
  background: ${({ $tone = "info" }) => tones[$tone].background};
  color: ${({ $tone = "info" }) => tones[$tone].text};
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
`;

export type { TagTone };
