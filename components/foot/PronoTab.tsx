import Link from "next/link";
import { useRouter } from "next/router";
import styled from "styled-components";
import { formatKickoff, formatScore, isUpcoming, matchTitle, sortByKickoff } from "../../lib/five";
import { signInUrl } from "../../lib/session";
import { capitalize, plural } from "../../lib/text";
import type { usePronos } from "../../lib/usePronos";
import { List, Message, Row, Small, Stack, TeamName, Text, TextLink, Title2, Title3, color } from "../ds";
import { Leaderboard } from "./Leaderboard";
import { MatchRow } from "./MatchRow";
import { ResultRow } from "./ResultRow";
import { SaveBar } from "./SaveBar";
import { TwoColumns } from "./TwoColumns";
import { playedOrCancelled, pronoUrl } from "./pronoViews";

const Waiting = styled.li`
  display: grid;
  gap: 2px;
  padding: 14px 0;
  border-bottom: 1px solid ${color.border};
`;

type Game = ReturnType<typeof usePronos>;

/** Onglet principal : donner ses pronos, tous enregistrés d'un seul geste. */
export function PronoTab({ game }: { game: Game }) {
  const router = useRouter();
  const { data, me, busy, notice, mine, lineOf, step, saveAll, remove, forget } = game;

  if (!data) {
    return null;
  }

  const lines = sortByKickoff(data.matches.filter((match) => match.open)).map(lineOf);
  const waiting = sortByKickoff(data.matches.filter((match) => isUpcoming(match) && !match.open));
  const results = playedOrCancelled(data.matches);
  const ready = lines.filter((line) => line.dirty);

  // Les brouillons sont gardés : ils sont là au retour de la connexion.
  const save = async () => {
    if (!me || !(await saveAll(ready))) {
      await router.push(signInUrl("/prono"));
    }
  };

  return (
    <TwoColumns
      aside={
        data.leaderboard.length > 0 && (
          <>
            <Title3 as='h2'>Classement</Title3>
            <Leaderboard players={data.leaderboard.slice(0, 5)} userId={me?.userId} />
            <TextLink as={Link} href={pronoUrl("classement")}>
              Classement détaillé
            </TextLink>
          </>
        )
      }
    >
      <section>
        <Title2>
          {lines.length > 0 ? `${plural(lines.length, "match", "matchs")} à pronostiquer` : "Pas de match à pronostiquer"}
        </Title2>
        {lines.length === 0 && (
          <Text style={{ marginTop: 12 }}>Les prochaines rencontres arrivent ici dès qu’elles sont programmées.</Text>
        )}
        <List>
          {lines.map((line) => (
            <MatchRow
              key={line.match.id}
              line={line}
              busy={busy}
              onStep={(side, delta) => step(line, side, delta)}
              onRemove={() => remove(line)}
              onCancel={() => forget(line.match.id)}
            />
          ))}
        </List>
        {notice && (
          <div style={{ marginTop: 20 }}>
            <Message tone='ok'>{notice}</Message>
          </div>
        )}
        <SaveBar count={ready.length} busy={busy} connected={me !== null} onSave={save} />
      </section>

      {waiting.length > 0 && (
        <section>
          <Title3 as='h2'>En attente du résultat</Title3>
          <List>
            {waiting.map((match) => {
              const prono = mine.get(match.id);

              return (
                <Waiting key={match.id}>
                  <Small $soft>{capitalize(formatKickoff(match.kickoffAt))}</Small>
                  <TeamName>{matchTitle(match)}</TeamName>
                  {me && (
                    <Small>
                      {prono
                        ? `Ton prono : ${formatScore({ home: prono.scoreHome, away: prono.scoreAway })}`
                        : "Tu n’as pas donné de prono"}
                    </Small>
                  )}
                </Waiting>
              );
            })}
          </List>
        </section>
      )}

      {results.length > 0 && (
        <Stack $gap={2} as='section'>
          <Row $between>
            <Title2>Derniers résultats</Title2>
            <TextLink as={Link} href={pronoUrl("resultats")}>
              Tous les résultats
            </TextLink>
          </Row>
          <List>
            {results.slice(0, 3).map((match) => (
              <ResultRow key={match.id} match={match} mine={mine.get(match.id) ?? null} connected={me !== null} />
            ))}
          </List>
        </Stack>
      )}
    </TwoColumns>
  );
}
