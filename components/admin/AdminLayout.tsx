import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import styled from "styled-components";
import { useTodo } from "../../lib/admin";
import { pageTitle } from "../../lib/club";
import { signInUrl, useSession } from "../../lib/session";
import {
  Button,
  Container,
  GlobalStyle,
  Loader,
  Message,
  PageContainer,
  Row,
  Section,
  Stack,
  Text,
  Title1,
  color,
  desktop,
  desktopScreen,
  font,
  layout,
  radius,
} from "../ds";
import { SiteLayout } from "../site/SiteLayout";

/*
|--------------------------------------------------------------------------
| Cadre de l'administration
|--------------------------------------------------------------------------
|
| Une page par sujet. Le menu est en bas de l'écran sur téléphone, à gauche
| sur ordinateur. Les droits réels sont vérifiés par le serveur à chaque appel.
|
*/

const NAV = [
  { key: "todo", label: "À faire", short: "À faire", href: "/admin" },
  { key: "matches", label: "Matchs", short: "Matchs", href: "/admin/matchs" },
  { key: "players", label: "Joueurs", short: "Joueurs", href: "/admin/joueurs" },
  { key: "velo", label: "Page vélo", short: "Vélo", href: "/admin/velo" },
  { key: "photos", label: "Albums photo", short: "Photos", href: "/admin/photos" },
] as const;

export type AdminSection = (typeof NAV)[number]["key"];

const Shell = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;

  > main {
    display: flex;
    flex: 1 0 auto;
    flex-direction: column;
    width: 100%;
    background: ${color.surfaceSoft};
  }

  ${desktopScreen} {
    flex-direction: row;

    > main {
      flex: 1 1 0;
    }
  }
`;

const Menu = styled.nav`
  --focus: ${color.highlight};
  position: sticky;
  bottom: 0;
  z-index: 4;
  order: 1;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  padding-bottom: env(safe-area-inset-bottom);
  background: ${color.ink};
  color: ${color.surface};

  .brand,
  .long {
    display: none;
  }

  a {
    position: relative;
    display: grid;
    place-items: center;
    min-height: ${layout.dock};
    border-top: 4px solid transparent;
    font-size: 15px;
    font-weight: 600;
  }

  a[aria-current] {
    border-color: ${color.highlight};
    color: ${color.highlight};
  }

  a:focus-visible {
    outline-offset: -4px;
  }

  .count {
    position: absolute;
    top: 0;
    right: 2px;
  }

  ${desktopScreen} {
    top: 0;
    bottom: auto;
    order: 0;
    display: flex;
    flex: 0 0 ${layout.sidebar};
    flex-direction: column;
    gap: 4px;
    height: 100vh;
    padding: 20px 12px;
    overflow-y: auto;

    .short {
      display: none;
    }

    .long {
      display: inline;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0 0 16px;
      padding: 0 8px;
      font: 800 26px/1 ${font.display};
    }

    .brand img {
      width: 40px;
      height: 44px;
      padding: 3px;
      border-radius: ${radius.sm};
      background: ${color.surface};
    }

    a {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 46px;
      padding: 0 12px;
      border: 0;
      border-radius: ${radius.sm};
      font-size: 16px;
    }

    a:hover {
      background: ${color.primaryDeep};
    }

    a[aria-current] {
      background: ${color.surface};
      color: ${color.ink};
    }

    a:last-child {
      margin-top: auto;
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    .count {
      position: static;
    }
  }

  /* Le site est à un geste de la page « À faire » : la barre du bas garde cinq liens. */
  @media (max-width: 760px) {
    a:last-child {
      display: none;
    }
  }
`;

const Count = styled.b`
  display: grid;
  place-items: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: ${radius.sm};
  background: ${color.highlight};
  color: ${color.ink};
  font-size: 14px;
  line-height: 1;
`;

function AdminMenu({ current }: { current: AdminSection }) {
  const { count } = useTodo();

  return (
    <Menu aria-label='Administration'>
      <p className='brand'>
        <Image src='/logo.svg' alt='' width={40} height={44} />
        Admin
      </p>
      {NAV.map(({ key, label, short, href }) => (
        <Link key={key} href={href} aria-current={key === current ? "page" : undefined}>
          <span className='long'>{label}</span>
          <span className='short'>{short}</span>
          {key === "todo" && count > 0 && (
            <Count className='count' aria-label={`${count} à traiter`}>
              {count}
            </Count>
          )}
        </Link>
      ))}
      <Link href='/'>Voir le site</Link>
    </Menu>
  );
}

const TopBar = styled.div`
  position: sticky;
  top: 0;
  z-index: 3;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  min-height: 60px;
  padding: 6px 14px;
  border-bottom: 1px solid ${color.border};
  background: ${color.surface};

  h1 {
    flex: 1 1 0;
    min-width: min(100%, 9ch);
    font-size: 28px;
    line-height: 1.05;
  }

  .back {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-left: -8px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
    border-radius: ${radius.sm};
    font-size: 24px;
    line-height: 1;
  }

  .back:hover {
    background: ${color.skySoft};
  }

  .save {
    display: none;
  }

  ${desktop} {
    min-height: 68px;
    padding-inline: 24px;

    h1 {
      font-size: 32px;
    }

    .back.phone {
      display: none;
    }

    .save {
      display: flex;
      gap: 12px;
    }
  }
`;

const Content = styled.div`
  display: grid;
  flex: 1 0 auto;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 12px;
  padding: 12px 12px 28px;

  ${desktop} {
    gap: 20px;
    padding: 20px 24px 40px;
  }
`;

const SaveBar = styled.div`
  position: sticky;
  /* Juste au-dessus du menu du bas. */
  bottom: calc(${layout.dock} + env(safe-area-inset-bottom));
  z-index: 3;
  display: flex;
  gap: 10px;
  padding: 10px 12px;
  border-top: 1px solid ${color.borderStrong};
  background: ${color.surface};

  > * {
    flex: 1 1 auto;
    padding-inline: 12px;
  }

  ${desktopScreen} {
    bottom: 0;
  }

  ${desktop} {
    display: none;
  }
`;

interface AdminLayoutProps {
  section: AdminSection;
  title: string;
  /** Adresse de la page précédente, ou action qui y ramène. */
  back?: string | (() => void);
  /** Flèche de retour sur téléphone seulement : sur ordinateur la liste reste à l'écran. */
  backOnPhone?: boolean;
  /** État court, à droite du titre. */
  status?: ReactNode;
  /** Bouton ou lien toujours visible en haut. */
  action?: ReactNode;
  /** Boutons d'enregistrement : en haut sur ordinateur, sous le pouce sur téléphone. */
  save?: ReactNode;
  /** Bouton ajouté devant `save` sur téléphone, où les colonnes ne tiennent pas côte à côte. */
  phoneSave?: ReactNode;
  children: ReactNode;
}

export function AdminLayout({ section, title, back, backOnPhone, status, action, save, phoneSave, children }: AdminLayoutProps) {
  return (
    <>
      <Head>
        <title key='title'>{pageTitle(`${title}, administration`)}</title>
        <meta key='theme-color' name='theme-color' content={color.surface} />
        <meta name='robots' content='noindex' />
      </Head>
      <GlobalStyle />
      <Shell>
        <AdminMenu current={section} />
        <PageContainer as='main'>
          <TopBar>
            {typeof back === "function" && (
              <button type='button' className='back' aria-label='Retour' onClick={back}>
                <span aria-hidden='true'>←</span>
              </button>
            )}
            {typeof back === "string" && (
              <Link href={back} className={`back ${backOnPhone ? "phone" : ""}`} aria-label='Retour'>
                <span aria-hidden='true'>←</span>
              </Link>
            )}
            <Title1>{title}</Title1>
            {status}
            {action}
            {save && <div className='save'>{save}</div>}
          </TopBar>
          <Content>{children}</Content>
          {save && (
            <SaveBar>
              {phoneSave}
              {save}
            </SaveBar>
          )}
        </PageContainer>
      </Shell>
    </>
  );
}

/** Réserve une page aux administrateurs. La page ne charge rien tant que ce n'est pas vérifié. */
export function adminPage(Page: ComponentType) {
  return function AdminPage() {
    const { ready, user, isAdmin } = useSession();

    if (ready && isAdmin) {
      return <Page />;
    }

    return (
      <SiteLayout title='Administration'>
        <Head>
          <meta name='robots' content='noindex' />
        </Head>
        <Section>
          <Container>
            {!ready ? (
              <Loader>Ouverture de l’administration…</Loader>
            ) : (
              <Stack>
                <Title1>Réservé à l’équipe</Title1>
                <Text>
                  {user
                    ? "Ton compte ne gère pas le site. Demande l’accès à un administrateur du club."
                    : "Connecte-toi avec un compte administrateur pour gérer le site."}
                </Text>
                <Row>
                  {!user && (
                    <Button as={Link} href={signInUrl("/admin")}>
                      Se connecter
                    </Button>
                  )}
                  <Button as={Link} href='/' $variant='second'>
                    Retour au site
                  </Button>
                </Row>
              </Stack>
            )}
          </Container>
        </Section>
      </SiteLayout>
    );
  };
}

/** Donnée en cours de chargement, ou qui n'est pas arrivée. */
export function AdminStatus({ loading, error, onRetry }: { loading: string; error: string | null; onRetry: () => void }) {
  return error ? (
    <Stack>
      <Message tone='error'>{error}</Message>
      <Row>
        <Button type='button' onClick={onRetry}>
          Réessayer
        </Button>
        <Button as={Link} href={signInUrl("/admin")} $variant='second'>
          Se reconnecter
        </Button>
      </Row>
    </Stack>
  ) : (
    <Loader>{loading}</Loader>
  );
}
