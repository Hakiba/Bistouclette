# Bistouclette

Site du club Bistouclette : présentation, section vélo et **Five** — le jeu de
pronostics sur les matchs du club.

## Architecture

Une seule application Node sert tout :

```
pages/            front Next.js exporté en statique (output: "export") -> out/
backend/          API + serveur HTTP Fastify (MySQL / MariaDB)
  src/domain/     règles métier et modèles purs
  src/application/
                  cas d'usage et ports (interfaces)
  src/drivers/    adaptateurs MySQL et accès aux données du Five
  src/infra/      Fastify, authentification et composition des dépendances
  src/utils/      utilitaires partagés
  tests/          tests regroupés par responsabilité
lib/              client HTTP et types partagés du front
components/ds/    design system du site public : couleurs, textes, boutons, maillots…
components/site/  en-tête, barre du bas, pied de page et mise en page des pages
components/       sections par page (home, velo, foot, gallery) et administration
                  (admin/)
```

Le front est **entièrement statique** : il n'y a plus de routes API Next. Toutes
les données passent par `/api/*`, servi par Fastify, qui sert aussi les pages
exportées.

## Le site public

| Page | Rôle |
| --- | --- |
| `/` | accueil : prochain match, escapade 2023, équipe, adhésion |
| `/velo` | édition vélo publiée, carte du parcours et étapes |
| `/foot` | équipe, prochain match, matchs joués et albums |
| `/foot/match?id=…` | un match : score, résumé, photos et pronostics une fois joué |
| `/foot/album?id=…` | un album photo |
| `/prono` | BistouProno, avec `?vue=resultats` et `?vue=classement` |
| `/five` | ancienne adresse, redirige vers `/prono` |

Les pages assemblent des composants, elles ne portent pas de style :

- Couleurs, tailles et espacements viennent de `components/ds/tokens.ts`. Un
  nouvel élément commun s'ajoute dans `components/ds/`, pas dans une page.
- Le style est écrit pour le téléphone, puis élargi avec `desktop` (à partir de
  761 px de large). Ce qui se touche fait au moins 44 px de haut.
- `wide` ajoute le grand écran (à partir de 1500 px) : un cadre plus large y est aussi
  plus haut, pour ne pas rogner les photos.
- Une page qui lit son adresse passe par `lib/useQuery.ts` : le HTML exporté
  ne connaît pas les paramètres.
- Le nom du club, le lien HelloAsso et l'adresse de contact sont dans
  `lib/club.ts`. Tant que `contactEmail` est vide, les liens pour écrire au club
  ne s'affichent pas.

L'administration utilise les mêmes composants, dans son propre cadre
(`components/admin/AdminLayout.tsx`).

## Développement

```bash
npm install
cp backend/.env.example backend/.env   # renseigner MYSQL_*
npm run dev:backend                    # API Fastify sur http://localhost:3333
NEXT_PUBLIC_API_URL=http://localhost:3333/api npm run dev
```

Le front de développement appelle l'API sur le port 3333. L'origine
`http://localhost:3000` est autorisée par la configuration CORS du backend.
Pour la récupération de mot de passe, renseigner également `APP_URL` (adresse du
site), les paramètres `SMTP_*` et `MAIL_FROM` dans `backend/.env`. En production,
`APP_URL` doit utiliser HTTPS.

```bash
npm run check             # typage, lint et tous les tests
npm run test:backend      # tests unitaires et fonctionnels du backend
npm run build             # export statique + build backend + synchronisation
```

Les sorties de build et les fichiers d'environnement sont volontairement exclus de Git.
La convention d'architecture détaillée et la boucle TDD sont documentées dans
[`backend/ARCHITECTURE.md`](./backend/ARCHITECTURE.md).

## Contribuer

Les contributions sont les bienvenues. Personne ne pousse directement sur
`main` : tout passe par une pull request.

1. **Forke** le dépôt (ou crée une branche si tu as les droits d'écriture),
   puis crée une branche depuis `main`, par exemple `feat/classement-par-mois`.
2. **Développe** en suivant la section [Développement](#développement), et
   ajoute ou mets à jour les tests qui couvrent ton changement.
3. **Vérifie en local** avant de pousser :

   ```bash
   npm run check
   ```

4. **Ouvre une pull request** vers `main`. Décris le changement et son
   intention.
5. **Attends la CI.** Le job `check` (typage, lint, tests, build) doit être
   vert. Si le premier workflow d'un nouveau contributeur reste en attente,
   un mainteneur doit l'approuver : c'est normal.
6. **Relecture.** Une approbation d'un mainteneur est nécessaire. Corrige les
   remarques en poussant de nouveaux commits sur la même branche.
7. **Merge.** Le mainteneur fusionne en *squash* : la PR devient un seul commit
   sur `main`, sans commit de merge.

### Titre de la PR

Le titre de la PR devient le message du commit sur `main` et alimente le
`CHANGELOG.md` et les numéros de version. Il doit suivre
[Conventional Commits](https://www.conventionalcommits.org/fr/) :

| Préfixe | Usage | Effet sur la version |
| --- | --- | --- |
| `feat:` | nouvelle fonctionnalité | mineure |
| `fix:` | correction de bug | correctif |
| `feat!:` ou `fix!:` | changement incompatible | majeure |
| `docs:`, `chore:`, `ci:`, `test:`, `refactor:` | le reste | correctif |

Exemple : `fix: corriger le calcul des points sur un match nul`.

### Ce qu'il ne faut jamais committer

Aucun secret : mots de passe, jetons, clés SSH, fichiers `.env`. Le fichier
`backend/.env` est ignoré par Git ; ne le force pas. Si tu as un doute sur un
secret déjà poussé, signale-le à un mainteneur plutôt que de le supprimer
dans un nouveau commit.

### Mises à jour de dépendances

Dependabot ouvre chaque semaine des PR de mises à jour. Les mises à jour
mineures et correctifs sont fusionnées automatiquement quand la CI est verte ;
les mises à jour majeures sont relues à la main.

### Releases et déploiement

Rien n'est déployé à chaque merge. À chaque push sur `main`,
[release-please](https://github.com/googleapis/release-please) tient à jour
une PR « release » qui incrémente la version et met à jour `CHANGELOG.md`.
**Seule la fusion de cette PR par un mainteneur** crée le tag `vX.Y.Z`, la
release GitHub et lance le déploiement. Les contributeurs n'ont rien à faire
pour cela.

## Le Five en deux minutes

C'est un **jeu de pronostics**, pas un jeu d'argent : aucune mise, aucun
capital, personne ne peut être éliminé.

- Chaque joueur annonce le **score exact** de chaque rencontre avant le coup
  d'envoi. Tout le monde peut pronostiquer tous les matchs ouverts.
- Barème : **3 points** pour le score exact, **1 point** pour le bon résultat
  (vainqueur ou match nul) avec un score différent, **0** sinon. On ne perd
  jamais de points.
- Un pronostic par joueur et par match, modifiable ou retirable tant que le
  coup d'envoi n'est pas passé.
- Quand le staff saisit le résultat, les points sont attribués. Corriger un
  score recalcule simplement les points : l'opération est rejouable.
- Le classement trie sur les points, puis sur le nombre de scores exacts. Les
  statistiques par joueur : pronostics joués, scores exacts, bons résultats,
  taux de réussite et moyenne de points.

Le barème vit dans
[`backend/src/domain/pronostics/pronostic-rules.ts`](./backend/src/domain/pronostics/pronostic-rules.ts)
et est couvert par les tests unitaires. Le cas d'usage d'enregistrement passe
par un port de persistance, ce qui permet de le tester sans serveur ni base de données.

## L'administration

| Page | Rôle |
| --- | --- |
| `/admin` | résultats à saisir, brouillons à publier et raccourcis |
| `/admin/matchs` | matchs, scores, résumés, photos de match et pronostics |
| `/admin/joueurs` | comptes et statistiques |
| `/admin/velo` | éditions de la page vélo et parcours GPX |
| `/admin/photos` | albums photo |

- Une page s'exporte avec `adminPage(...)`, qui réserve l'accès, et se compose dans
  `AdminLayout`. Une nouvelle section s'ajoute à la liste `NAV` de ce fichier.
- Sur téléphone, le menu est en bas et les boutons d'enregistrement restent sous
  le pouce ; sur ordinateur ils passent à gauche et en haut.
- Les données communes aux pages (`lib/admin.ts`) sont gardées d'une page à l'autre
  et relues à chaque arrivée.
- `useUnsavedGuard` prévient avant de quitter une saisie non enregistrée.

## Les éditions vélo

La page `/velo` affiche l'édition publiée la plus récente ; les autres restent
accessibles avec `/velo?edition=2023`. Les admins les gèrent dans
`/admin/velo`, sans build ni déploiement.

- Une édition a une année (unique), un titre, un statut (brouillon ou publiée) et
  une liste ordonnée de blocs prédéfinis. Enregistrer une édition publiée la
  met en ligne immédiatement.
- L'édition 2023 est la page d'origine du site. Son contenu reste dans le code
  (`backend/src/domain/velo/edition-2023.ts`) : le lien « Rétablir l'édition
  2023 d'origine » la remet en ligne même si elle a été modifiée ou supprimée.
- Le format des blocs est validé dans
  [`backend/src/domain/velo/edition.ts`](./backend/src/domain/velo/edition.ts).
  Pour ajouter un type de bloc, compléter aussi `lib/velo.ts`,
  `components/velo/EditionView.tsx`, puis `BlockFields.tsx` et `BlockIcon.tsx`
  dans `components/admin/velo/`.
- Les photos sont réduites à 1920 px et converties en JPEG dans le navigateur.
  Photos et GPX sont stockés dans `backend/uploads/` (ou `UPLOAD_DIR`), que le
  déploiement ne touche pas. **Ce dossier n'est pas dans Git : il doit être
  sauvegardé avec la base.** Un fichier retiré est supprimé à l'enregistrement si
  aucune autre édition ne l'utilise ; un fichier envoyé sans enregistrer reste
  sur le disque.

### La carte du parcours

Un admin importe un ou plusieurs fichiers GPX depuis le bloc « Parcours ». Tout
est calculé dans son navigateur, sans compte ni clé :

- `lib/gpx.ts` lit le fichier et met plusieurs GPX bout à bout ;
- `lib/relief.ts` dessine le relief à partir des
  [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), des altitudes
  publiques. Elles servent aussi au profil quand le GPX n'a pas d'altitude ;
- `lib/tracks/build.ts` découpe les étapes, place les noms et prépare les profils.

Le parcours obtenu est enregistré avec son bloc, et son fond de carte avec les
photos : la page publique n'appelle aucun service de cartes. Le parcours 2023
est livré avec le site (`lib/tracks/` et `public/tracks/`) ; il est remplacé dès
qu'un admin enregistre le sien. L'accueil montre toujours celui de 2023.

## Les albums photo du foot

La page `/foot` affiche des albums que tout le monde peut consulter. Un admin les
gère dans `/admin/photos`. Les photos d'un match s'ajoutent depuis sa fiche, dans
`/admin/matchs` : elles s'affichent sur la page du match. Les fichiers sont dans le même dossier que
ceux des éditions vélo (`backend/uploads/`), et sont supprimés avec leur photo ou
leur album.

## API

| Méthode | Route | Accès | Rôle |
| --- | --- | --- | --- |
| `POST` | `/api/create_user` | public | crée un compte joueur (`username`, `firstName`, `lastName`, `email`, `password`) et renvoie le compte avec un jeton |
| `POST` | `/api/login` | public | authentifie avec `email` et `password`, puis renvoie le compte et un jeton |
| `POST` | `/api/password/forgot` | public | demande un lien de réinitialisation avec `{ email }` |
| `POST` | `/api/password/reset` | public | définit un nouveau mot de passe avec `{ token, password }` |
| `POST` | `/api/logout` | joueur | révoque le jeton de la session |
| `GET` | `/api/five` | public (jeton optionnel) | matchs, classement, et contexte du joueur s'il est connecté |
| `GET` | `/api/five/leaderboard` | public | classement seul |
| `GET` | `/api/five/matches/:id` | public (jeton optionnel) | un match ; les pronostics des autres n'apparaissent qu'une fois le match terminé |
| `GET` | `/api/five/me` | joueur | pronostics et statistiques |
| `POST` | `/api/five/pronostics` | joueur | enregistre ou remplace un pronostic `{ matchId, scoreHome, scoreAway }` |
| `DELETE` | `/api/five/pronostics/:id` | joueur | retire un pronostic (match encore ouvert) |
| `GET` | `/api/velo` | public | dernière édition vélo publiée, ou celle de `?edition=2023` |
| `GET` | `/api/velo/media/:name` | public | photo ou fichier GPX d'une édition |
| `GET` | `/api/gallery/:section` | public | albums de la section (`five`) |
| `GET` | `/api/gallery/albums/:id` | public | un album et ses photos |
| `GET` | `/api/gallery/files/:name` | public | fichier d'une photo |
| `GET` | `/api/admin/overview` | admin | matchs, pronostics, classement et compteurs |
| `GET` `POST` | `/api/admin/matches` | admin | liste / crée un match |
| `PUT` `DELETE` | `/api/admin/matches/:id` | admin | met à jour / supprime |
| `POST` | `/api/admin/matches/:id/settle` | admin | saisit le score et attribue les points |
| `POST` | `/api/admin/matches/:id/cancel` | admin | annule le match (aucun point) |
| `POST` | `/api/admin/matches/:id/reopen` | admin | efface le résultat et rouvre les pronostics |
| `GET` | `/api/admin/pronostics` | admin | pronostics, filtrables par match |
| `GET` | `/api/admin/players` | admin | comptes et statistiques |
| `GET` `POST` | `/api/admin/velo/editions` | admin | liste / crée une édition |
| `GET` `PUT` `DELETE` | `/api/admin/velo/editions/:id` | admin | lit / met à jour / supprime |
| `POST` | `/api/admin/velo/restore-2023` | admin | rétablit et publie l'édition 2023 d'origine |
| `POST` | `/api/admin/gallery/albums` | admin | crée un album `{ section, title }` |
| `PUT` `DELETE` | `/api/admin/gallery/albums/:id` | admin | renomme ou change la couverture / supprime |
| `POST` | `/api/admin/gallery/albums/:id/photos` | admin | ajoute une photo (10 Mo maximum) |
| `DELETE` | `/api/admin/gallery/photos/:id` | admin | supprime une photo |
| `POST` | `/api/admin/velo/media` | admin | envoie une photo JPEG ou un GPX (10 Mo maximum) |

L'authentification utilise un jeton opaque transmis dans l'en-tête
`Authorization: Bearer votre-jeton`. Le jeton est renvoyé par
`POST /api/create_user` ou `POST /api/login` ; `POST /api/logout` le révoque.
Le rôle vient de la colonne `users.role` : une inscription crée toujours un
compte joueur, la promotion se fait en base.

Les erreurs `/api/*` ont toujours la même forme :

```json
{ "message": "Les pronostics sont fermés sur ce match : le coup d’envoi est passé.", "code": "MATCH_CLOSED" }
```

## Schéma

Les tables du Five et des éditions vélo sont créées et mises à niveau automatiquement
(`backend/src/drivers/five/five-schema.ts`, `backend/src/drivers/velo/edition-repository.ts`), car le serveur de production ne peut pas
lancer les migrations.

| Table | Contenu |
| --- | --- |
| `five_matches` | rencontres : `kickoff_at`, équipes, lieu, score, statut et résumé |
| `five_pronostics` | un pronostic par `(user_id, match_id)` : score annoncé et points obtenus (`NULL` tant que le match n'est pas réglé) |
| `velo_editions` | éditions vélo : année, titre, statut et blocs en JSON |
| `gallery_albums` | albums photo : section, titre, couverture choisie et match éventuel (`match_id`) |
| `gallery_photos` | photos d'un album : fichier et auteur de l'envoi |
| `password_reset_tokens` | jetons de réinitialisation hachés, à usage unique et valables une heure |

## Déploiement

Le front et le backend sont construits **en CI** (`npm run build`), puis
`backend/build/` est envoyé sur le serveur. Rien n'est compilé sur place.

**Pourquoi le build ne peut pas se faire sur le serveur :**

- Le Node.js Selector de CloudLinux impose que `node_modules` soit un symlink
  vers le virtualenv. Il refuse toute commande `npm` tant que la racine
  contient un vrai dossier de ce nom.
- `backend/node_modules` ne contient que les dépendances de production : les
  outils de build (`typescript`, `tsc-alias`) n'y sont pas, donc
  `npm --prefix backend run build` est impossible.
- Passenger lance `backend/build/server.js`, qui est du JavaScript compilé et
  non du TypeScript. Sans `backend/build`, l'application ne démarre pas.
