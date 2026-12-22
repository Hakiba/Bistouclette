import { useState, type FormEvent, type ReactNode } from "react";
import styled from "styled-components";
import { errorMessage } from "../../lib/api";
import { Button, Message, Row, TeamPhoto, Title1, desktop, layout, wide } from "../ds";
import { SiteLayout } from "./SiteLayout";

const Frame = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);

  .photo {
    height: 210px;
    overflow: hidden;
    clip-path: polygon(0 0, 100% 0, 100% 78%, 0 100%);
  }

  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    gap: 20px;
    width: 100%;
    max-width: calc(420px + 2 * ${layout.gutter});
    margin: 0 auto;
    padding: 28px ${layout.gutter} 56px;
  }

  ${desktop} {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    min-height: 720px;

    .photo {
      height: auto;
      clip-path: polygon(0 0, 100% 0, 86% 100%, 0 100%);
    }

    form {
      padding-block: 40px 56px;
    }
  }

  ${wide} {
    .photo {
      height: min(45cqw, 860px);
    }
  }
`;

interface AuthLayoutProps {
  title: string;
  submitLabel: string;
  busyLabel: string;
  /** Ce qui s'affiche sous le titre : contexte ou consigne. */
  intro?: ReactNode;
  /** Remplace le formulaire une fois l'action terminée. */
  done?: ReactNode;
  disabled?: boolean;
  /** Une erreur levée ici s'affiche au-dessus du bouton. */
  onSubmit: () => Promise<void>;
  /** Liens sous le bouton. */
  links?: ReactNode;
  children: ReactNode;
}

/** Cadre commun aux pages de compte : photo du club et formulaire. */
export function AuthLayout({
  title,
  submitLabel,
  busyLabel,
  intro,
  done,
  disabled = false,
  onSubmit,
  links,
  children,
}: AuthLayoutProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      await onSubmit();
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
      return;
    }

    setBusy(false);
  };

  return (
    <SiteLayout title={title}>
      <Frame>
        <div className='photo'>
          <TeamPhoto $focus='46% 52%' loading='eager' sizes='(min-width: 761px) 50vw, 100vw' />
        </div>
        <form onSubmit={submit}>
          <Title1>{title}</Title1>
          {done ?? (
            <>
              {intro}
              {children}
              {error && <Message tone='error'>{error}</Message>}
              <Button type='submit' $block disabled={busy || disabled}>
                {busy ? busyLabel : submitLabel}
              </Button>
            </>
          )}
          {links && <Row $between>{links}</Row>}
        </form>
      </Frame>
    </SiteLayout>
  );
}
