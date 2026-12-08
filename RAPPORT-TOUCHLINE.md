# Touchline Fantasy
## Angular Front-End Development Project Report

**Authors:** Affes Yessine and Dhib Ayman  
**Group:** TD1  
**Subject:** Front-End Development — Angular

## 1. Project overview

Touchline Fantasy is an educational football management app. Each manager creates a fantasy team, recruits players from a four-club catalogue, sets a starting lineup and captain, and earns points from three prepared gameweeks. Managers can practise against demo opponents or compete with friends in a private league.

The project adapts the original Touchline squad screen into a fantasy game. The squad continues to use a central pitch, a club sidebar and a player profile panel. The fantasy version adds a shared budget, a bench, flexible formations and results based on individual performances. The objective is to demonstrate a complete Angular workflow with reusable components, validated forms, shared state and HTTP persistence.

## 2. User journey and features

| Feature | How to use it | How it works |
|---|---|---|
| Sign in and registration | Open Sign in. Create an account with an email address and an app password, or sign in to an existing account. | Angular validates the email and password before sending the form. The API hashes passwords with salted scrypt and issues a session cookie. A Gmail address works as the account email. |
| Team setup | Enter a manager name and team name, then choose a favourite club. | A reactive form validates trimmed names and requires a recognised club. The server associates one team with the signed-in account. Editing the profile preserves the squad and season progress. |
| Club selection and themes | Hover over a club to preview its clip. Use the colour swatches to see its palette before choosing. | The original club clips restart when hovered again. The saved choice applies CSS theme variables to backgrounds, accents and buttons. Favourite club choice is independent of recruitment. |
| Player market | Filter by club or position, search by name, and add or remove players. | Cards show a portrait, position, club and price. The squad service checks available budget, position capacity and club limits. An eligible player fills an opening in the current XI first, then goes to the bench if the starting slots for that position are full. |
| Squad management | Review the pitch, select a card to inspect it, then drag or select two cards to swap. | The squad and market share the same draft. The pitch component emits swap and removal events. The service validates and updates the lineup. The profile panel shows the selected player's club, price and captain status. |
| Bench and formation | Add up to four substitutes. Swap a starter with a bench player or choose a formation available to your roster. | A valid change keeps 11 starters and respects position limits. The app can rearrange the players you already own to fill the requested formation. The bench order sets outfield substitution priority. |
| Save and restore | Select Save squad to persist the draft, or Restore saved squad to undo unsaved edits. | Starter IDs, bench IDs and formation are saved through the API. Budget and lineup validity are recalculated from the selection. Reloading restores the saved values. |
| Captain | Save a valid XI, open Captain, and select one starter. | The captain is saved as a player ID and their points are doubled. Benching or removing them clears the saved captain, so a replacement can be selected before the season starts. |
| Gameweeks | Start the season and reveal the prepared gameweeks in order. | Starting locks the squad and captain. The app reads fixture and performance data and derives points from the saved team. Repeating a reveal does not add points twice. |
| Dashboard | Open My team to see the team profile, results history, latest standout and next action. | Dashboard components derive totals and standings from saved progress and performance records. The demo table compares managers through the same revealed gameweek. |
| Private leagues | Create a league, share its invite code, and ask friends to join before the first reveal. | Each friend needs a separate account and team. The creator reveals a shared gameweek once every member has a valid saved XI and captain. The first reveal closes joining and locks participating squads. The server calculates the leaderboard and restricts access to members. |

## 3. Fantasy rules and scoring

The squad may contain 11 starters and up to four substitutes. The full roster can contain up to two goalkeepers, five defenders, five midfielders and three forwards. The roster shares a €100m budget and allows up to four players from each club. Prices are stored in tenths of a million for exact budget comparisons. The bench is optional, so a valid saved XI can start a season on its own.

A starting XI includes one goalkeeper, three to five defenders, two to five midfielders and one to three forwards. The eight supported formations are 3-4-3, 3-5-2, 4-3-3, 4-4-2, 4-5-1, 5-2-3, 5-3-2 and 5-4-1.

| Event | Points |
|---|---:|
| Appearance of 1–59 minutes | 1 |
| Appearance of at least 60 minutes | 2 |
| Goal by a goalkeeper or defender | 6 |
| Goal by a midfielder | 5 |
| Goal by a forward | 4 |
| Assist | 3 |
| Clean sheet with at least 60 minutes | 4 for a goalkeeper or defender, 1 for a midfielder, 0 for a forward |
| Yellow card | −1 |
| Red card | −3 |

For example, a starting midfielder who plays 90 minutes, scores once, assists once and receives a yellow card earns 9 points without a clean sheet. If that player is the captain, the total is 18.

An automatic substitute can replace a starter who plays zero minutes. The reserve goalkeeper covers the starting goalkeeper. Outfield substitutes are considered in bench priority order and must preserve a legal XI. A substitute who stays on the bench contributes no points. The gameweek breakdown labels automatic substitutes. Equal leaderboard totals share a rank, so two teams tied for first are followed by the team in third.

## 4. Technical architecture

The frontend uses Angular standalone components, TypeScript and Tailwind CSS. The backend uses a local Node.js process with JSON Server for data and custom endpoints for accounts, team ownership and leagues. Angular's development proxy directs requests under /api to the backend.

| Layer | Main responsibilities |
|---|---|
| Pages | Home, Auth, Onboarding, Market, Squad, Captain, Gameweeks, Dashboard and FriendLeagues provide the main screens. |
| Nested components | Squad → SquadPitch → PitchPlayer → FantasyPlayerCard. Onboarding → ClubPanel → ClubColours. Dashboard → SeasonSummary → LeagueTable. Gameweeks → GameweekResults. |
| Shared services | CatalogService loads clubs, players, rules and gameweeks. FantasyTeamService restores and saves the account's team. SquadService owns the shared draft. AuthService handles sessions. SeasonService calculates gameweek results. LeagueService handles the demo leaderboard. ClubThemeService applies the selected palette. |
| Domain functions | squad-rules.ts validates squads and lineups. scoring.ts calculates performance points and substitutions. captain-rules.ts applies the captain multiplier. standings.ts sorts and ranks teams. |
| API and data | scripts/api.cjs runs the API. scripts/accounts.cjs handles authentication, team ownership and private league operations. data/seed.json supplies initial catalogue, rules, fixtures, performances and demo opponents. |

### From an action to a saved squad

1. The user drags a player onto another card or selects two cards.
2. SquadPitch checks the target and emits the two player IDs to its parent.
3. SquadService updates the draft if the swap is legal. A signal stores the selection, while computed values derive the lineup, cost and saved status.
4. Save squad calls FantasyTeamService, which sends an HTTP PATCH request. The server checks the authenticated owner and whether the season is locked.
5. The response updates the saved team. A later reload restores it from the account endpoint. If a request fails, the interface reports the error and lets the manager retry.

### Data and HTTP operations

A club record stores its identity, crest, palette and media paths. Players reference clubs by ID and have a position, price and portrait. A team stores its identity, favourite club, starter and bench IDs, formation, captain and season progress. Performance records link a player to a gameweek and record minutes, goals, assists, clean sheets and cards. Private leagues store a creator, member IDs, an invite code and a shared gameweek.

| HTTP examples | Purpose |
|---|---|
| GET /api/clubs, /api/players, /api/rules, /api/gameweeks, /api/performances | Read catalogue and competition data. |
| POST /api/auth/register, /api/auth/login, /api/auth/logout | Create an account, begin a session or end it. |
| GET /api/auth/session, /api/account/team | Restore session information and the signed-in user's team. |
| POST /api/fantasyTeams, PATCH /api/fantasyTeams/:id | Create or update a team. |
| GET /api/leagues, GET /api/leagues/:id | List memberships and read a private leaderboard. |
| POST /api/leagues, /api/leagues/join, /api/leagues/:id/advance | Create a league, join by code or reveal the next shared gameweek. |

### Angular concepts used

- **Routing:** Child routes under /fantasy render inside the shared layout through RouterOutlet. Feature pages use lazy component loading. An account guard protects team creation and private leagues. A wildcard route handles unknown URLs.
- **Forms:** FormGroup, FormControl and validators support team setup, login, registration, league creation and invite-code entry. The team form rejects whitespace-only names and invalid club selections.
- **Built-in directives and pipes:** RouterLink and RouterLinkActive handle navigation. Reactive form directives connect controls to templates. CurrencyPipe formats prices and DatePipe formats dates. Angular's @if and @for blocks render conditional and repeating content.
- **Custom directive and pipe:** FocusInvalidDirective places focus on the first marked invalid input after submission. PositionLabelPipe converts position codes such as DEF into readable labels.
- **Component communication:** A parent supplies player and lineup data through input(). Child components report actions through output(). Shared services coordinate state across pages that are not directly nested.
- **Interface:** Responsive layouts, portrait framing, named swatches, visible focus and keyboard alternatives support lineup interaction. Loading, empty and error states explain what the user can do next.

## 5. Verification and assessment rubric

The last recorded full run of npm run check passed 66 tests, including 47 Playwright browser tests. The command also checks seed data, business rules and API persistence, and builds Angular for production. Browser checks include account isolation, private league access, shared results, squad drag and drop, bench and formation persistence, HTTP retries, keyboard navigation and mobile layout.

| Teacher's criterion | Points | Evidence to present |
|---|---:|---|
| Functionality tests | 3 | Run npm run check and explain one rules test and one Playwright scenario. |
| Code clarity | 2 | Follow a swap through the component, shared service, rule function and API request. |
| Design and Tailwind | 3 | Show responsive pages, club themes, cards and feedback states. |
| Built-in and custom directives and pipes | 3 | Show RouterLink, CurrencyPipe, FocusInvalidDirective and PositionLabelPipe in use. |
| At least four components | 4 | Explain the roles of Onboarding, Market, Squad and Dashboard. |
| Nested components | 4 | Use the pitch and player cards to explain parent-child communication. |
| Shared Angular services | 5 | Add a player in Market and show the same draft in Squad. |
| Forms and validation | 5 | Submit invalid team details, correct them and show the saved result. |
| Routing | 3 | Open a feature directly and show route protection or the unknown-page fallback. |
| HTTP services | 3 | Inspect GET, POST and PATCH requests in browser developer tools. |
| Course and code questions | 5 | Explain the design choices and demonstrate familiarity with the implementation. |
| **Total** | **40** | **The final score depends on the teacher's evaluation and oral answers.** |

## 6. Running and demonstrating the project

From the fantasy project directory, use Node.js 22 and run npm ci when installing dependencies. Run npm run dev to launch the frontend and API. Open http://127.0.0.1:4300 in the browser. The API listens locally on port 3100. Use separate browser profiles for the two demonstration accounts.

1. Register a manager. Submit invalid team details, then correct them and choose a favourite club. Show the resulting theme.
2. Recruit a valid starting XI and a substitute. Show the budget, swap positions and save. Reload to demonstrate persistence.
3. Select a captain. Set up a second account with a saved XI and captain.
4. Create a private league, copy the invite code and join from the second account. Reveal Gameweek 1 as the creator and refresh the standings from both accounts.
5. Open Gameweeks to explain the points breakdown and show how an automatic substitution appears when the prepared performance data triggers one.

### Oral defence questions

- **Why use a shared service?** Market and Squad access one draft. Without this shared state, each route would have to maintain and synchronise its own copy.
- **What differs between a signal and a computed value?** A signal stores reactive state. A computed value derives information such as the remaining budget from that state.
- **When is form validation different from server validation?** Form validation provides immediate feedback. The server independently checks ownership and controls protected changes.
- **Why store player IDs?** Names and prices belong to the catalogue. IDs let the squad reference each player consistently and let scoring look up performance records.
- **How do you keep league comparisons fair?** The league creator publishes one common gameweek. Every member is ranked using the same cutoff and scoring functions.
- **Why keep results derived?** The app can recalculate totals from the saved lineup, captain and performance records. A repeated request cannot add a second copy of points to the total.

## 7. Scope and limitations

Touchline Fantasy uses fictional prices, fixtures and prepared player performance data. The prototype has three gameweeks and locks the squad at season start. Email/password access does not verify mailbox ownership or provide password recovery. Sessions expire after 12 hours and are cleared when the API restarts. Accounts, teams and leagues persist in local files. Legacy teams created before account ownership remain stored and are not automatically assigned to new accounts.

The local setup supports classroom demonstration with separate browser profiles. Friends on different devices need a shared deployment of the frontend and API. The project keeps the competition small so the complete flow, from registering an account to managing a team and comparing results, can be demonstrated during the presentation.
