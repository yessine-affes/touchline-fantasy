import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SquadService } from '../../services/squad.service';
import { LoadState } from '../../../../shared/components/load-state/load-state';
import { BudgetSummary } from '../../../../shared/components/budget-summary/budget-summary';
import { FantasyPlayerCard } from '../../../../shared/components/fantasy-player-card/fantasy-player-card';
import { PositionLabelPipe } from '../../../../shared/pipes/position-label.pipe';
import { SquadPitch } from '../../components/squad-pitch/squad-pitch';
@Component({
  selector: 'app-squad',
  styleUrl: './squad.css',
  imports: [RouterLink, LoadState, BudgetSummary, SquadPitch, FantasyPlayerCard, PositionLabelPipe],
  templateUrl: './squad.html',
})
export class Squad {
  readonly squad = inject(SquadService);
  readonly selectedId = signal<string | null>(null);
  readonly selected = computed(
    () => this.squad.selected().find((p) => p.id === this.selectedId()) ?? this.squad.selected()[0],
  );
  readonly club = computed(() =>
    this.squad.catalog.clubs().find((c) => c.id === this.squad.teams.team()?.favoriteClubId),
  );
  playerClub(id: string) {
    return this.squad.catalog.clubs().find((c) => c.id === id)?.name ?? '';
  }
  clubCount(id: string) {
    return this.squad.selected().filter((p) => p.clubId === id).length;
  }
  playerName(id: string) {
    return this.squad.catalog.players().find((p) => p.id === id)?.name ?? id;
  }
}
