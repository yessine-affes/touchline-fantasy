import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../../../core/data/catalog.service';
import { LoadState } from '../../../../shared/components/load-state/load-state';
import { SquadService } from '../../../squad/services/squad.service';
import { BudgetSummary } from '../../../../shared/components/budget-summary/budget-summary';
import { PlayerCard } from '../../components/player-card/player-card';
import { PositionLabelPipe } from '../../../../shared/pipes/position-label.pipe';
@Component({
  selector: 'app-market',
  imports: [LoadState, RouterLink, BudgetSummary, PlayerCard, PositionLabelPipe],
  templateUrl: './market.html',
})
export class Market {
  readonly catalog = inject(CatalogService);
  readonly squad = inject(SquadService);
  readonly clubId = signal('');
  readonly query = signal('');
  readonly role = signal('');
  readonly order = signal('name');
  readonly visible = computed(() =>
    this.catalog
      .players()
      .filter(
        (p) =>
          (!this.clubId() || p.clubId === this.clubId()) &&
          (!this.role() || p.position === this.role()) &&
          p.name.toLocaleLowerCase().includes(this.query().trim().toLocaleLowerCase()),
      )
      .sort(
        (a, b) =>
          (this.order() === 'price-asc'
            ? a.priceTenths - b.priceTenths
            : this.order() === 'price-desc'
              ? b.priceTenths - a.priceTenths
              : 0) || a.name.localeCompare(b.name),
      ),
  );
  constructor() {
    this.catalog.load();
  }
  clubName(id: string) {
    return this.catalog.clubs().find((c) => c.id === id)?.name ?? id;
  }
  resetFilters() {
    this.clubId.set('');
    this.query.set('');
    this.role.set('');
    this.order.set('name');
  }
}
