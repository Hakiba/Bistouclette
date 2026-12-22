import Head from "next/head";
import type { ReactNode } from "react";
import styled from "styled-components";
import { pageTitle } from "../../lib/club";
import { GlobalStyle, PageContainer, color } from "../ds";
import { Dock } from "./Dock";
import { Footer } from "./Footer";
import { Header } from "./Header";
import type { NavKey } from "./navigation";

const Shell = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;

  > main {
    flex: 1 0 auto;
    width: 100%;
  }
`;

interface SiteLayoutProps {
  /** Rubrique active ; aucune pour les pages de connexion. */
  current?: NavKey;
  title?: string;
  description?: string;
  children: ReactNode;
}

/** Cadre de toutes les pages publiques : en-tête, contenu, pied de page et barre du bas. */
export function SiteLayout({ current, title, description, children }: SiteLayoutProps) {
  return (
    <>
      <Head>
        <title key='title'>{pageTitle(title)}</title>
        {description && <meta key='description' name='description' content={description} />}
        <meta key='theme-color' name='theme-color' content={color.surface} />
      </Head>
      <GlobalStyle />
      <Shell>
        <Header current={current ?? null} />
        <PageContainer as='main'>{children}</PageContainer>
        <Footer />
        <Dock current={current ?? null} />
      </Shell>
    </>
  );
}
