import { Component, computed, inject, input, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Player } from '../../../core/models/models';
import { CatalogService } from '../../../core/data/catalog.service';
import { PORTRAIT_FRAMING } from './portrait-framing';

@Component({
  selector: 'app-fantasy-player-card',
  imports: [CurrencyPipe],
  host: {
    '[style.--kit-primary]': 'club()?.colors?.[0]?.hex',
    '[style.--kit-secondary]': 'club()?.colors?.[1]?.hex',
  },
  templateUrl: './fantasy-player-card.html',
  styleUrl: './fantasy-player-card.css',
})
export class FantasyPlayerCard {
  readonly player = input.required<Player>();
  readonly failed = signal<string | null>(null);
  readonly framing = computed(
    () => PORTRAIT_FRAMING[this.player().id] ?? { width: 78, left: 25, top: 2 },
  );
  private readonly catalog = inject(CatalogService);
  readonly club = computed(() => this.catalog.clubs().find((c) => c.id === this.player().clubId));
  readonly initials = computed(() =>
    this.player()
      .name.split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join(''),
  );
}
