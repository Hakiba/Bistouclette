import type { ReactNode } from "react";
import styled, { keyframes } from "styled-components";
import { Button } from "./Button";
import { Container, Section, Stack } from "./Layout";
import { color, radius } from "./tokens";

type MessageTone = "info" | "ok" | "error";

const tones: Record<MessageTone, { background: string; text: string }> = {
  info: { background: color.skySoft, text: color.ink },
  ok: { background: color.successSoft, text: color.success },
  error: { background: color.dangerSoft, text: color.danger },
};

const Box = styled.p<{ $tone: MessageTone }>`
  margin: 0;
  padding: 14px 16px;
  border-radius: ${radius.sm};
  background: ${({ $tone }) => tones[$tone].background};
  color: ${({ $tone }) => tones[$tone].text};
  font-size: 16px;
  font-weight: 500;
  line-height: 1.4;
  overflow-wrap: anywhere;
`;

/** Ce qui s'est passé, affiché près de l'endroit où l'action a eu lieu. */
export function Message({ tone = "info", children }: { tone?: MessageTone; children: ReactNode }) {
  return (
    <Box $tone={tone} role={tone === "error" ? "alert" : "status"}>
      {children}
    </Box>
  );
}

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const Loading = styled.p`
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  margin: 0;

  &::before {
    content: "";
    width: 22px;
    height: 22px;
    border: 3px solid ${color.border};
    border-top-color: ${color.primary};
    border-radius: 50%;
    animation: ${spin} 0.8s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    &::before {
      animation-duration: 4s;
    }
  }
`;

export function Loader({ children }: { children: ReactNode }) {
  return <Loading role='status'>{children}</Loading>;
}

/** Page dont le contenu arrive, ou n'est pas arrivé. */
export function PageStatus({
  loading,
  error,
  onRetry,
}: {
  loading: string;
  error?: string | null;
  onRetry?: () => void;
}) {
  return (
    <Section>
      <Container>
        {error ? (
          <Stack>
            <Message tone='error'>{error}</Message>
            {onRetry && (
              <div>
                <Button type='button' onClick={onRetry}>
                  Réessayer
                </Button>
              </div>
            )}
          </Stack>
        ) : (
          <Loader>{loading}</Loader>
        )}
      </Container>
    </Section>
  );
}
