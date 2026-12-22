import Link from "next/link";
import styled from "styled-components";
import { formatLongDate, formatScore, matchTitle, type Match } from "../../lib/five";
import type { AlbumSummary } from "../../lib/gallery";
import { plural } from "../../lib/text";
import { BigScore, Button, Row, Split, Stack, Text, Title2 } from "../ds";
import { Cover } from "./MatchScene";
import { ResultTag, matchUrl } from "./GameList";

/* Le résumé complet est sur la page du match : ici, quelques lignes suffisent. */
const Extract = styled(Text)`
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
  overflow: hidden;
`;

/** Le dernier match joué, en grand. */
export function LastMatch({ match, album }: { match: Match; album: AlbumSummary | null }) {
  const photos = album?.photoCount ?? 0;

  return (
    <Split media={<div><Cover url={album?.coverUrl} seed={1} /></div>} mediaHeight='270px' minHeight={520}>
      <Stack $gap={3}>
        <Text style={{ fontWeight: 600 }}>Dernier match, {formatLongDate(match.kickoffAt)}</Text>
        {match.score && <BigScore>{formatScore(match.score)}</BigScore>}
        <Title2>{matchTitle(match)}</Title2>
        {match.summary && <Extract>{match.summary}</Extract>}
        <Row style={{ marginTop: 12 }}>
          <Button as={Link} href={matchUrl(match)}>
            {photos > 0 ? `Voir ${photos > 1 ? `les ${plural(photos, "photo")}` : "la photo"}` : "Voir le match"}
          </Button>
          <ResultTag match={match} />
        </Row>
      </Stack>
    </Split>
  );
}
