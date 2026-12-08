import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { CatalogService } from '../../../core/data/catalog.service';
import { FantasyTeamService } from '../../../core/data/fantasy-team.service';
import { Player } from '../../../core/models/models';
import {
  POSITIONS,
  squadComplete,
  rosterError,
  ROSTER_LIMITS,
  FORMATIONS,
  legalLineup,
} from '../../../domain/fantasy/squad-rules';

@Injectable({ providedIn: 'root' })
export class SquadService {
  readonly catalog = inject(CatalogService);
  readonly teams = inject(FantasyTeamService);
  private readonly draftIds = signal<string[]>([]);
  readonly ids = this.draftIds.asReadonly();
  readonly benchIds = signal<string[]>([]);
  readonly allIds = computed(() => [...this.ids(), ...this.benchIds()]);
  readonly formation = signal('4-3-3');
  readonly formations = FORMATIONS;
  readonly limits = ROSTER_LIMITS;
  readonly lineupCounts = computed(() => {
    const [DEF, MID, FWD] = this.formation().split('-').map(Number);
    return { GK: 1, DEF, MID, FWD };
  });
  readonly starters = computed(() => this.selected().filter((p) => this.ids().includes(p.id)));
  readonly bench = computed(() => this.selected().filter((p) => this.benchIds().includes(p.id)));
  readonly message = signal('');
  readonly positions = POSITIONS;
  readonly selected = computed(() =>
    this.allIds()
      .map((id) => this.catalog.players().find((p) => p.id === id))
      .filter((player): player is Player => !!player),
  );
  readonly spent = computed(() => this.selected().reduce((sum, p) => sum + p.priceTenths, 0));
  readonly remaining = computed(() => (this.catalog.rules()?.budgetTenths ?? 0) - this.spent());
  readonly dirty = computed(
    () =>
      JSON.stringify([this.ids(), this.benchIds()]) !==
        JSON.stringify([this.teams.team()?.playerIds ?? [], this.teams.team()?.benchIds ?? []]) ||
      this.formation() !== this.savedFormation(),
  );
  readonly counts = computed(() =>
    Object.fromEntries(
      POSITIONS.map((pos) => [pos, this.selected().filter((p) => p.position === pos).length]),
    ),
  );
  readonly ready = computed(
    () =>
      !!this.teams.team() &&
      !!this.catalog.rules() &&
      !this.teams.loading() &&
      !this.teams.loadError() &&
      !this.catalog.loading() &&
      !this.catalog.error(),
  );
  readonly locked = computed(() => !!this.teams.team()?.seasonStarted);
  readonly error = computed(() => {
    const rules = this.catalog.rules();
    return rules ? rosterError(this.ids(), this.benchIds(), this.catalog.players(), rules) : '';
  });
  readonly complete = computed(() => {
    const rules = this.catalog.rules();
    return !!rules && !this.error() && squadComplete(this.ids(), this.catalog.players(), rules);
  });
  readonly unknownIds = computed(() =>
    this.allIds().filter((id) => !this.catalog.players().some((p) => p.id === id)),
  );
  private savedKey = '';

  constructor() {
    this.catalog.load();
    effect(() => {
      const team = this.teams.team();
      const key = JSON.stringify([team?.id, team?.playerIds, team?.benchIds, team?.formation]);
      // Editing the manager's name must not discard an unsaved squad draft.
      if (key !== this.savedKey) {
        this.savedKey = key;
        this.draftIds.set([...(team?.playerIds ?? [])]);
        this.benchIds.set([...(team?.benchIds ?? [])]);
        this.formation.set(this.savedFormation());
        this.syncFormation();
      }
    });
    const warnBeforeReload = (event: BeforeUnloadEvent) => {
      if (this.dirty()) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warnBeforeReload);
    inject(DestroyRef).onDestroy(() =>
      window.removeEventListener('beforeunload', warnBeforeReload),
    );
  }

  reason(player: Player): string {
    if (!this.teams.team()) return 'Create your team first.';
    if (!this.ready()) return 'Wait for your team and the player catalogue to load.';
    if (this.locked()) return 'Your season has started. Squad changes are locked.';
    if (this.teams.saving()) return 'Saving your team…';
    if (this.allIds().includes(player.id)) return '';
    const start =
      this.starters().filter((p) => p.position === player.position).length <
        this.lineupCounts()[player.position] && this.ids().length < 11;
    return rosterError(
      start ? [...this.ids(), player.id] : this.ids(),
      start ? this.benchIds() : [...this.benchIds(), player.id],
      this.catalog.players(),
      this.catalog.rules()!,
    );
  }
  add(player: Player) {
    const reason = this.reason(player);
    if (reason) {
      this.message.set(reason);
      return;
    }
    if (this.ids().includes(player.id)) return;
    if (
      this.starters().filter((p) => p.position === player.position).length <
        this.lineupCounts()[player.position] &&
      this.ids().length < 11
    )
      this.draftIds.update((ids) => [...ids, player.id]);
    else this.benchIds.update((ids) => [...ids, player.id]);
    this.message.set(`${player.name} added to your draft. Save to keep this change.`);
  }
  remove(id: string) {
    if (!this.ready() || this.locked() || this.teams.saving()) return;
    this.draftIds.update((ids) => ids.filter((value) => value !== id));
    this.benchIds.update((ids) => ids.filter((value) => value !== id));
    this.message.set('Player removed from your draft. Save to keep this change.');
  }
  swap(firstId: string, secondId: string) {
    if (!this.ready() || this.locked() || this.teams.saving() || firstId === secondId) return;
    const first = this.selected().find((player) => player.id === firstId);
    const second = this.selected().find((player) => player.id === secondId);
    if (!first || !second) return;
    const replace = (ids: string[]) =>
      ids.map((id) => (id === firstId ? secondId : id === secondId ? firstId : id));
    const next = replace(this.ids());
    if (this.ids().includes(firstId) !== this.ids().includes(secondId)) {
      if (
        next.length < 11 &&
        POSITIONS.some(
          (pos) =>
            next.filter((id) => this.catalog.players().find((p) => p.id === id)?.position === pos)
              .length > this.lineupCounts()[pos],
        )
      ) {
        this.message.set('Change formation first to make room for this position.');
        return;
      }
      if (next.length === 11 && !legalLineup(next, this.catalog.players())) {
        this.message.set('That substitution would break the formation rules.');
        return;
      }
    } else if (this.ids().includes(firstId) && first.position !== second.position) {
      this.message.set(
        'Swap starters within the same position, or use a substitute to change formation.',
      );
      return;
    }
    this.draftIds.set(next);
    this.benchIds.update(replace);
    this.syncFormation();
    this.message.set(`${first.name} and ${second.name} swapped. Save to keep this change.`);
  }
  private savedFormation() {
    const team = this.teams.team();
    const players = this.catalog.players();
    if (team && legalLineup(team.playerIds, players))
      return ['DEF', 'MID', 'FWD']
        .map(
          (pos) =>
            team.playerIds.filter((id) => players.find((p) => p.id === id)?.position === pos)
              .length,
        )
        .join('-');
    return FORMATIONS.includes(team?.formation ?? '') ? team!.formation! : '4-3-3';
  }
  private syncFormation() {
    const players = this.catalog.players();
    if (!legalLineup(this.ids(), players)) return;
    this.formation.set(
      ['DEF', 'MID', 'FWD']
        .map(
          (pos) =>
            this.ids().filter((id) => players.find((p) => p.id === id)?.position === pos).length,
        )
        .join('-'),
    );
  }
  changeFormation(value: string) {
    if (!FORMATIONS.includes(value) || this.locked() || this.teams.saving() || !this.ready())
      return;
    const [DEF, MID, FWD] = value.split('-').map(Number);
    const counts = { GK: 1, DEF, MID, FWD };
    const next: string[] = [];
    for (const position of POSITIONS) {
      const available = [...this.starters(), ...this.bench()].filter(
        (p) => p.position === position,
      );
      if (this.complete() && available.length < counts[position]) {
        this.message.set('Add a ' + position + ' from the market before using ' + value + '.');
        return;
      }
      next.push(...available.slice(0, counts[position]).map((p) => p.id));
    }
    const remaining = this.allIds().filter((id) => !next.includes(id));
    if (remaining.length > 4) {
      this.message.set('This formation would exceed the four-player bench limit.');
      return;
    }
    this.draftIds.set(next);
    this.benchIds.set(remaining);
    this.formation.set(value);
    this.message.set('Formation changed to ' + value + '. Save squad to keep your lineup.');
  }
  promote(id: string) {
    const player = this.bench().find((p) => p.id === id);
    if (!player || !this.ready() || this.locked() || this.teams.saving()) return;
    if (
      this.starters().filter((p) => p.position === player.position).length >=
      this.lineupCounts()[player.position]
    ) {
      this.message.set('Select a starter and then this substitute to swap.');
      return;
    }
    this.draftIds.update((ids) => [...ids, id]);
    this.benchIds.update((ids) => ids.filter((p) => p !== id));
    this.message.set(player.name + ' added to the starting XI. Save squad to keep this change.');
  }
  reset() {
    if (this.teams.saving()) return;
    this.draftIds.set([...(this.teams.team()?.playerIds ?? [])]);
    this.benchIds.set([...(this.teams.team()?.benchIds ?? [])]);
    this.formation.set(this.savedFormation());
    this.syncFormation();
    this.teams.saveError.set('');
    this.message.set('Restored your last saved squad.');
  }
  async save() {
    if (!this.ready() || this.locked() || this.teams.saving() || this.error() || !this.dirty())
      return;
    const ids = [...this.ids()];
    if (await this.teams.saveSquad(ids, [...this.benchIds()], this.formation())) {
      this.message.set(
        this.complete()
          ? 'Your complete eleven is saved.'
          : 'Squad draft saved. You can finish your eleven later.',
      );
    }
  }
}
