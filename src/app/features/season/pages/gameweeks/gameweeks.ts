import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeasonService } from '../../services/season.service';
import { LoadState } from '../../../../shared/components/load-state/load-state';
import { GameweekResults } from '../../components/gameweek-results/gameweek-results';

@Component({
  selector: 'app-gameweeks',
  imports: [RouterLink, DatePipe, LoadState, GameweekResults],
  templateUrl: './gameweeks.html',
})
export class Gameweeks {
  readonly season = inject(SeasonService);
  readonly squad = this.season.squad;
  readonly selected = signal(0);
  readonly selectedWeek = computed(() =>
    this.season.weeks().find((w) => w.number === (this.selected() || this.season.revealed() || 1)),
  );
  constructor() {
    if (!this.squad.teams.saving()) this.squad.teams.saveError.set('');
    this.season.message.set('');
    void this.season.load();
  }
  club(id: string) {
    return this.squad.catalog.clubs().find((c) => c.id === id)?.name ?? id;
  }
  async reveal() {
    await this.season.reveal();
    this.selected.set(this.season.revealed() || 1);
  }
}
