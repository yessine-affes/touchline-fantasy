import { accountGuard } from './core/auth/account.guard';
import { Routes } from '@angular/router';
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'fantasy' },
  {
    path: 'fantasy',
    loadComponent: () => import('./layout/main-layout/layout').then((m) => m.FantasyLayout),
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/pages/login/auth').then((m) => m.AuthPage),
        title: 'Sign in | Touchline Fantasy',
      },
      {
        path: 'leagues',
        canActivate: [accountGuard],
        loadComponent: () =>
          import('./features/leagues/pages/private-leagues/friend-leagues').then(
            (m) => m.FriendLeagues,
          ),
        title: 'Private leagues | Touchline Fantasy',
      },
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/home/pages/home/home').then((m) => m.Home),
        title: 'Touchline Fantasy',
      },
      {
        path: 'new',
        canActivate: [accountGuard],
        loadComponent: () =>
          import('./features/team/pages/team-setup/onboarding').then((m) => m.Onboarding),
        title: 'Your club | Touchline Fantasy',
      },
      {
        path: 'market',
        loadComponent: () => import('./features/market/pages/market/market').then((m) => m.Market),
        title: 'Player catalogue | Touchline Fantasy',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/pages/dashboard/dashboard').then((m) => m.Dashboard),
        title: 'Your team | Touchline Fantasy',
      },
      {
        path: 'squad',
        loadComponent: () => import('./features/squad/pages/squad/squad').then((m) => m.Squad),
        title: 'Your squad | Touchline Fantasy',
      },
      {
        path: 'captain',
        loadComponent: () =>
          import('./features/captain/pages/captain/captain').then((m) => m.Captain),
        title: 'Your captain | Touchline Fantasy',
      },
      {
        path: 'gameweeks',
        loadComponent: () =>
          import('./features/season/pages/gameweeks/gameweeks').then((m) => m.Gameweeks),
        title: 'Gameweeks | Touchline Fantasy',
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
    title: 'Page not found | Touchline Fantasy',
  },
];
