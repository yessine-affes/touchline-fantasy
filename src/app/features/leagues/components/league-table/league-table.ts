import { Component, inject } from '@angular/core';
import { DemoLeagueService } from '../../services/demo-league.service';
import { LoadState } from '../../../../shared/components/load-state/load-state';

@Component({
  selector: 'app-league-table',
  imports: [LoadState],
  templateUrl: './league-table.html',
})
export class LeagueTable {
  readonly league = inject(DemoLeagueService);
}
