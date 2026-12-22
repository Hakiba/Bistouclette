import Link from "next/link";
import styled from "styled-components";
import { CLUB } from "../../lib/club";
import { Button, Lead, Row, TeamPhoto, Title1, color, desktop, gridMargin } from "../ds";

const Frame = styled.section`
  /* Bleu du ciel de la photo, qui prolonge l'image sous le titre. */
  background: #93bae5;
  overflow: hidden;

  .copy {
    position: relative;
    z-index: 1;
    display: grid;
    gap: 16px;
    padding: 28px ${gridMargin} 0;
  }

  .photo {
    height: 132cqw;
    margin-top: -22cqw;
    overflow: hidden;
    mask-image: linear-gradient(transparent, #000 24cqw);
  }

  ${Lead} {
    font-weight: 500;
  }

  ${Button} {
    flex: 1 1 auto;
    padding-inline: 14px;
  }

  ${desktop} {
    position: relative;
    height: min(62.5cqw, 1000px);

    .copy {
      grid-template-columns: minmax(0, 1fr) minmax(0, 460px);
      gap: 48px;
      padding-top: 36px;
    }

    .photo {
      position: absolute;
      inset: 0;
      height: auto;
      margin: 0;
      mask-image: none;
    }

    ${Title1} {
      font-size: clamp(56px, 5.6cqw, 80px);
    }

    ${Lead} {
      margin-bottom: 18px;
    }

    ${Button} {
      flex: none;
      padding-inline: 22px;
    }
  }
`;

const HeroPhoto = styled(TeamPhoto)`
  transform-origin: 51% 100%;
  transform: scale(1.12);

  ${desktop} {
    object-position: 50% 0;
    transform: none;
  }
`;

const Title = styled(Title1)`
  color: ${color.ink};
`;

/** Ouverture de l'accueil : le club en photo, et les deux gestes attendus. */
export function Hero() {
  return (
    <Frame>
      <div className='copy'>
        <Title>Le club de tous les bistoucleur·euses.</Title>
        <div>
          <Lead>
            Du vélo sous toutes ses formes, une équipe de foot à 7 mixte, et l’envie de monter des projets ensemble.
          </Lead>
          <Row style={{ marginTop: 18 }}>
            <Button as='a' href={CLUB.membershipUrl} target='_blank' rel='noopener noreferrer'>
              Adhérer pour 10 €
            </Button>
            <Button as={Link} href='/velo?edition=2023' $variant='light'>
              Voir l’escapade 2023
            </Button>
          </Row>
        </div>
      </div>
      <div className='photo'>
        <HeroPhoto $focus='50% 100%' loading='eager' fetchPriority='high' sizes='(min-width: 761px) 100vw, 150vw' />
      </div>
    </Frame>
  );
}
