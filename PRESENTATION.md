# Soutenance — Touchline Fantasy

## Présentation en une phrase

« Touchline Fantasy est une petite application Angular de fantasy football : je compose une équipe sous contraintes, je choisis un capitaine, puis je compare mes points à trois adversaires fictifs sur trois journées. »

## Démonstration de 7 à 10 minutes

1. **Contexte (30 s)** : problème, public visé, données fictives et périmètre volontairement limité. La sélection du club définit l'identité visuelle ; l'équipe peut recruter dans tous les clubs de la compétition.
2. **Identité (1 min)** : soumettre vide pour montrer les erreurs et le focus automatique ; saisir les noms ; choisir un club et commenter ses couleurs. Sauvegarder, puis recharger.
3. **Recrutement (2 min)** : filtrer par poste/club, ajouter les joueurs, montrer le budget partagé et une limite. Passer au terrain pour montrer les mêmes sélections. Sauvegarder.
4. **Capitaine (1 min)** : parcourir les panneaux au clavier ou à la souris, choisir un capitaine et montrer sa persistance. Expliquer que son total final est doublé, même s'il est négatif.
5. **Saison (1 min)** : annoncer le verrouillage puis démarrer. Révéler la première journée ; ouvrir un détail et vérifier son calcul à la main.
6. **Classement (1 min)** : ouvrir My team. Tous les participants sont calculés jusqu'à la même journée révélée ; les résultats futurs sont exclus. Révéler la suivante et observer la mise à jour.
7. **Technique et tests (1–2 min)** : montrer les composants imbriqués, un service partagé, la directive personnalisée, une fonction pure et les tests. Conclure par les limites et les évolutions possibles.

### Onze valide pour répéter rapidement

Courtois ; Rüdiger, Trent, Koundé, Balde ; Pedri, Barella, Çalhanoğlu ; Lautaro, Salah, Gakpo. Coût du jeu : **82 M€**. Respecte 4-3-3 et quatre joueurs maximum par club. Ces noms et allocations sont ceux du jeu, pas une affirmation sur les effectifs actuels.

Avec Courtois capitaine, les données préparées donnent **46, 36 et 32 points**, soit **114 points**. Pour la première journée de Courtois : 2 d'apparition + 4 de clean sheet − 1 de carton = 5 ; capitaine ×2 = 10.

## Architecture à expliquer

`Router → page → composants enfants → services partagés → HttpClient → JSON Server`

- Les pages organisent le parcours. Les composants enfants affichent une carte, un panneau, un terrain ou un tableau.
- Les services portent l'état partagé et les échanges HTTP. `signal` représente l'état ; `computed` dérive une valeur sans maintenir un deuxième total manuel.
- Les fonctions pures calculent les contraintes, points et rangs : elles sont faciles à tester sans navigateur ni serveur.
- `localStorage` contient l'identifiant actif. Les noms, joueurs, capitaine et progression sont relus depuis l'API.

## Questions probables et éléments de réponse

| Question | Réponse à reformuler avec ses propres mots |
| --- | --- |
| Composant ou directive ? | Un composant possède un template. Une directive ajoute un comportement à un élément existant. `FocusInvalidDirective` s'applique au formulaire et déplace le focus après affichage des erreurs. |
| Pourquoi `afterNextRender` ? | Les messages et `aria-invalid` doivent être rendus avant de rechercher la première erreur. On utilise l'Injector du contexte Angular pour enregistrer le callback. |
| Pourquoi un pipe ? | Transformer une valeur pour l'affichage. `PositionLabelPipe` traduit GK/DEF/MID/FWD en libellé ; CurrencyPipe et DatePipe formatent prix et dates. |
| Communication parent/enfant ? | Les données entrent par `input()` ; les événements remontent par `output()`. ClubPanel reçoit son club et émet `choose` ; le parent met à jour le formulaire. |
| Pourquoi un service partagé ? | Éviter des copies indépendantes du même état. Market et Squad utilisent le même SquadService et affichent le même brouillon. |
| Injection de dépendances ? | Angular fournit les instances demandées avec `inject`. `providedIn: 'root'` permet de partager une instance au niveau de l'application. |
| `signal`, `computed`, `effect` ? | État modifiable, valeur dérivée, puis effet pour une synchronisation nécessaire. On évite d'utiliser un effet pour recalculer un simple total qui convient à `computed`. |
| Formulaire réactif ? | Structure et validations définies en TypeScript, associées au HTML par formGroup/formControlName. On marque les champs touchés à la soumission et on bloque l'envoi invalide. |
| Validation personnalisée ? | `trimmedLength` compte après suppression des espaces de bord ; le validateur du club vérifie que l'identifiant existe dans le catalogue. |
| `@if` et `@for` ? | Contrôle de flux intégré au template. `track player.id` permet d'identifier les éléments pendant les mises à jour. Les directives prédéfinies du projet incluent aussi RouterLinkActive et les directives de formulaires. |
| Routes enfants et lazy loading ? | Le layout contient un RouterOutlet ; les pages sont chargées avec loadComponent. La route `**` affiche une page de récupération. |
| Observable ou Promise ? | HttpClient fournit des Observables. Le catalogue regroupe les lectures avec forkJoin ; les sauvegardes utilisent firstValueFrom pour await. timeout évite un chargement indéfini. |
| POST ou PATCH ? | POST crée une équipe ; PATCH modifie seulement les champs concernés. Changer le nom ne doit pas effacer le capitaine ou la progression. |
| Pourquoi le budget est-il entier ? | On stocke des dixièmes de million : 75 = 7,5 M€. Cela évite les erreurs d'arrondi des nombres décimaux pour les contraintes. |
| Pourquoi ne pas stocker les scores cumulés ? | Ils sont dérivés des faits et de la dernière journée révélée. Recharger ou revoir une journée ne peut pas ajouter deux fois ses points. |
| Comment gérer une réponse de sauvegarde perdue ? | Relire l'état serveur et écrire une progression absolue. Réessayer la journée 1 ne devient pas automatiquement une révélation de la journée 2. |
| Comment traiter une égalité ? | Rangs de compétition : 1, 1, 3. Le nom ordonne les lignes à égalité mais ne change pas leur rang. |
| Quels tests ? | Fonctions pures pour les limites et calculs ; API isolée pour la persistance après redémarrage ; Playwright pour les parcours, erreurs, clavier et mobile. |
| Le verrouillage est-il sécurisé ? | Non contre un utilisateur qui modifie directement JSON Server. Une version publique doit valider côté serveur, authentifier et traiter la concurrence. |

## Exercice personnel avant de présenter

- Trouver la condition des 60 minutes et expliquer la différence entre 59 et 60.
- Expliquer pourquoi un joueur inconnu ou une performance manquante ne doit pas être compté à zéro.
- Suivre `choose` depuis ClubPanel jusqu'au formulaire puis au POST.
- Prédire le classement si deux équipes ont le même total.
- Montrer un test qui échouerait si le capitaine était multiplié deux fois.
- Expliquer une limite honnêtement et proposer une amélioration concrète, sans annoncer qu'elle est déjà implémentée.
