import styled from "styled-components";
import { CLUB } from "../../lib/club";
import { color, layout } from "../ds";

const Bar = styled.footer`
  --focus: ${color.highlight};
  background: ${color.primaryDeep};
  color: ${color.surface};
`;

const Inner = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 32px;
  padding-block: 32px;
  padding-inline: max(${layout.gutter}, calc((100% - ${layout.max}) / 2));

  p {
    display: flex;
    flex-wrap: wrap;
    gap: 0 24px;
    margin: 0;
  }

  a {
    padding: 10px 0;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
`;

export function Footer() {
  return (
    <Bar>
      <Inner>
        <p>Bistouclette, club de vélo et de foot</p>
        <p>
          <a href={CLUB.membershipUrl} target='_blank' rel='noopener noreferrer'>
            Adhérer sur HelloAsso
          </a>
          {CLUB.contactEmail && <a href={`mailto:${CLUB.contactEmail}`}>Nous écrire</a>}
        </p>
      </Inner>
    </Bar>
  );
}
