import { Component, computed, inject, input } from '@angular/core';
import { SeasonService } from '../../services/season.service';
import { PositionLabelPipe } from '../../../../shared/pipes/position-label.pipe';

@Component({
  selector: 'app-gameweek-results',
  imports: [PositionLabelPipe],
  templateUrl: './gameweek-results.html',
})
export class GameweekResults {
  readonly weekId = input.required<string>();
  private readonly season = inject(SeasonService);
  readonly rows = computed(() => this.season.rows(this.weekId()));
}
