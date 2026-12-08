# Grille de vérification — Touchline Fantasy

Projet Angular autonome : compétition fantasy fictive de trois journées. L'utilisateur crée son identité, choisit son club préféré, compose un onze avec formation variable et jusqu’à quatre remplaçants, désigne un capitaine, puis découvre les résultats et le classement. Le club préféré personnalise l'identité ; il ne limite pas le recrutement.

Cette grille fournit les preuves à montrer, pas une garantie de note. Le barème communiqué totalise **40 points**. La compréhension et les réponses orales restent à démontrer par l'étudiant.

| Critère | Points | Preuves dans le projet | Démonstration |
| --- | ---: | --- | --- |
| Fonctionnalités testées | 3 | `tests/*.spec.ts`, tests de règles `.test.cjs`, `npm run check` | Créer, sauvegarder, recharger ; expliquer un test de réponse HTTP perdue et un test de score. |
| Clarté du code | 2 | `models.ts`, fonctions pures `scoring.ts`, `squad-rules.ts`, `standings.ts` ; services et composants séparés | Suivre le parcours d'une action depuis un événement jusqu'au PATCH et à la mise à jour du signal. |
| Design Tailwind, couleurs, IHM | 3 | `src/styles.css`, classes Tailwind des composants, `club-colours.ts` | Montrer le mobile, la palette du club, les états chargement/erreur et la navigation clavier. |
| Directives et pipes prédéfinis ET personnalisés | 3 | `RouterLink`, `RouterLinkActive`, directives de formulaires réactifs ; `CurrencyPipe`, `DatePipe` ; `PositionLabelPipe` et `FocusInvalidDirective` | Soumettre un formulaire vide : le focus arrive sur la première erreur. Montrer le pipe de position dans les cartes. `@if`/`@for` sont du contrôle de flux intégré, pas des directives personnalisées. |
| Minimum 4 composants Angular | 4 | `Onboarding`, `Market`, `Squad`, `Captain`, `Gameweeks`, `Dashboard`, entre autres | Présenter leurs responsabilités et leurs imports autonomes. |
| Composants imbriqués | 4 | Dashboard → SeasonSummary → LeagueTable ; Gameweeks → GameweekResults ; Onboarding → ClubPanel → ClubColours | Expliquer `input()` et `output()` de ClubPanel, puis montrer la relation parent/enfant. |
| Services partagés | 5 | `CatalogService`, `FantasyTeamService`, `SquadService`, `SeasonService`, `LeagueService` avec `providedIn: 'root'` | Ajouter un joueur dans Market puis retrouver le brouillon dans Squad ; expliquer `inject`, `signal`, `computed`. |
| Formulaires et validation | 5 | `FormGroup`, `FormControl`, `Validators.required`, `trimmedLength`, validation du club connu ; `onboarding.html` | Noms vides, limites de longueur, espaces, absence de club ; puis création valide. Montrer les messages liés par `aria-describedby`. |
| Routing | 3 | `app.routes.ts`, routes enfants, `loadComponent`, `RouterOutlet`, route `**` | Navigation directe vers une page, lien actif, URL inconnue. Expliquer le chargement différé. |
| Services HTTP | 3 | `HttpClient`, GET/POST/PATCH, JSON Server, proxy, `scripts/api.cjs` | Voir les requêtes dans Network ; recharger pour confirmer la persistance ; provoquer une panne et réessayer. |
| Questions de cours et du code | 5 | `PRESENTATION.md` | S'entraîner à expliquer sans lire, puis modifier une règle simple et prédire l'effet sur un test. |

Tous les chemins de code du tableau sont relatifs à `src/app/`, sauf ceux explicitement préfixés.

## Vérification accessibilité et limites

- Tests ciblés : ordre de focus des erreurs, skip link, focus après navigation, ouverture clavier des détails, une région principale et un titre principal, largeur mobile 320 px.
- Contraste vérifié par calcul pour le texte principal, la navigation secondaire et le bouton principal (seuil 4,5:1). Cela ne constitue pas un audit de tous les pixels des vidéos et images.
- Tests existants : navigation clavier des sélecteurs, préférence de mouvement réduit, repli d'images/vidéos, palettes nommées, sauvegardes et messages d'erreur.
- Une validation avec lecteur d'écran réel et des utilisateurs reste utile : ne pas annoncer une certification WCAG complète.

## Périmètre honnête pour la soutenance

- Données fictives et préparées : ni API sportive en direct ni simulation réelle de match.
- JSON Server local, sans authentification ni validation métier côté serveur. Les verrouillages Angular sont des règles d'interface, pas une protection contre la modification manuelle de l'API.
- Le navigateur mémorise seulement l'identifiant de l'équipe ; le serveur local conserve les données. Pas de synchronisation multi-utilisateur ou de concurrence garantie.
- Pas de transferts, remplaçants, bonus avancés ou remise à zéro de saison dans le parcours courant.
- Les clubs, images et clips sont des ressources pédagogiques réutilisées ; vérifier les droits avant une publication publique.

## Avant la démonstration

1. Lancer `npm run dev` dans `D:\touchline-fantasy` et ouvrir `http://127.0.0.1:4300/fantasy`.
2. Exécuter `npm run check` ; lire les éventuels échecs, ne pas se limiter au dernier message.
3. Utiliser un profil de navigateur distinct pour créer une équipe de présentation sans écraser l'équipe personnelle. Ne pas lancer `db:reset` sur les données à conserver.
4. Vérifier une fois les clips et le scénario complet sur la machine de présentation.
