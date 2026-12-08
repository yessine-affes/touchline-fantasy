import { Component, ElementRef, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Club, Fixture, Player } from '../../../../core/models/models';
import { PositionLabelPipe } from '../../../../shared/pipes/position-label.pipe';
import { applyCaptainBonus } from '../../../../domain/fantasy/captain-rules';

@Component({
  selector: 'app-captain-panel',
  imports: [DatePipe, PositionLabelPipe],
  host: {
    '[class.expanded]': 'active()',
    '[class.captained]': 'captain()',
    '[style.--club]': 'club()?.color ?? "#677c5d"',
  },
  templateUrl: './captain-panel.html',
  styleUrl: './captain-panel.css',
})
export class CaptainPanel {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly player = input.required<Player>();
  readonly club = input<Club>();
  readonly fixture = input<Fixture>();
  readonly opponent = input('');
  readonly active = input(false);
  readonly captain = input(false);
  readonly disabled = input(false);
  readonly pending = input(false);
  readonly activate = output<void>();
  readonly choose = output<void>();
  readonly example = applyCaptainBonus(6, true);
  select() {
    this.host.nativeElement.scrollIntoView({
      block: 'nearest',
      inline: 'start',
      behavior: 'instant',
    });
    this.choose.emit();
  }
}
