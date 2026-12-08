import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DemoLeagueService } from '../../../leagues/services/demo-league.service';
import { LoadState } from '../../../../shared/components/load-state/load-state';
import { LeagueTable } from '../../../leagues/components/league-table/league-table';

@Component({
  selector: 'app-season-summary',
  imports: [RouterLink, LoadState, LeagueTable],
  templateUrl: './season-summary.html',
})
export class SeasonSummary {
  readonly league = inject(DemoLeagueService);
  readonly season = this.league.season;
  readonly valid = computed(() => this.season.historyValid() && !this.season.loading());
  readonly latestWeek = computed(() =>
    this.season.weeks().find((w) => w.number === this.season.revealed()),
  );
  readonly latest = computed(() =>
    this.valid() && this.latestWeek() ? this.season.weekTotal(this.latestWeek()!.id) : null,
  );
  readonly best = computed(() =>
    this.valid() && this.latestWeek()
      ? [...this.season.rows(this.latestWeek()!.id)].sort(
          (a, b) => b.total - a.total || a.player.name.localeCompare(b.player.name),
        )[0]
      : null,
  );
  readonly nextAction = computed(() => {
    const squad = this.season.squad;
    if (squad.locked())
      return this.season.next()
        ? {
            label: this.season.next()!.label + ' is waiting.',
            hint: 'Your eleven and captain are locked for the season.',
            path: '/fantasy/gameweeks',
            button: 'Continue season',
          }
        : {
            label: 'Your season is complete.',
            hint: 'Review your results and final mini-league position.',
            path: '/fantasy/gameweeks',
            button: 'Review season',
          };
    if (squad.dirty() || !squad.complete())
      return {
        label: 'Finish your saved eleven.',
        hint: 'Save a valid squad before starting the competition.',
        path: '/fantasy/squad',
        button: 'Build your squad',
      };
    if (!squad.teams.team()?.captainId)
      return {
        label: 'Give someone the armband.',
        hint: 'Your captain earns double points each gameweek.',
        path: '/fantasy/captain',
        button: 'Select captain',
      };
    return {
      label: 'Your eleven are ready.',
      hint: 'Start the season when you are ready to lock your selections.',
      path: '/fantasy/gameweeks',
      button: 'Start your season',
    };
  });
  constructor() {
    this.league.reload();
  }
}
