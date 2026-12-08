# Touchline Fantasy: personal code study guide

A concise guide to the active project at `D:/touchline-fantasy`.


## 1. Understand the app before reading the files

### The mental model

A component displays a piece of the interface and handles user interaction. A service shares data or performs an operation. A pure rule function calculates a result without depending on the screen. Most features follow: user action → component → service → HTTP API → saved data.



### Three different kinds of state

SquadService holds the editable draft. FantasyTeamService.team holds the saved team returned by the API. SeasonService calculates results from saved selections and match facts. Adding a player changes the draft immediately; clicking Save persists it. Do not confuse a visible change with a saved change.



### Where the app starts

src/main.ts bootstraps App. src/app/app.ts contains the root RouterOutlet. app.config.ts provides HttpClient and routing. app.routes.ts selects the page. layout.ts contains the shared navigation and the child outlet. All short Angular filenames in this guide are under src/app/.



### Read Angular syntax like this

@Component defines a UI component; imports lists what its template uses. inject(Service) gets a shared dependency. signal(value) stores reactive state; call the signal to read it and .set() to change it. computed(() => ...) recalculates derived values. effect(() => ...) runs synchronisation when its dependencies change.



### Template syntax

{{ value }} displays a value. [player]="player" passes data into a child. (choose)="save()" handles an event. @if conditionally shows content. @for renders a collection; track player.id gives each item a stable identity. Many components keep their HTML inside the TypeScript template property.



### Data contracts

models.ts defines Player, Club, FantasyTeam, Gameweek and Performance. Interfaces describe data shapes; they do not fetch data or perform runtime validation. priceTenths uses integers: 75 means €7.5m. Rules and forms still have to validate incoming values.



### Start with these files

Read app.routes.ts, models.ts, onboarding.ts, market.ts and squad.service.ts in that order. Then follow the feature sections below. The active project is D:/touchline-fantasy, not the original D:/touchline.



## 2. Accounts, forms and club identity

### Login and registration

Files: auth.ts, auth.service.ts; scripts/accounts.cjs. AuthPage displays the form. AuthService.submit() POSTs to /api/auth/login or /api/auth/register. restore() GETs /api/auth/session and stores the current user in a signal. logout() ends the server session.



### What the server does

scripts/accounts.cjs hashes passwords with salted scrypt and creates an HttpOnly session cookie. The browser sends the cookie with API requests. The server identifies the account and checks ownership. A localStorage team ID is not authentication. Sessions are in memory, so an API restart requires login again.



### Team creation and editing

Files: onboarding.ts, onboarding.html, fantasy-team.service.ts. A FormGroup contains managerName, name and favoriteClubId FormControls. submit() marks fields touched, stops if invalid, trims text and calls teams.save(). A new team uses POST; an existing team uses PATCH. On success, the component navigates to the dashboard.



### Validation in plain language

File: identity.validators.ts. trimmedLength(min, max) returns a validator. It measures the trimmed value, then returns null when valid or { trimmedLength: true } when invalid. Team names require 3–30 characters; manager names require 2–30. A selected club must exist in the catalogue. The API separately validates requests.



### Club videos and colour selection

Files: club-panel.ts, club-colours.ts, onboarding.ts. Each ClubPanel receives its club and active/selected state through input(). It emits activate and choose events. Its video logic pauses inactive clips and sets currentTime = 0 before replaying an activated clip. The parent stores the chosen club in the form.



### Applying the design

Files: club-theme.service.ts, styles in src/styles.css and component CSS. ClubThemeService uses an effect to read the saved favourite club and set --club-primary, --club-secondary and --button-ink on the document. Tailwind classes handle grids, spacing and responsive layouts. squad.css and fantasy-player-card.css handle specialised visuals.



### Remember

Form validation helps the user correct mistakes. Server validation protects saved data. Both are necessary. A saved favourite club changes the app theme, while recruitment remains open to all competition clubs.



## 3. Market, squad and nested components

### Catalogue and filters

Files: catalog.service.ts, market.ts. CatalogService.load() uses HttpClient GET requests and RxJS forkJoin to load clubs, players, rules and gameweeks together. Market stores search text, club, position and sort order in signals. visible is a computed value that filters and sorts the catalogue.



### Reusable player cards

Files: player-card.ts, fantasy-player-card.ts, portrait-framing.ts. PlayerCard adds market information and emits a toggle action. FantasyPlayerCard displays the visual portrait card. portrait-framing.ts adjusts individual image crops; public/players contains the assets. A failed portrait can fall back to a shirt representation.



### Adding, removing and saving

Files: squad.service.ts, squad-rules.ts, fantasy-team.service.ts. add() and remove() change the draft. computed values derive selected players, spent budget, remaining budget and errors. rosterError() checks limits; legalLineup() checks formation. save() validates and delegates persistence to FantasyTeamService. reset() restores the saved selection.



### Formation and bench

Files: squad.ts, squad.service.ts, squad-rules.ts. changeFormation() rearranges the owned players for a selected formation. swap() exchanges players when the resulting lineup is legal; promote() fills a suitable starting place. Starters and bench share one budget. Formation changes and manual swaps remain draft changes until saved.



### The nesting hierarchy

Squad [squad.ts] contains SquadPitch [squad-pitch.ts]. SquadPitch contains PitchPlayer [also squad-pitch.ts]. PitchPlayer contains FantasyPlayerCard [fantasy-player-card.ts]. The page coordinates the feature, the pitch arranges players, PitchPlayer handles interaction, and the visual card renders the player.



### How dragging reaches the service

PitchPlayer emits pointer events. SquadPitch tracks the pointer, captures it, highlights valid targets and emits swap with two player IDs. Squad handles that event and calls SquadService.swap(). Two-card selection offers a tap/keyboard alternative. Input data travels down; output events travel up.



### One flow to explain aloud

Click Add in Market → PlayerCard emits toggle → Market calls SquadService.add(player) → draft and budget update → Squad reads the same service → Save sends the change to the API. providedIn: root gives these components a shared service instance.



## 4. Captain, results and leagues

### Choosing the captain

Files: captain.ts, captain-panel.ts, captain-rules.ts, fantasy-team.service.ts. Captain displays eligible players from the saved starting XI. The choice calls saveCaptain(). Validation prevents choosing an invalid player or changing the captain after the season locks. captain-rules.ts contains reusable captain checks and point calculation logic.



### Scoring and automatic substitutes

File: scoring.ts. scorePerformance() returns appearance, goal, assist, clean-sheet and card points. validPerformances() checks the match facts. scoringLineup() replaces zero-minute starters with eligible bench players in order, while keeping a legal formation. Automatic substitutions affect calculated results, not the manually saved draft.



### Starting and revealing gameweeks

Files: season.service.ts, gameweeks.ts, gameweek-results.ts. SeasonService loads performance facts. start() checks readiness and saves the season state. reveal() advances to the next prepared week. rows() calculates player results; weekTotal() and total aggregate them. The UI displays the breakdown and recovery messages.



### Why retrying does not double points

Progress is the last revealed gameweek number. Results are recalculated from facts for revealed weeks rather than repeatedly adding points to a running counter. Saving an absolute progress value helps prevent a retried reveal from counting a week twice.



### Dashboard and demo standings

Files: dashboard.ts, season-summary.ts, league-table.ts, league.service.ts, standings.ts. Dashboard combines team identity, season summary and standings. LeagueService compares the team with seeded demo opponents. standings.ts provides ranking logic, including equal ranks for tied totals.



### Private leagues with real accounts

Files: friend-leagues.ts; scripts/accounts.cjs. FriendLeagues owns create/join forms and calls HttpClient directly. create(), join(), select() and advance() use /api/leagues endpoints. copy() copies the invitation code. The server checks membership, team readiness and the creator’s permission to advance.



### Important distinction

LeagueService is for the demonstration league. Private friend leagues use FriendLeagues and server account/league code. Do not claim that all league HTTP calls live in LeagueService. Both competitions use prepared match data, not a live sports feed.



## 5. Pipes, directives, routing and HTTP

### Pipes format displayed values

Files: position-label.pipe.ts, player-card.ts, gameweeks.ts. CurrencyPipe formats prices; DatePipe formats fixture dates. PositionLabelPipe implements transform(value) and uses POSITION_NAMES from squad-rules.ts to turn GK into Goalkeeper. Example: {{ player().position | positionLabel }}. The pipe does not change stored data.



### Directives change element behaviour

File: focus-invalid.directive.ts. The selector form[appFocusInvalid] attaches the directive to a form. On submit, afterNextRender waits for validation messages, then the directive finds the first aria-invalid="true" element and focuses it. This is reusable behaviour without a separate UI component.



### Built-in features to identify

RouterLink navigates; RouterLinkActive marks the active link. formGroup and formControlName connect reactive forms to HTML. @if and @for are template control-flow blocks, not your custom directives. Component = UI, directive = behaviour on an element, pipe = displayed value transformation.



### Routing

Files: app.routes.ts, layout.ts, auth.service.ts, not-found.ts. Routes under /fantasy use a shared layout. loadComponent imports a page lazily. RouterOutlet displays the active page. accountGuard protects /fantasy/new and /fantasy/leagues, waiting for session restoration and redirecting to login when needed. ** matches unknown routes.



### HTTP and persistence

Files: app.config.ts, catalog.service.ts, fantasy-team.service.ts, proxy.conf.json; scripts/api.cjs. provideHttpClient() enables HTTP injection. Angular sends /api requests; the development proxy forwards them to the backend on port 3100. GET reads data, POST creates, and PATCH updates selected fields.



### Where data lives

data/seed.json contains the baseline catalogue and prepared competition data. data/db.json is mutable app data. data/db.json.accounts.json stores private account and league data and must not be served publicly. scripts/accounts.cjs adds authentication and private league handling to the JSON Server-based API.



### Loading, failure and security

load-state.ts displays loading/error/retry feedback. Services use loading and error signals plus timeouts. firstValueFrom converts an HTTP Observable into a Promise for await; forkJoin combines several requests. Guards improve navigation, while server ownership checks enforce data access.



## 6. Revision sheet: tests and where to make changes

### How to test

package.json defines npm run check: seed tests, rule tests, API tests, production build and Playwright browser tests. npm run dev starts frontend and API. Run commands from D:/touchline-fantasy. Browser tests use isolated data so ordinary saved teams are not the test database.



### Which tests to read

tests/squad-rules.test.cjs checks roster rules. scoring.test.cjs and substitutes.test.cjs check calculation logic. api.test.cjs checks persistence. onboarding.spec.ts, squad.spec.ts and captain.spec.ts check user journeys. auth-leagues.spec.ts checks account and league access. accessibility.spec.ts checks keyboard and feedback behaviour.



### If you need to change a feature

Team-name rules: onboarding.ts and identity.validators.ts. A display label: position-label.pipe.ts and squad-rules.ts. A route: app.routes.ts. Draft selection: squad.service.ts. Game points: scoring.ts and captain-rules.ts. Theme colours: club-theme.service.ts and club data. Private leagues: friend-leagues.ts and scripts/accounts.cjs. Update corresponding tests and server checks when changing a rule.



### Why separate rules from components?

Pure functions take inputs and return results without rendering HTML or sending requests. This makes budget, formation and scoring logic easier to test and reuse. A component should coordinate interaction instead of duplicating those calculations.



### Five answers worth remembering

Why a shared service? Market and Squad need the same draft. Why computed? Budget and readiness derive from other state. Why input/output? Parents supply data and children report actions. Why PATCH? It changes selected saved fields. Why both frontend and backend validation? The UI helps users, but the server must reject invalid or unauthorised requests.



### A five-minute code walkthrough

1. Open app.routes.ts and identify a page. 2. Open onboarding.ts and explain the FormGroup. 3. Open position-label.pipe.ts and focus-invalid.directive.ts. 4. Trace an Add action from market.ts into SquadService. 5. Find the HTTP save in FantasyTeamService. 6. Open one related test and explain its expected behaviour.



### Scope to state honestly

The app is a local educational prototype with prepared gameweeks. It has email/password login, not Google OAuth. Live football data, password recovery and production hosting are future work. Understand the code paths above rather than memorising the presentation.

