import Link from "next/link";
import type { ReactNode } from "react";
import styled from "styled-components";
import { adminUrl } from "../../../lib/admin";
import { mediaUrl, type EditionSummary } from "../../../lib/velo";
import { Photo, Row, Tag, TeamName, color, desktop, radius } from "../../ds";

const Item = styled.li`
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  align-items: center;
  gap: 12px 16px;
  padding: 16px;

  &:not(:first-child) {
    border-top: 1px solid ${color.border};
  }

  .cover {
    width: 76px;
    height: 58px;
    overflow: hidden;
    border-radius: ${radius.sm};
    background: ${color.skySoft};
  }

  .actions {
    grid-column: 1 / -1;
  }

  /* Trois boutons tiennent sur une ligne de téléphone. */
  .actions > * {
    padding-inline: 16px;
  }

  h2 a:hover {
    color: ${color.primary};
  }

  ${desktop} {
    grid-template-columns: 112px minmax(0, 1fr) auto;

    .cover {
      width: 112px;
      height: 74px;
    }

    .actions {
      grid-column: auto;
    }
  }
`;

/** Une édition vélo : photo, nom, état et actions. */
export function EditionRow({
  edition,
  live,
  children,
}: {
  edition: EditionSummary;
  /** Celle que montre la page vélo. */
  live?: boolean;
  children: ReactNode;
}) {
  return (
    <Item>
      <div className='cover'>{edition.cover && <Photo src={mediaUrl(edition.cover)} alt='' loading='lazy' />}</div>
      <div>
        <TeamName as='h2'>
          <Link href={adminUrl.edition(edition.id)}>{edition.title}</Link>
        </TeamName>
        <Row>
          {edition.year}
          {edition.status === "draft" ? (
            <Tag $tone='draft'>Brouillon</Tag>
          ) : live ? (
            <Tag $tone='ok'>Affichée sur la page</Tag>
          ) : (
            <Tag $tone='off'>Édition passée</Tag>
          )}
        </Row>
      </div>
      <Row className='actions'>{children}</Row>
    </Item>
  );
}
