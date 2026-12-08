import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../../../core/data/catalog.service';
import { FantasyTeamService } from '../../../../core/data/fantasy-team.service';
import { LoadState } from '../../../../shared/components/load-state/load-state';
import { ClubColours } from '../../../team/components/club-colours/club-colours';
import { SeasonSummary } from '../../components/season-summary/season-summary';
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, LoadState, ClubColours, SeasonSummary],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  readonly teams = inject(FantasyTeamService);
  readonly catalog = inject(CatalogService);
  readonly captain = computed(() =>
    this.catalog.players().find((p) => p.id === this.teams.team()?.captainId),
  );
  readonly club = computed(() =>
    this.catalog.clubs().find((c) => c.id === this.teams.team()?.favoriteClubId),
  );
  constructor() {
    this.catalog.load();
  }
}
