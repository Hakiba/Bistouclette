import Link from "next/link";
import styled from "styled-components";
import { countdownLabel, formatLongKickoff, matchTitle, type Match } from "../../lib/five";
import { Button, Container, Lead, Row, Tag, Title2, color, desktop, wide } from "../ds";
import { MysteryShirts } from "../foot/MysteryShirts";

const Frame = styled.section`
  --focus: ${color.highlight};
  /* Hauteur de la pente ; la section remonte d'autant sur la photo. */
  --slope: 9cqw;
  position: relative;
  z-index: 1;
  margin-top: calc(-1 * var(--slope));
  padding-top: var(--slope);
  background: ${color.primary};
  color: ${color.surface};
  clip-path: polygon(0 var(--slope), 100% 0, 100% 100%, 0 100%);

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    background: ${color.accent};
    clip-path: polygon(0 var(--slope), 100% 0, 100% 20px, 0 calc(var(--slope) + 20px));
  }

  ${Container} {
    position: relative;
    display: grid;
    gap: 20px 64px;
    padding-block: 32px 40px;
  }

  ${Button} {
    flex: 1 1 100%;
  }

  ${wide} {
    && {
      --slope: 100px;
    }
  }

  ${desktop} {
    --slope: 7cqw;

    ${Container} {
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      padding-block: 28px 52px;
    }

    ${Title2} {
      font-size: clamp(48px, 5.4cqw, 72px);
    }

    ${Button} {
      flex: none;
    }
  }
`;

/** Bandeau en pente sous la photo : le prochain match, ou l'invitation à jouer s'il n'y en a pas. */
export function NextMatch({ match }: { match: Match | null }) {
  return (
    <Frame>
      <Container>
        <MysteryShirts size={150} desktopSize={190} />
        <div>
          {match ? (
            <>
              <Lead>Prochain match, {formatLongKickoff(match.kickoffAt)}</Lead>
              <Title2 style={{ marginTop: 8 }}>{matchTitle(match)}</Title2>
            </>
          ) : (
            <>
              <Lead>Le jeu de pronos du club</Lead>
              <Title2 style={{ marginTop: 8 }}>Qui va gagner ?</Title2>
            </>
          )}
          <Row style={{ marginTop: 24 }}>
            <Button as={Link} href='/prono' $variant='light'>
              {match ? "Donner mon prono" : "Jouer à BistouProno"}
            </Button>
            {match && <Tag $tone='urgent'>{countdownLabel(match.kickoffAt)}</Tag>}
          </Row>
        </div>
      </Container>
    </Frame>
  );
}
