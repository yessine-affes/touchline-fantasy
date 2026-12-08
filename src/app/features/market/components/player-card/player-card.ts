import { FantasyPlayerCard } from '../../../../shared/components/fantasy-player-card/fantasy-player-card';
import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Player } from '../../../../core/models/models';
import { PositionLabelPipe } from '../../../../shared/pipes/position-label.pipe';
@Component({
  selector: 'app-player-card',
  imports: [CurrencyPipe, PositionLabelPipe, FantasyPlayerCard],
  templateUrl: './player-card.html',
  styles: `
    .picked {
      border-color: var(--theme-accent);
      box-shadow: inset 0 3px var(--theme-accent);
    }
    button:disabled {
      cursor: not-allowed;
    }
  `,
})
export class PlayerCard {
  readonly player = input.required<Player>();
  readonly clubName = input.required<string>();
  readonly selected = input(false);
  readonly reason = input('');
  readonly toggle = output<void>();
  initials() {
    return this.player()
      .name.split(' ')
      .map((word) => word[0])
      .slice(0, 2)
      .join('');
  }
}
