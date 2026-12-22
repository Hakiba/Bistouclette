import Link from "next/link";
import styled from "styled-components";
import { formatScore, type MatchPage } from "../../lib/five";
import { plural } from "../../lib/text";
import { Figure, List, Text, TextLink, Title3, color } from "../ds";
import { VerdictTag } from "./ResultRow";
import { pronoUrl } from "./pronoViews";

const Item = styled.li`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid ${color.border};

  > span:first-child {
    display: grid;
    gap: 4px;
    min-width: 0;
    overflow-wrap: anywhere;
  }
`;

/** Ce que chacun avait annoncé. Le serveur ne le dévoile qu'une fois le match terminé. */
export function MatchPronos({ pronostics, userId }: { pronostics: MatchPage["pronostics"]; userId?: number }) {
  const exact = pronostics.filter((item) => item.grade === "exact").length;

  return (
    <>
      <Title3 as='h2'>Côté pronos</Title3>
      <Text style={{ margin: "6px 0 10px" }}>
        {pronostics.length === 0
          ? "Personne n’avait donné de prono sur ce match."
          : `${plural(pronostics.length, "prono")}, ${exact === 0 ? "aucun score exact" : plural(exact, "score exact", "scores exacts")}.`}
      </Text>
      <List>
        {pronostics.map((item) => (
          <Item key={item.userId}>
            <span>
              {item.player}
              {item.userId === userId && " (toi)"}
              <Figure $size={22}>{formatScore({ home: item.scoreHome, away: item.scoreAway })}</Figure>
            </span>
            {item.grade && <VerdictTag grade={item.grade} points={item.points} />}
          </Item>
        ))}
      </List>
      <TextLink as={Link} href={pronoUrl("classement")}>
        Voir le classement
      </TextLink>
    </>
  );
}
