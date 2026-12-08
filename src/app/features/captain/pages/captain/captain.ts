import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SquadService } from '../../../squad/services/squad.service';
import { CaptainPanel } from '../../components/captain-panel/captain-panel';
import { LoadState } from '../../../../shared/components/load-state/load-state';
import { Player } from '../../../../core/models/models';
import { squadComplete } from '../../../../domain/fantasy/squad-rules';

@Component({
  selector: 'app-captain',
  imports: [RouterLink, LoadState, CaptainPanel],
  templateUrl: './captain.html',
})
export class Captain {
  readonly squad = inject(SquadService);
  readonly active = signal('');
  readonly attempted = signal<string | null | undefined>(undefined);
  readonly message = signal('');
  readonly candidates = computed(() =>
    (this.squad.teams.team()?.playerIds ?? [])
      .map((id) => this.squad.catalog.players().find((p) => p.id === id))
      .filter((p): p is Player => !!p),
  );
  readonly complete = computed(() => {
    const rules = this.squad.catalog.rules();
    return (
      !!rules &&
      squadComplete(this.squad.teams.team()?.playerIds ?? [], this.squad.catalog.players(), rules)
    );
  });
  readonly captain = computed(() =>
    this.candidates().find((p) => p.id === this.squad.teams.team()?.captainId),
  );
  readonly nextWeek = computed(() =>
    this.squad.catalog
      .gameweeks()
      .find((gw) => gw.number === (this.squad.teams.team()?.lastRevealedGameweek ?? 0) + 1),
  );
  readonly canChoose = computed(
    () =>
      this.squad.ready() &&
      this.complete() &&
      !this.squad.dirty() &&
      !this.squad.locked() &&
      !this.squad.teams.saving(),
  );
  constructor() {
    if (!this.squad.teams.saving()) this.squad.teams.saveError.set('');
    effect(() => {
      const players = this.candidates();
      if (!players.some((p) => p.id === this.active()))
        this.active.set(this.captain()?.id ?? players[0]?.id ?? '');
    });
  }
  club(id: string) {
    return this.squad.catalog.clubs().find((c) => c.id === id);
  }
  fixture(player: Player) {
    return this.nextWeek()?.fixtures.find(
      (f) => f.homeClubId === player.clubId || f.awayClubId === player.clubId,
    );
  }
  opponent(player: Player) {
    const match = this.fixture(player);
    return match
      ? (this.club(match.homeClubId === player.clubId ? match.awayClubId : match.homeClubId)
          ?.name ?? '')
      : '';
  }
  scroll(element: HTMLElement, direction: number) {
    element.scrollBy({
      left: direction * 360,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  async save(id: string | null) {
    if (!this.canChoose()) return;
    this.attempted.set(id);
    this.message.set('');
    if (await this.squad.teams.saveCaptain(id)) {
      this.message.set(
        id
          ? 'Captain saved. Their gameweek points will count twice.'
          : 'Captain cleared. Choose a player before starting the season.',
      );
      this.attempted.set(undefined);
    }
  }
  retry() {
    const id = this.attempted();
    if (id !== undefined) void this.save(id);
  }
}
