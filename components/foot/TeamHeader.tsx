import Link from "next/link";
import styled from "styled-components";
import { CLUB } from "../../lib/club";
import type { clubRecord } from "../../lib/clubMatches";
import { formatLongKickoff, matchTitle, type Match } from "../../lib/five";
import {
  Button,
  Columns,
  Container,
  Lead,
  Section,
  Stack,
  Stats,
  Title1,
  Title2,
  color,
  radius,
} from "../ds";
import { MysteryShirts } from "./MysteryShirts";

const NextBox = styled.div`
  --focus: ${color.primary};
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 24px;
  border-radius: ${radius.md};
  background: ${color.surface};
  color: ${color.ink};
  text-align: center;

  p {
    margin: 0;
    font-weight: 600;
  }

  ${Title2} {
    font-size: 36px;
  }
`;

/** Haut de la page Foot, sur la pelouse : bilan de l'équipe et prochain match. */
export function TeamHeader({ record, next }: { record: ReturnType<typeof clubRecord>; next: Match | null }) {
  const played = record.win + record.draw + record.loss;

  return (
    <Section $tone='pitch' $tight>
      <Container>
        <Columns $template={next ? "minmax(0, 1.25fr) minmax(0, 1fr)" : "minmax(0, 1fr)"}>
          <Stack>
            <Title1>{CLUB.team}</Title1>
            <Lead>Notre équipe de foot à 7 mixte, en championnat, avec un match chaque semaine.</Lead>
            {played > 0 && (
              <div style={{ marginTop: 12 }}>
                <Stats
                  items={[
                    { value: record.win, label: record.win > 1 ? "victoires" : "victoire" },
                    { value: record.draw, label: record.draw > 1 ? "matchs nuls" : "match nul" },
                    { value: record.loss, label: record.loss > 1 ? "défaites" : "défaite" },
                    { value: record.goals, label: record.goals > 1 ? "buts marqués" : "but marqué" },
                  ]}
                />
              </div>
            )}
          </Stack>
          {next && (
            <NextBox>
              <p>Prochain match, {formatLongKickoff(next.kickoffAt)}</p>
              <MysteryShirts size={110} />
              <Title2>{matchTitle(next)}</Title2>
              <Button as={Link} href='/prono'>
                Donner mon prono
              </Button>
            </NextBox>
          )}
        </Columns>
      </Container>
    </Section>
  );
}
