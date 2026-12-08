import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { SquadService } from '../../../features/squad/services/squad.service';
import { PositionLabelPipe } from '../../pipes/position-label.pipe';
@Component({
  selector: 'app-budget-summary',
  imports: [CurrencyPipe, PositionLabelPipe],
  templateUrl: './budget-summary.html',
})
export class BudgetSummary {
  readonly squad = inject(SquadService);
}
