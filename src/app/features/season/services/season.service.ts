import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { SquadService } from '../../squad/services/squad.service';
import { Performance } from '../../../core/models/models';
import {
  scorePerformance,
  validPerformances,
  scoringLineup,
} from '../../../domain/fantasy/scoring';
import { applyCaptainBonus } from '../../../domain/fantasy/captain-rules';

@Injectable({ providedIn: 'root' })
export class SeasonService {
  readonly squad = inject(SquadService);
  private readonly http = inject(HttpClient);
  readonly performances = signal<Performance[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly loaded = signal(false);
  readonly message = signal('');
  readonly weeks = computed(() =>
    [...this.squad.catalog.gameweeks()].sort((a, b) => a.number - b.number),
  );
  readonly revealed = computed(() => this.squad.teams.team()?.lastRevealedGameweek ?? 0);
  readonly next = computed(() => this.weeks().find((w) => w.number === this.revealed() + 1));
  readonly readyToStart = computed(
    () =>
      this.squad.ready() &&
      this.squad.complete() &&
      !this.squad.dirty() &&
      !!this.squad.teams.team()?.captainId &&
      this.squad.ids().includes(this.squad.teams.team()!.captainId!),
  );
  readonly historyValid = computed(
    () =>
      this.loaded() &&
      !this.error() &&
      this.weeks().length > 0 &&
      this.weeks()
        .filter((w) => w.number <= this.revealed())
        .every((w) => this.valid(w.id)),
  );
  readonly total = computed(() =>
    this.weeks()
      .filter((w) => w.number <= this.revealed())
      .reduce((sum, w) => sum + this.weekTotal(w.id), 0),
  );

  async load() {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      this.performances.set(
        await firstValueFrom(
          this.http.get<Performance[]>('/api/performances').pipe(timeout(10000)),
        ),
      );
      this.loaded.set(true);
    } catch {
      this.error.set('We could not load the performance facts. Try again.');
    } finally {
      this.loading.set(false);
    }
  }
  valid(id: string) {
    return validPerformances(
      this.performances(),
      [...(this.squad.teams.team()?.playerIds ?? []), ...(this.squad.teams.team()?.benchIds ?? [])],
      id,
    );
  }
  rows(id: string) {
    if (!this.loaded() || !this.valid(id)) return [];
    const team = this.squad.teams.team();
    return (
      team ? scoringLineup(team, this.squad.catalog.players(), this.performances(), id) : []
    ).flatMap((playerId) => {
      const player = this.squad.catalog.players().find((p) => p.id === playerId);
      const performance = this.performances().find(
        (p) => p.playerId === playerId && p.gameweekId === id,
      );
      if (!player || !performance) return [];
      const points = scorePerformance(player.position, performance);
      const captain = team?.captainId === playerId;
      return [
        {
          player,
          performance,
          points,
          captain,
          substitute: !team?.playerIds.includes(playerId),
          total: applyCaptainBonus(points.total, captain),
        },
      ];
    });
  }
  weekTotal(id: string) {
    return this.rows(id).reduce((sum, r) => sum + r.total, 0);
  }
  async start() {
    this.message.set('');
    if (!this.readyToStart() || this.squad.locked()) return;
    if (await this.squad.teams.advanceSeason(0))
      this.message.set('Season started. Your squad and captain are now locked.');
  }
  async reveal() {
    const next = this.next();
    if (
      !next ||
      !this.squad.ready() ||
      !this.squad.locked() ||
      this.squad.teams.saving() ||
      this.loading()
    )
      return;
    this.message.set('');
    if (!this.loaded()) await this.load();
    if (this.error()) return;
    if (!this.historyValid() || !this.valid(next.id)) {
      this.error.set(
        'Performance facts are missing, duplicated or invalid. No results were revealed. Reload the facts to retry.',
      );
      return;
    }
    if (await this.squad.teams.advanceSeason(next.number))
      this.message.set(next.label + ' revealed. Points saved in your season progress.');
  }
}
