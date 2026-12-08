# Project structure

The application uses standalone Angular components grouped by feature.

| Folder | Responsibility |
|---|---|
| `src/app/core` | Authentication, data access, models and themes |
| `src/app/features` | Pages and components belonging to each feature |
| `src/app/shared` | Reusable UI, directives, pipes and validators |
| `src/app/domain/fantasy` | Pure roster, scoring and ranking rules |
| `src/app/layout` | Shared navigation and page shell |
| `server` | JSON Server API, authentication and private leagues |
| `scripts` | Development, test API and asset/data maintenance commands |
| `tests/e2e` | Playwright browser tests and account fixture |
| `tests/*.test.cjs` | Seed, rule and API tests |

## Code map

Older reports use the original flat filenames. Use this map to locate them after the reorganisation.

- `app.config.ts`
- `app.routes.ts`
- `app.ts`
- `core/auth/account.guard.ts`
- `core/auth/auth.service.ts`
- `core/data/catalog.service.ts`
- `core/data/fantasy-team.service.ts`
- `core/models/models.ts`
- `core/theme/club-theme.service.ts`
- `domain/fantasy/captain-rules.ts`
- `domain/fantasy/scoring.ts`
- `domain/fantasy/squad-rules.ts`
- `domain/fantasy/standings.ts`
- `features/auth/pages/login/auth.ts`
- `features/captain/components/captain-panel/captain-panel.ts`
- `features/captain/pages/captain/captain.ts`
- `features/dashboard/components/season-summary/season-summary.ts`
- `features/dashboard/pages/dashboard/dashboard.ts`
- `features/home/pages/home/home.ts`
- `features/leagues/components/league-table/league-table.ts`
- `features/leagues/pages/private-leagues/friend-leagues.ts`
- `features/leagues/services/demo-league.service.ts`
- `features/leagues/services/private-league.service.ts`
- `features/market/components/player-card/player-card.ts`
- `features/market/pages/market/market.ts`
- `features/not-found/not-found.ts`
- `features/planned/planned.ts`
- `features/season/components/gameweek-results/gameweek-results.ts`
- `features/season/pages/gameweeks/gameweeks.ts`
- `features/season/services/season.service.ts`
- `features/squad/components/squad-pitch/pitch-player.ts`
- `features/squad/components/squad-pitch/squad-pitch.ts`
- `features/squad/pages/squad/squad.ts`
- `features/squad/services/squad.service.ts`
- `features/team/components/club-colours/club-colours.ts`
- `features/team/components/club-panel/club-panel.ts`
- `features/team/pages/team-setup/onboarding.ts`
- `layout/main-layout/layout.ts`
- `shared/components/budget-summary/budget-summary.ts`
- `shared/components/fantasy-player-card/fantasy-player-card.ts`
- `shared/components/fantasy-player-card/portrait-framing.ts`
- `shared/components/load-state/load-state.ts`
- `shared/directives/focus-invalid.directive.ts`
- `shared/pipes/position-label.pipe.ts`
- `shared/validators/identity.validators.ts`

## Design boundaries

- Components own UI interactions; HTML and CSS live beside the component when substantial.
- Root-provided services share state and handle persistence.
- `PrivateLeagueService` handles private-league HTTP requests; `DemoLeagueService` calculates demonstration standings.
- `PitchPlayer` is a separate component beside `SquadPitch`.
- `account.guard.ts` protects account-dependent routes. Server checks separately enforce ownership.
- The cohesive data interfaces remain together in `core/models/models.ts`.

## Commands

`npm run dev`: frontend and API.

`npm run check`: seed tests, rule tests, API persistence, production build and browser tests.