import { legalLineup } from '../../../../domain/fantasy/squad-rules';
import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Player, Position } from '../../../../core/models/models';
import { PositionLabelPipe } from '../../../../shared/pipes/position-label.pipe';
import { FantasyPlayerCard } from '../../../../shared/components/fantasy-player-card/fantasy-player-card';
@Component({
  selector: 'app-pitch-player',
  imports: [FantasyPlayerCard],
  template: `<button
      class="swap-card"
      type="button"
      [disabled]="disabled()"
      [attr.aria-label]="'Swap ' + player().name"
      [attr.aria-pressed]="selected()"
      (pointerdown)="start.emit($event)"
      (pointermove)="move.emit($event)"
      (pointerup)="end.emit($event)"
      (pointercancel)="cancel.emit()"
      (lostpointercapture)="cancel.emit()"
      (dragstart)="$event.preventDefault()"
      (click)="choose.emit()"
    >
      <app-fantasy-player-card [player]="player()" /></button
    ><button
      class="remove"
      [disabled]="disabled()"
      [attr.aria-label]="'Remove ' + player().name"
      (click)="remove.emit()"
    >
      Remove
    </button>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
      width: 100%;
      max-width: 102px;
      text-align: center;
    }
    .swap-card {
      display: block;
      width: 100%;
      padding: 0;
      border: 0;
      background: transparent;
      border-radius: 12px;
      touch-action: none;
      cursor: grab;
      user-select: none;
    }
    .swap-card:disabled {
      cursor: default;
      touch-action: auto;
    }
    .swap-card:focus-visible {
      outline: 3px solid white;
      outline-offset: 3px;
    }
    .swap-card[aria-pressed='true'] {
      outline: 3px solid #fff;
      outline-offset: 3px;
    }
    .swap-card app-fantasy-player-card {
      pointer-events: none;
    }
    .remove {
      font-size: 11px;
      padding: 7px 8px;
      color: #fff;
      text-decoration: underline;
      background: #101612cc;
      border-radius: 4px;
      margin-top: 5px;
      min-height: 28px;
    }
  `,
})
export class PitchPlayer {
  readonly player = input.required<Player>();
  readonly disabled = input(false);
  readonly remove = output<void>();
  readonly selected = input(false);
  readonly start = output<PointerEvent>();
  readonly move = output<PointerEvent>();
  readonly end = output<PointerEvent>();
  readonly cancel = output<void>();
  readonly choose = output<void>();
}
