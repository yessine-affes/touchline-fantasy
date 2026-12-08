import { legalLineup } from '../../../../domain/fantasy/squad-rules';
import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Player, Position } from '../../../../core/models/models';
import { PositionLabelPipe } from '../../../../shared/pipes/position-label.pipe';
import { FantasyPlayerCard } from '../../../../shared/components/fantasy-player-card/fantasy-player-card';
import { PitchPlayer } from './pitch-player';
@Component({
  selector: 'app-squad-pitch',
  imports: [PitchPlayer, FantasyPlayerCard, PositionLabelPipe, RouterLink],
  template: `<p class="swap-help">
      {{
        locked()
          ? 'Your squad is locked.'
          : 'Drag a card onto another player in the row to reorder, or onto a substitute to change your XI. You can also select two cards. Save squad to keep changes.'
      }}
    </p>
    <p class="swap-feedback" aria-live="polite">{{ feedback() }}</p>
    @if (dragging()) {
      @if (active(); as player) {
        <div
          class="drag-label"
          aria-hidden="true"
          [style.left.px]="point().x"
          [style.top.px]="point().y"
        >
          <app-fantasy-player-card [player]="player" />
        </div>
      }
    }
    <section
      (keydown.escape)="clear()"
      class="pitch"
      [attr.aria-label]="'Your ' + formation() + ' formation'"
    >
      <div class="penalty top" aria-hidden="true"></div>
      <div class="penalty bottom" aria-hidden="true"></div>
      <div class="centre-circle" aria-hidden="true"></div>
      @for (row of rows(); track row.position) {
        <div
          class="pitch-row"
          [style.grid-template-columns]="'repeat(' + row.count + ', minmax(0, 1fr))'"
        >
          @for (player of slots(row.position, row.count); track $index) {
            @if (player) {
              <app-pitch-player
                [player]="player"
                [attr.data-player-id]="player.id"
                [class.swap-target]="canSwap(player)"
                [class.swap-over]="over() === player.id"
                [selected]="active()?.id === player.id"
                (start)="startDrag($event, player)"
                (move)="moveDrag($event)"
                (end)="endDrag($event)"
                (cancel)="cancelDrag()"
                (choose)="choose(player)"
                [disabled]="locked()"
                (remove)="remove.emit(player.id)"
              />
            } @else {
              <a
                routerLink="/fantasy/market"
                class="empty"
                [attr.aria-label]="'Find a ' + (row.position | positionLabel)"
                ><span>+</span><small>{{ row.position }}</small></a
              >
            }
          }
        </div>
      }
    </section>
    <section (keydown.escape)="clear()" class="bench" aria-label="Substitutes">
      <div class="bench-heading">
        <strong>THE BENCH · {{ bench().length }} / 4</strong
        ><span>Outfield order = substitution priority</span>
      </div>
      <div class="bench-row">
        @for (player of bench(); track player.id) {
          <div class="bench-slot">
            <app-pitch-player
              [player]="player"
              [disabled]="locked()"
              [attr.data-player-id]="player.id"
              [selected]="active()?.id === player.id"
              [class.swap-target]="canSwap(player)"
              [class.swap-over]="over() === player.id"
              (start)="startDrag($event, player)"
              (move)="moveDrag($event)"
              (end)="endDrag($event)"
              (cancel)="cancelDrag()"
              (choose)="choose(player)"
              (remove)="remove.emit(player.id)"
            />
            <small>{{
              player.position === 'GK' ? 'Reserve GK' : 'Priority ' + priority(player.id)
            }}</small>
            @if (players().length < 11) {
              <button class="promote" [disabled]="locked()" (click)="promote.emit(player.id)">
                Start player
              </button>
            }
          </div>
        }
        @for (slot of emptyBench(); track $index) {
          <a class="empty" routerLink="/fantasy/market" aria-label="Find a substitute"
            >+<small>SUB</small></a
          >
        }
      </div>
      <p>
        Unused substitutes score no points. Automatic substitutions cover players who play zero
        minutes, keeping a legal formation. Lineups lock when the season starts.
      </p>
    </section>`,
  styles: `
    .swap-help,
    .swap-feedback {
      font-size: 12px;
      line-height: 1.6;
      margin-bottom: 8px;
    }
    .swap-feedback {
      min-height: 20px;
      color: #e9d395;
    }
    .swap-target {
      border-radius: 12px;
      outline: 2px dashed #ffffff80;
      outline-offset: 4px;
    }
    .swap-over {
      outline: 3px solid #fff;
      background: #ffffff25;
    }
    .drag-label {
      position: fixed;
      z-index: 100;
      pointer-events: none;
      width: 105px;
      transform: translate(-50%, -60%) rotate(-5deg);
      opacity: 0.9;
      filter: drop-shadow(0 12px 10px #0008);
    }
    .penalty {
      position: absolute;
      left: 25%;
      width: 50%;
      height: 17%;
      border: 1px solid #b8d8b531;
      z-index: -1;
    }
    .penalty.top {
      top: 15px;
    }
    .penalty.bottom {
      bottom: 15px;
    }
    .bench {
      padding: 16px;
      border-top: 1px solid #ffffff20;
    }
    .bench-heading {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 10px;
      margin-bottom: 16px;
    }
    .bench-row {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
    }
    .bench-slot {
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
    }
    .bench-slot small,
    .bench p {
      font-size: 10px;
      color: #c3c8ce;
    }
    .bench p {
      margin-top: 16px;
      line-height: 1.6;
    }
    .promote {
      font-size: 10px;
      text-decoration: underline;
      padding: 5px;
    }
    .pitch {
      position: relative;
      isolation: isolate;
      border: 1px solid #92b98b55;
      border-radius: 0px;
      min-height: 650px;
      padding: 28px 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 12px;
      background: repeating-linear-gradient(0deg, #1c422b 0 80px, #234c31 80px 160px);
    }
    .pitch:before {
      content: '';
      position: absolute;
      inset: 15px;
      border: 1px solid #c5ed8940;
      z-index: -1;
    }
    .pitch:after {
      content: '';
      position: absolute;
      top: 50%;
      left: 15px;
      right: 15px;
      border-top: 1px solid #c5ed8940;
      z-index: -1;
    }
    .centre-circle {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      width: 120px;
      height: 120px;
      border: 1px solid #c5ed8940;
      border-radius: 50%;
      z-index: -1;
    }
    .pitch-row {
      display: grid;
      gap: 12px;
      justify-items: center;
      max-width: 100%;
      width: 100%;
      margin: auto;
    }
    .pitch-row:last-child {
      width: 27%;
      min-width: 90px;
    }
    .empty {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      gap: 8px;
      min-height: 112px;
      border: 1px dashed #c5ed8966;
      border-radius: 5px;
      background: #102b1b80;
      color: #d3e8c9;
    }
    .empty span {
      font-size: 25px;
    }
    .empty small {
      font-size: 10px;
    }
    @media (max-width: 600px) {
      .pitch {
        padding: 20px 10px;
        min-height: 600px;
      }
      .pitch-row {
        gap: 5px;
      }
    }
  `,
})
export class SquadPitch {
  readonly players = input.required<Player[]>();
  readonly bench = input<Player[]>([]);
  readonly formation = input('4-3-3');
  readonly promote = output<string>();
  readonly emptyBench = computed(() => Array(Math.max(0, 4 - this.bench().length)).fill(null));
  priority(id: string) {
    return (
      this.bench()
        .filter((p) => p.position !== 'GK')
        .findIndex((p) => p.id === id) + 1
    );
  }
  readonly locked = input(false);
  readonly remove = output<string>();
  readonly inspect = output<string>();
  readonly swap = output<[string, string]>();
  readonly active = signal<Player | null>(null);
  readonly over = signal<string | null>(null);
  readonly dragging = signal(false);
  readonly point = signal({ x: 0, y: 0 });
  readonly feedback = signal('');
  private pointer: { id: number; x: number; y: number; player: Player } | null = null;
  private suppressClick = false;

  startDrag(event: PointerEvent, player: Player) {
    if (this.locked() || !event.isPrimary || event.button !== 0) return;
    this.inspect.emit(player.id);
    this.suppressClick = false;
    this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, player };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }
  moveDrag(event: PointerEvent) {
    const pointer = this.pointer;
    if (!pointer || event.pointerId !== pointer.id || this.locked()) return;
    if (!this.dragging() && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < 8)
      return;
    this.dragging.set(true);
    this.active.set(pointer.player);
    this.point.set({ x: event.clientX, y: event.clientY });
    this.over.set(this.targetAt(event)?.id ?? null);
  }
  private targetAt(event: PointerEvent): Player | undefined {
    const id = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest('[data-player-id]')
      ?.getAttribute('data-player-id');
    return [...this.players(), ...this.bench()].find((player) => player.id === id);
  }
  endDrag(event: PointerEvent) {
    if (!this.pointer || this.pointer.id !== event.pointerId) return;
    if (this.dragging()) {
      this.suppressClick = true;
      const target = this.targetAt(event);
      if (target) this.finish(target);
      else {
        this.clear();
        this.feedback.set('Swap cancelled. Drop onto another player in the same position.');
      }
    }
    this.pointer = null;
    this.dragging.set(false);
    this.over.set(null);
  }
  cancelDrag() {
    if (this.dragging()) this.clear();
    this.pointer = null;
  }
  choose(player: Player) {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    if (this.locked()) return;
    this.inspect.emit(player.id);
    if (this.active()) this.finish(player);
    else {
      this.active.set(player);
      this.feedback.set(`Select a player to swap with ${player.name}. Escape cancels.`);
    }
  }
  canSwap(target: Player): boolean {
    const source = this.active();
    return !!source && source.id !== target.id && this.validSwap(source, target);
  }
  private validSwap(source: Player, target: Player): boolean {
    const sourceStarting = this.players().some((p) => p.id === source.id);
    const targetStarting = this.players().some((p) => p.id === target.id);
    if (sourceStarting === targetStarting)
      return !sourceStarting || source.position === target.position;
    const all = [...this.players(), ...this.bench()];
    const next = this.players().map((p) =>
      p.id === source.id ? target.id : p.id === target.id ? source.id : p.id,
    );
    if (next.length === 11) return legalLineup(next, all);
    return this.rows().every(
      (row) =>
        next.filter((id) => all.find((p) => p.id === id)?.position === row.position).length <=
        row.count,
    );
  }
  private finish(target: Player) {
    const source = this.active();
    this.clear();
    if (!source || this.locked() || source.id === target.id) return;
    if (!this.validSwap(source, target)) {
      this.feedback.set(
        'That swap would break the formation rules. Reorder starters in the same position or choose a valid substitute.',
      );
      return;
    }
    this.swap.emit([source.id, target.id]);
    this.feedback.set(`${source.name} and ${target.name} swapped. Save squad to keep this order.`);
  }
  clear() {
    this.active.set(null);
    this.over.set(null);
    this.dragging.set(false);
    this.pointer = null;
    this.feedback.set('');
  }
  readonly rows = computed(() => {
    const [defenders, midfielders, forwards] = this.formation().split('-').map(Number);
    return [
      { position: 'FWD' as Position, count: forwards },
      { position: 'MID' as Position, count: midfielders },
      { position: 'DEF' as Position, count: defenders },
      { position: 'GK' as Position, count: 1 },
    ];
  });
  slots(position: Position, count: number): (Player | null)[] {
    const players = this.players().filter((p) => p.position === position);
    return Array.from({ length: count }, (_, index) => players[index] ?? null);
  }
}
