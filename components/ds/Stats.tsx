import styled from "styled-components";
import { desktop, font } from "./tokens";

export type Stat = { value: string | number; label: string };

const Grid = styled.dl<{ $columns?: 2 }>`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  margin: 0;

  div {
    display: flex;
    flex-direction: column-reverse;
    justify-content: flex-end;
  }

  dt {
    margin-top: 4px;
    font-size: 16px;
    line-height: 1.3;
  }

  dd {
    margin: 0;
    font: 800 40px/1 ${font.display};
    font-variant-numeric: tabular-nums;
  }

  ${desktop} {
    grid-template-columns: ${({ $columns }) => ($columns ? "repeat(2, max-content)" : "none")};
    grid-auto-flow: ${({ $columns }) => ($columns ? "row" : "column")};
    justify-content: start;
    gap: 22px 48px;

    dd {
      font-size: 46px;
      white-space: nowrap;
    }
  }
`;

/** Deux à cinq chiffres clés, valeur au-dessus du libellé. `columns={2}` garde une grille de deux. */
export function Stats({ items, columns }: { items: Stat[]; columns?: 2 }) {
  return (
    <Grid $columns={columns}>
      {items.map(({ value, label }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </Grid>
  );
}
