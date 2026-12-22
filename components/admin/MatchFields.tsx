import styled from "styled-components";
import type { MatchStatus } from "../../lib/five";
import { Field, Select } from "../ds";
import type { MatchFormState } from "./useMatchForm";

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: end;
  gap: 16px 12px;

  > .wide {
    grid-column: 1 / -1;
  }
`;

/** Équipes, date, lieu et barème. */
export function MatchFields({ form: { values, set }, isNew }: { form: MatchFormState; isNew: boolean }) {
  return (
    <Grid>
      <Field label='À domicile' required value={values.home} onChange={(event) => set("home", event.target.value)} />
      <Field label='À l’extérieur' required value={values.away} onChange={(event) => set("away", event.target.value)} />
      <div className='wide'>
        <Field
          label='Coup d’envoi'
          type='datetime-local'
          required
          value={values.kickoffAt}
          onChange={(event) => set("kickoffAt", event.target.value)}
        />
      </div>
      <Field label='Lieu (facultatif)' value={values.venue} onChange={(event) => set("venue", event.target.value)} />
      <Field
        label='Points multipliés par'
        inputMode='decimal'
        pattern='[0-9]+(?:[,.][0-9]{1,2})?'
        title='Un nombre, par exemple 1 ou 1,5'
        required
        value={values.coefficient}
        onChange={(event) => set("coefficient", event.target.value)}
      />
      {/* Un nouveau match est toujours « à venir » : le statut ne sert qu'à corriger. */}
      {!isNew && (
        <div className='wide'>
          <Select
            label='Statut'
            value={values.status}
            onChange={(event) => set("status", event.target.value as MatchStatus)}
          >
            <option value='scheduled'>À venir : pronos ouverts</option>
            <option value='live'>En cours : pronos fermés</option>
            <option value='finished'>Terminé</option>
            <option value='cancelled'>Annulé : aucun point</option>
          </Select>
        </div>
      )}
    </Grid>
  );
}
