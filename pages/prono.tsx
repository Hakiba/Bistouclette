import Link from "next/link";
import { useRouter } from "next/router";
import styled from "styled-components";
import {
  Button,
  Container,
  List,
  Message,
  PageStatus,
  Row,
  Section,
  Stack,
  Stats,
  Tabs,
  Text,
  Title1,
  VisuallyHidden,
  desktop,
} from "../components/ds";
import { Leaderboard } from "../components/foot/Leaderboard";
import { PronoTab } from "../components/foot/PronoTab";
import { ResultRow } from "../components/foot/ResultRow";
import { PRONO_VIEWS, parseView, playedOrCancelled, pronoUrl } from "../components/foot/pronoViews";
import { SiteLayout } from "../components/site/SiteLayout";
import { formatPoints } from "../lib/five";
import { signInUrl } from "../lib/session";
import { ordinal, plural } from "../lib/text";
import { usePronos } from "../lib/usePronos";

const Heading = styled.div`
  display: grid;
  gap: 24px;
  margin-bottom: 20px;

  ${desktop} {
    display: flex;
    justify-content: space-between;
    align-items: end;
  }
`;

export default function PronoPage() {
  const router = useRouter();
  const view = parseView(router.query.vue);
  const game = usePronos();
  const { data, me, error, reload, mine } = game;

  if (!data) {
    return (
      <SiteLayout current='prono' title='BistouProno'>
        <PageStatus loading='Chargement des matchs…' error={error} onRetry={reload} />
      </SiteLayout>
    );
  }

  const { rules, leaderboard } = data;
  const results = playedOrCancelled(data.matches);
  const ranked = me && me.stats.played + me.stats.pending > 0 ? me.stats : null;

  return (
    <SiteLayout
      current='prono'
      title='BistouProno'
      description='Devine le score des matchs et grimpe au classement du club Bistouclette.'
    >
      <Section $tight>
        <Container>
          <Heading>
            <Stack $gap={2}>
              <Title1>BistouProno</Title1>
              <Text>
                Score exact {formatPoints(rules.exactScore)}, bon résultat {formatPoints(rules.correctOutcome)}.
              </Text>
              {!me && (
                <Row>
                  <Button as={Link} href={signInUrl("/prono")}>
                    Se connecter
                  </Button>
                  <Button as={Link} href='/signup?next=%2Fprono' $variant='second'>
                    Créer un compte
                  </Button>
                </Row>
              )}
            </Stack>
            {ranked && (
              <Stats
                items={[
                  { value: ranked.points, label: ranked.points > 1 ? "points" : "point" },
                  { value: ordinal(ranked.rank), label: `sur ${plural(leaderboard.length, "joueur")}` },
                  { value: ranked.exact, label: ranked.exact > 1 ? "scores exacts" : "score exact" },
                  { value: `${ranked.successRate} %`, label: "de réussite" },
                ]}
              />
            )}
          </Heading>
          <Tabs
            label='BistouProno'
            current={view}
            items={PRONO_VIEWS.map(({ id, label }) => ({ id, label, href: pronoUrl(id) }))}
          />
          <div style={{ marginTop: 32 }}>
            {view === "pronos" && <PronoTab game={game} />}

            {view === "resultats" && (
              <>
                <VisuallyHidden as='h2'>Résultats</VisuallyHidden>
                {results.length === 0 && <Message>Aucun match joué pour le moment.</Message>}
                <List>
                  {results.map((match) => (
                    <ResultRow key={match.id} match={match} mine={mine.get(match.id) ?? null} connected={me !== null} />
                  ))}
                </List>
              </>
            )}

            {view === "classement" && (
              <>
                <VisuallyHidden as='h2'>Classement</VisuallyHidden>
                {leaderboard.length > 0 ? (
                  <Leaderboard detailed players={leaderboard} userId={me?.userId} />
                ) : (
                  <Message>Le classement démarre au premier prono. À toi de jouer.</Message>
                )}
              </>
            )}
          </div>
        </Container>
      </Section>
    </SiteLayout>
  );
}
