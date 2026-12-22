import Link from "next/link";
import { useEffect, useState } from "react";
import styled from "styled-components";
import AdminShell from "../../components/admin/AdminShell";
import { Badge, Button, ButtonRow, Panel, Section, Spinner, fluidColumns, theme } from "../../components/ui";
import { ApiError, errorMessage } from "../../lib/api";
import { AdminOverview, adminApi, formatKickoff, needsResult, sortByKickoff } from "../../lib/five";
import { EditionSummary, veloApi } from "../../lib/velo";

const Grid = styled.div`
  display: grid;
  ${fluidColumns("320px")};
  gap: 20px;
`;

const Card = styled(Panel)`
  display: flex;
  flex-direction: column;
  gap: 16px;

  h2 {
    margin: 0;
    font-size: 1.4rem;
  }

  ul {
    display: grid;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
    color: ${theme.inkSoft};
  }

  strong {
    color: ${theme.ink};
  }

  /* Les boutons s'alignent en bas des deux cartes, quel que soit le contenu. */
  > :last-child {
    margin-top: auto;
  }
`;

export default function AdminHomePage() {
  const [prono, setProno] = useState<AdminOverview | null>(null);
  const [editions, setEditions] = useState<EditionSummary[] | null>(null);
  const [errors, setErrors] = useState<{ prono?: string; velo?: string }>({});
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    // Chaque carte charge à part : une panne d'un côté n'empêche pas l'autre.
    const report = (key: "prono" | "velo") => (error: unknown) => {
      if (error instanceof ApiError && (error.isAuthError || error.isForbidden)) {
        setDenied(true);
      }
      setErrors((current) => ({ ...current, [key]: errorMessage(error) }));
    };

    adminApi.overview().then(setProno).catch(report("prono"));
    veloApi
      .list()
      .then((result) => setEditions(result.editions))
      .catch(report("velo"));
  }, []);

  const pending = prono?.matches.filter((match) => needsResult(match)).length ?? 0;
  const next = sortByKickoff(prono?.matches.filter((match) => match.open) ?? [])[0];
  const live = editions?.find((edition) => edition.status === "published");
  const drafts = editions?.filter((edition) => edition.status === "draft") ?? [];

  return (
    <AdminShell
      section='/admin'
      title='Administration'
      description='Choisis ce que tu veux gérer.'
      denied={denied}
    >
      <Section>
        <Grid>
          <Card>
            <h2>BistouProno</h2>
            {errors.prono ? (
              <p role='alert'>{errors.prono}</p>
            ) : !prono ? (
              <Spinner role='status' aria-label='Chargement' />
            ) : (
              <ul>
                <li>
                  {pending > 0 ? (
                    <Badge $tone='warning'>
                      {pending} résultat{pending > 1 ? "s" : ""} à saisir
                    </Badge>
                  ) : (
                    <Badge $tone='success'>Résultats à jour</Badge>
                  )}
                </li>
                <li>
                  {next ? (
                    <>
                      Prochain match : <strong>{next.home} — {next.away}</strong>, {formatKickoff(next.kickoffAt)}
                    </>
                  ) : (
                    "Aucun match à venir."
                  )}
                </li>
              </ul>
            )}
            <ButtonRow>
              <Button as={Link} href='/admin/prono'>
                Gérer les matchs
              </Button>
              <Button as={Link} href='/prono' $variant='secondary'>
                Voir la page
              </Button>
            </ButtonRow>
          </Card>

          <Card>
            <h2>Page vélo</h2>
            {errors.velo ? (
              <p role='alert'>{errors.velo}</p>
            ) : !editions ? (
              <Spinner role='status' aria-label='Chargement' />
            ) : (
              <ul>
                <li>
                  {live ? <Badge $tone='success'>En ligne</Badge> : <Badge $tone='warning'>Rien en ligne</Badge>}
                </li>
                <li>
                  {live ? (
                    <>
                      Édition affichée : <strong>{live.title}</strong>
                    </>
                  ) : (
                    "Publie une édition pour remplir la page."
                  )}
                </li>
                {drafts.length > 0 && (
                  <li>
                    {drafts.length} brouillon{drafts.length > 1 ? "s" : ""} en cours
                  </li>
                )}
              </ul>
            )}
            <ButtonRow>
              <Button as={Link} href='/admin/velo'>
                Gérer les éditions
              </Button>
              <Button as={Link} href='/velo' $variant='secondary'>
                Voir la page
              </Button>
            </ButtonRow>
          </Card>
        </Grid>
      </Section>
    </AdminShell>
  );
}
