import Link from "next/link";
import styled from "styled-components";
import { CLUB } from "../../lib/club";
import type { PlayerStats } from "../../lib/five";
import { TRACK_2023 } from "../../lib/tracks";
import {
  Button,
  Columns,
  Container,
  Figure,
  Lead,
  Row,
  Section,
  Split,
  Stack,
  Stats,
  TeamPhoto,
  Text,
  Title2,
  desktop,
} from "../ds";
import { Podium } from "../foot/Podium";
import { ReliefCredit, RouteMap } from "../velo/RouteMap";

/** L'escapade 2023, sur le relief. */
export function RideSection() {
  return (
    <Split
      minHeight={760}
      mediaHeight='118cqw'
      media={
        <div>
          <RouteMap track={TRACK_2023} />
          <ReliefCredit />
        </div>
      }
    >
      <Stack $gap={5}>
        <Title2>Cinq jours à vélo en Auvergne</Title2>
        <Text>
          De Clermont-Ferrand aux gorges d’Avèze, puis La Godivelle et retour par le Sancy. Le parcours 2023 est à
          télécharger pour le refaire à ton rythme.
        </Text>
        <Stats
          columns={2}
          items={[
            { value: "358 km", label: "parcourus" },
            { value: "5 804 m", label: "de dénivelé positif" },
            { value: "5 jours", label: "sur la route" },
            { value: "6 riders", label: "au départ" },
          ]}
        />
        <div>
          <Button as={Link} href='/velo?edition=2023'>
            Voir le parcours
          </Button>
        </div>
      </Stack>
    </Split>
  );
}

/** L'équipe de foot et le podium du jeu. */
export function TeamSection({ players }: { players: PlayerStats[] }) {
  const ranked = players.filter((player) => player.points > 0);

  return (
    <Section $tone='pitch'>
      <Container>
        <Columns $template={ranked.length ? "minmax(0, 5fr) minmax(0, 6fr)" : "minmax(0, 1fr)"}>
          <Stack>
            <Title2>{CLUB.team}</Title2>
            <Lead>
              Notre équipe de foot à 7 mixte joue en championnat, avec un match chaque semaine. Devine les scores et
              grimpe au classement du club : 3 points le score exact, 1 point le bon résultat.
            </Lead>
            <Row style={{ marginTop: 12 }}>
              <Button as={Link} href='/foot' $variant='light'>
                Voir l’équipe et les photos
              </Button>
              <Button as={Link} href='/prono' $variant='light'>
                Jouer à BistouProno
              </Button>
            </Row>
          </Stack>
          {ranked.length > 0 && <Podium players={ranked} />}
        </Columns>
      </Container>
    </Section>
  );
}

const Price = styled(Figure).attrs({ as: "p" })`
  margin: 0;
  font-size: 130px;
  font-variant-numeric: normal;
  line-height: 0.82;

  ${desktop} {
    font-size: clamp(150px, 17cqw, 220px);
  }
`;

/** L'adhésion à 10 €. */
export function JoinSection() {
  return (
    <Split
      tone='accent'
      side='right'
      mediaLast
      mediaHeight='260px'
      media={
        <TeamPhoto
          alt='Dos des maillots du club, avec pseudos et numéros'
          sizes='(min-width: 761px) 100vw, 220vw'
          $focus='70% 56%'
          $zoom={1.7}
        />
      }
    >
      <Stack>
        <Price>10 €</Price>
        <Title2>Rejoins l’asso</Title2>
        <Lead style={{ fontWeight: 500 }}>
          L’adhésion soutient nos projets et donne accès à quelques surprises.
          {CLUB.contactEmail && " Pour jouer avec les Ball Lovers, écris-nous un petit message."}
        </Lead>
        <Row style={{ marginTop: 12 }}>
          <Button as='a' $variant='ink' href={CLUB.membershipUrl} target='_blank' rel='noopener noreferrer'>
            Adhérer sur HelloAsso
          </Button>
          {CLUB.contactEmail && (
            <Button as='a' $variant='light' href={`mailto:${CLUB.contactEmail}`}>
              Écrire à l’équipe
            </Button>
          )}
        </Row>
      </Stack>
    </Split>
  );
}
