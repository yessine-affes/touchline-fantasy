# Touchline Fantasy

Independent Angular course project in `D:\touchline-fantasy`. The original
football-manager app in `D:\touchline` is not modified by this project.

## Run

Requirements: Node 22.22+ (tested with 22.23.3), npm 10+.

```powershell
cd D:\touchline-fantasy
npm ci
npm run dev
```

Open http://127.0.0.1:4300/fantasy. The API runs at http://127.0.0.1:3100.
`npm run dev` launches both processes; Ctrl+C stops them. Alternatively run
`npm run api` and `npm start` in separate terminals.

```powershell
npm run build
npm run test:seed
npm run test:rules
npm run test:api
npm test
```

Run `npm run check` for all seed and scoring/squad-rule checks, isolated API persistence tests,
the production build and browser tests in sequence. API tests use a temporary
database and a dynamically allocated port; they do not change your local saves.

Browser tests use Microsoft Edge. `npm test` starts the app and API if necessary.
The Angular development proxy forwards `/api/*` to JSON Server. A production
deployment will need an equivalent reverse proxy; the static build alone does
not include a running API.

## Increment 1: implemented

- Standalone Angular app, strict TypeScript/templates, Tailwind and shared layout.
- Lazy routes, active navigation, direct-route support, not-found page.
- Overview with counts and rules loaded over HTTP.
- Player catalogue with club filters and built-in currency formatting.
- Favourite-club panels: expanding video panels, keyboard/touch selection,
  poster fallback and reduced-motion support; integrated into onboarding in increment 2.
- Shared CatalogService with loading, error, retry and empty states.
- A 10-second request timeout prevents an indefinite loading screen.
- Typed Club, Player, FantasyTeam, Gameweek, Fixture, Performance and GameRules models.
- Pinned JSON Server 0.17.4; immutable seed and separate mutable local database.
- Five favourite-club choices with original clips: Madrid, Barcelona, Inter,
  Liverpool and Manchester City. The demo competition retains four competing
  clubs, 32 players, three gameweeks, 96 performances and three demo opponents.
- Named colour swatches on each club panel, a selected-profile palette preview,
  and matching swatches/accent on the saved profile.

Routes: `/fantasy`, `/fantasy/new`, `/fantasy/market`, `/fantasy/squad`,
`/fantasy/captain`, `/fantasy/dashboard`, `/fantasy/gameweeks`.

### Increment 1 acceptance checklist

- `npm run dev` starts Angular on 4300 and JSON Server on 3100 together.
- `/fantasy` displays competition counts supplied by the API.
- `/fantasy/market` reads 32 players and filters them by club.
- `/fantasy/new` supports keyboard/touch club selection, now part of team creation.
- Missing media falls back to a poster; reduced-motion changes pause video playback.
- Failed or stalled requests provide retry; empty catalogues have explicit messages.
- Unknown URLs display a recovery link.
- Seed data is separate from mutable data; POST/PATCH survive API restarts.
- Strict TypeScript/templates and the production build pass within configured budgets.

## Increment 2: team creation and persistence

- `/fantasy/new`: reactive form for manager name (2–30 trimmed characters),
  fantasy team name (3–30 trimmed characters), and a required valid favourite club.
- Errors appear after interaction or submission; invalid values never reach the API.
- Successful POST opens `/fantasy/dashboard`, a saved-profile summary with club
  crest/accent and links to edit identity or browse players. The dashboard now also displays scoring and standings.
- Editing uses PATCH for identity fields only, preserving squad and season state.
- The shared FantasyTeamService restores the active team over HTTP after reload.
  Browser storage holds only the team ID, not the authoritative profile.
- Saving locks the form; failed requests retain entered values and allow retry.
- A stable ID plus a server lookup reconciles retries after a lost POST response.
- Restore errors block editing until retry succeeds; missing records recover to
  creation. Seeded demo opponents cannot be edited through onboarding.
- Storage restrictions are reported explicitly; persistence across browsers/devices
  and authentication are outside this local-demo scope.

Try: enter names → select a club → create → reload → edit names/club → save.
The browser tests create their own records and delete only those records afterward.

## Increment 3: squad management

- Market search, position/club filters, price/name sorting, and reusable player cards.
- Shared SquadService for the market, pitch, budget summary and captain prerequisites.
- Integer budget calculations: €100m across 11 starters and up to four substitutes, eight legal formations, maximum four per club.
- Pure validation rejects unknown/duplicate players and invalid position, club or budget totals.
- Incomplete legal drafts may be saved; failed saves retain the draft for retry.
- Drafts survive internal navigation. Reloading warns about unsaved work; only saved
  squads are restored from the API. Restore saved squad discards local edits explicitly.
- Pitch nests player tiles, supports removal and displays empty positions.
- Squad PATCH preserves identity and clears the captain when that player is removed.
- The service rechecks the server's season lock before saving.
- The custom `positionLabel` pipe translates position codes with an unknown-value fallback.

## Increment 4: captain selection

- Expanding panels use the actual eleven saved players; portraits are used where
  available and club crests are used for players without portraits.
- A complete, valid saved squad is required. Unsaved squad changes must be saved
  or restored before choosing a captain. Direct URLs show the appropriate next action.
- Each panel shows position, next seeded fixture, and a clearly labelled scoring
  example. No fictional points are presented as completed gameweek results.
- Make captain saves immediately via PATCH. Change/clear actions, loading locks,
  retry and reload persistence are supported. The badge represents confirmed state.
- The service checks fresh saved squad membership and season lock before writing.
- Dashboard shows the saved captain; removing them and saving the squad clears it.
- Pure `applyCaptainBonus` doubles positive, zero or negative totals exactly once.
  Gameweek calculation and reveal controls are implemented in increment 5.
- Keyboard navigation, horizontal scrolling and mobile/reduced-motion layouts.

Demo: create a team → add eleven players in the market → save squad → open
Captain → choose a player → reload → review the saved captain on My team.

## Increment 5: season and gameweek scoring

- Start the season from a complete saved starting XI and a selected captain. Unsaved
  squad changes block starting. Starting explicitly locks squad and captain for
  all three weeks; identity edits remain available.
- Reveal gameweeks in order, review earlier weeks, and restore progress on reload.
- Shared SeasonService loads performance facts through HTTP and derives totals;
  nested GameweekResults displays each player's contribution and an expandable
  points breakdown. Missing/duplicate/invalid facts block reveal rather than
  silently producing zero points. Future results remain hidden in the interface.
- Pure scoring: appearances 1 point at 1–59 minutes or 2 at 60+; goals GK/DEF 6,
  MID 5, FWD 4; assists 3; clean sheets at 60+ minutes GK/DEF 4, MID 1;
  yellow cards −1, red cards −3. Card deductions add together. Captain doubles
  the final total, including negative totals. No substitutes, transfers, bonus,
  saves or goals-conceded deductions in this simplified competition.
- Season progress is an absolute gameweek number, not an accumulated score.
  The service checks fresh team state before writing and safely reconciles a
  retry when the server saved but its response was lost. Totals are derived
  from revealed facts, so revisiting a week never adds its points again.
- Start/reveal errors retain progress and allow retry. Completing week 3 removes
  the reveal action. The rules panel explains the scoring for the presentation.
- Tests cover thresholds, position scoring, cards, three-week totals, reload,
  locked edits, missing facts, HTTP retry and stale team state.

Try: save eleven → choose captain → Gameweeks → Start season & lock squad →
Reveal Gameweek 1 → open a player breakdown → reveal remaining weeks.

The demo API exposes prepared facts; hiding future results is presentation
behaviour, not access control. API-side concurrency and tamper protection are
outside this local course prototype.

## Increment 6: dashboard and mini-league

- Dashboard summary: season points, latest week, league rank, revealed-week
  history and latest standout player (including any captain multiplier).
- Contextual next step for incomplete squads, missing captain, ready teams,
  ongoing seasons and completed seasons. Existing identity and squad links remain.
- Shared LeagueService fetches only demo opponents over HTTP. Your saved team
  is compared with these opponents; other locally created teams are excluded.
- Every team is scored through YOUR last revealed gameweek, irrespective of
  demo opponents' stored progress. Unrevealed weeks never affect standings.
- All scores use the existing scoring and captain functions. Rankings share
  ties using competition ranks (1, 1, 3); alphabetical ordering makes tied rows
  stable without changing rank. Preseason shows zero points and no ranks.
- Nested SeasonSummary and LeagueTable components separate the profile,
  summary and standings. Your row is labelled and highlighted.
- Loading/error/retry and empty-opponent states; missing or invalid opponent
  facts suppress rankings without replacing unknown results with zero.
- Tests verify totals against independent calculations, reveal/reload updates,
  preseason, tied ranks, missing facts, HTTP recovery and mobile overflow.

## Increment 7: accessibility and presentation readiness

- Custom standalone FocusInvalidDirective on the reactive identity form. After
  validation renders, submission focuses the first invalid field or club control.
- Internal navigation moves focus to main content; the initial page retains
  normal browser focus. Skip link, visible summary focus, and disabled cursor polish.
- Targeted tests cover form-error focus order, keyboard navigation, disclosure
  controls, 320px layouts, and contrast for the primary text/navigation/button palette.
- Existing tests cover reduced-motion media, keyboard club/captain selection,
  API failure recovery, scoring rules, persistence and complete gameplay.
- French [rubric evidence](RUBRIQUE.md) maps all ten criteria to concrete code
  and demonstrations. [Presentation guide](PRESENTATION.md) includes a timed
  walkthrough, a valid sample squad, architecture and oral questions.

The planned small course scope is implemented. The student still needs to rehearse
and demonstrate understanding; marks are decided by the teacher. Accessibility
checks are targeted, not a comprehensive WCAG certification or screen-reader audit.

## Data contract

| Resource | Purpose |
| --- | --- |
| GET `/rules` | Budget, formation and season limits |
| GET `/clubs` | Favourite-club options |
| GET `/players` | Player pool |
| GET `/gameweeks` | Fixtures |
| GET `/performances` | Prepared player performance facts |
| `/fantasyTeams` | Seeded opponents and created teams; GET/POST/PATCH for identity, squad, captain and season progress |

Identifiers are strings. `priceTenths` stores tenths of a million euros as
integers: 75 = €7.5m, budget 1000 = €100m. This avoids floating-point budget checks.
`favoriteClubId` is profile personalisation, not a restriction on squad selection.
Gameweek results are fictional; no live feed is used. Player club allocations,
prices and performances are educational fixtures, not current roster claims.

`data/seed.json` is tracked. On first API start it is copied to `data/db.json`,
which is ignored by Git and retains HTTP writes across restarts. Starting the
server never resets an existing database. To explicitly discard local saves,
stop the API and run `npm run db:reset -- --confirm`.

For an existing database from before the club-palette update, keep the API running
and run `npm run db:sync-clubs`. This updates club presentation only and preserves
saved teams and competition records. `inCompetition` separates favourite-club
personalisation from the four-club player pool.

Clips remain the original 1920×1080 MP4s. Video is fully opaque (never blended
with a different still frame), metadata is preloaded, and only the active panel
plays after its expansion settles. Posters cover loading/error/reduced-motion
states. The source clips are not transcoded or upscaled.

JSON Server is a local demonstration backend with no authentication or business
validation. Keep it bound to loopback. Future frontend guards are navigation aids,
not security controls. API documentation: https://github.com/typicode/json-server/tree/v0.17.4

## Assets

Selected assets are reused from the original Touchline project. Club crests were
sourced there from football-data.org, portraits from Real Madrid's roster, and
the Barlow Condensed font includes its OFL license in `public/fonts/OFL.txt`.
Club names, portraits, crests and video clips belong to their respective owners;
this remains an educational prototype. Review clip licensing before public release.

## Club themes and collectible cards

The saved favourite club drives the subtle background tint, surfaces, primary buttons,
active filters and accent colours through ClubThemeService and CSS variables. Theme
changes apply after saving team details and restore with the team after reload.
Each of the five palettes uses a contrasting button text colour.

FantasyPlayerCard is shared by the market and squad pitch for all 32 players. It
uses a gold collectible-card frame, position, club crest, name and fantasy price.
All 32 players now have their own photographic portrait, including the 24 players
from Barcelona, Inter and Liverpool. The shirt illustration is only an emergency
fallback for a failed image request. Portraits are served locally in the market,
squad and captain views. No EA ratings or player photos were invented.
Mobile card typography scales with the card width.

See [portrait provenance](PORTRAITS.md) and `data/portrait-sources.json`.
For an existing database, run `npm run db:sync-portraits` while the API is running;
this updates only portrait fields and preserves saved teams and gameplay data.

Portrait framing is defined per player in `src/app/portrait-framing.ts`, using
Bellingham and Mbappé as the head-size and alignment references. The shared card
uses responsive percentage positioning to compensate for source padding and crop
differences in both the market and squad. Robertson uses an upper-body photo.

Squad cards can be dragged with a mouse or touch, or selected in pairs using a
keyboard or taps, to swap places within the same position row. Valid targets are
highlighted; Escape cancels selection. The order is part of the shared squad draft
and persists through Save squad. Restore saved squad undoes unsaved swaps, and
season/saving locks also disable swaps. Reordering changes neither points nor captain.

## Substitutes and formations

The squad page now uses compact header actions and collapsible club counts rather
than a repeated checklist. Select up to 15 players (2 GK, 5 DEF, 5 MID, 3 FWD),
with 11 starters and up to four substitutes sharing the €100m budget. This small
four-club prototype permits four players per club; FPL itself permits three.
Six fictional prices were reduced so a complete 15-player roster is affordable.
Existing saves retain their starting XI; the bench is optional for compatibility.

All eight legal formations are available. Changing formation uses the players
already owned; unavailable positions explain why a change cannot be made.
Click/tap two cards or drag between the pitch and bench. Save squad persists both
lists and formation; benching the captain clears the captain on save. Bench
outfield order is priority for automatic substitutes. A reserve goalkeeper only
replaces a zero-minute goalkeeper; outfield replacements must preserve a legal
formation. Unused substitutes earn no points. Gameweek results label AUTO SUB,
and the mini-league uses the same substitution calculation. The existing
three-gameweek prototype still locks all lineup edits at season start.

Reference: https://fantasy.premierleague.com/help/faqs

## Accounts and private leagues

Use Sign in → Create an account with an email (Gmail works) and an app password.
Each account owns one team. The server uses salted scrypt password hashes and
12-hour HttpOnly/SameSite session cookies. Restarting the API signs users out;
accounts and leagues persist in `data/db.json.accounts.json`, excluded from Git
and never served by the API. Existing unowned local teams are preserved in the
database but are not automatically assigned to new accounts.

Create a private league from Leagues, share its invite code, and have friends
join before starting. The creator reveals a common gameweek; all participating
teams are validated and locked. Standings are calculated on the server using the
shared scoring/substitution functions. Emails and passwords are never included
in league standings. The original demo-opponent leaderboard remains separate.

This is local course-project authentication, not Google OAuth: email verification
and password recovery are not implemented. Friends need access to the same
hosted app/API to play from their own devices; localhost only runs on this machine.
For hosting, configure APP_ORIGIN and HTTPS with NODE_ENV=production. Browser
tests use an isolated database under work/ and separate authenticated accounts.


## Feature-based source layout

See [PROJECT-STRUCTURE.md](PROJECT-STRUCTURE.md) for the current code map. Backend entry points now live in `server/`; browser tests live in `tests/e2e/`.
