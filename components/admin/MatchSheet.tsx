import Link from "next/link";
import { useCallback, type ReactNode } from "react";
import { footAlbums } from "../../lib/admin";
import { MATCH_STATUS_LABEL, fiveApi, matchTitle, needsResult, type Match } from "../../lib/five";
import { galleryApi } from "../../lib/gallery";
import { plural } from "../../lib/text";
import { useResource } from "../../lib/useResource";
import { Button, Columns, Message, Panel, PanelBody, Small, Stack, Tag, TextArea, TextLink } from "../ds";
import { AdminLayout } from "./AdminLayout";
import { AlbumPhotos } from "./AlbumPhotos";
import { MatchActions } from "./MatchActions";
import { useMatchSave } from "./MatchEditor";
import { MatchFields } from "./MatchFields";
import { ScoreForm } from "./MatchList";
import { PronoTable } from "./PronoTable";

function MatchAlbum({ match }: { match: Match }) {
  const { data: albums, error, reload } = footAlbums.use();
  const album = albums?.find((item) => item.matchId === match.id);

  if (!albums) {
    return error ? <Message tone='error'>{error}</Message> : null;
  }

  return (
    <AlbumPhotos
      id={album?.id ?? null}
      create={async () =>
        (await galleryApi.createAlbum({ section: "five", title: matchTitle(match), matchId: match.id })).album.id
      }
      onChange={reload}
    />
  );
}

interface MatchSheetProps {
  match: Match;
  notice: ReactNode;
  back: string;
  onSaved: (message: string, match: Match) => Promise<void>;
  onAction: (message: string, kind: "delete" | "cancel" | "reopen") => Promise<void>;
}

/** Match joué : ce que montre sa page, son résultat et les pronos. */
export function MatchSheet({ match, notice, back, onSaved, onAction }: MatchSheetProps) {
  const { form, busy, error, save, release } = useMatchSave(match, onSaved);
  const waiting = needsResult(match);
  // La liste générale s'arrête aux derniers pronos ; la page du match les a tous.
  const load = useCallback(() => fiveApi.match(match.id).then((page) => page.pronostics), [match.id]);
  const pronostics = useResource(match.status === "finished" ? load : null).data;

  return (
    <AdminLayout
      section='matches'
      title={matchTitle(match)}
      back={back}
      status={<Tag $tone={waiting ? "urgent" : "off"}>{waiting ? "Résultat à saisir" : MATCH_STATUS_LABEL[match.status]}</Tag>}
      save={
        <Button type='button' disabled={busy || !form.dirty} onClick={save}>
          {busy ? "Un instant…" : "Enregistrer"}
        </Button>
      }
    >
      {notice}
      {error && <Message tone='error'>{error}</Message>}
      <Columns $template='minmax(0, 3fr) minmax(0, 2fr)' $align='start' style={{ gap: 20 }}>
        <Stack>
          {match.status !== "cancelled" && (
            <Panel title='Résultat'>
              <ScoreForm
                match={match}
                submitLabel={match.score ? "Corriger" : "Valider"}
                onSettled={async (message) => {
                  await onSaved(message, match);
                }}
              />
              <Small $soft>
                {match.score ? "Corriger le score recalcule les points de chacun." : "Valider le score distribue les points."}
              </Small>
            </Panel>
          )}
          <Panel
            title='Page du match'
            aside={
              <TextLink as={Link} href={`/foot/match?id=${encodeURIComponent(match.id)}`}>
                Voir sur le site
              </TextLink>
            }
          >
            <TextArea
              label='Résumé (facultatif)'
              maxLength={5000}
              value={form.values.summary}
              onChange={(event) => form.set("summary", event.target.value)}
            />
            <MatchAlbum match={match} />
          </Panel>
        </Stack>
        <Stack>
          {pronostics && (
            <Panel flush title={pronostics.length ? plural(pronostics.length, "prono") : "Aucun prono"}>
              {pronostics.length > 0 && (
                <PronoTable lines={pronostics.map((item) => ({ ...item, key: item.userId }))} />
              )}
            </Panel>
          )}
          <Panel flush title='Réglages du match'>
            <PanelBody>
              <MatchFields form={form} isNew={false} />
              <MatchActions
                match={match}
                onDone={async (message, kind) => {
                  release();
                  await onAction(message, kind);
                }}
              />
            </PanelBody>
          </Panel>
        </Stack>
      </Columns>
    </AdminLayout>
  );
}
