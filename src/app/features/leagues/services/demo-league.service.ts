import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { FantasyTeam } from '../../../core/models/models';
import { SeasonService } from '../../season/services/season.service';
import { squadComplete } from '../../../domain/fantasy/squad-rules';
import {
  scorePerformance,
  validPerformances,
  scoringLineup,
} from '../../../domain/fantasy/scoring';
import { applyCaptainBonus } from '../../../domain/fantasy/captain-rules';
import { rankTeams } from '../../../domain/fantasy/standings';

@Injectable({ providedIn: 'root' })
export class DemoLeagueService {
  readonly season = inject(SeasonService);
  private readonly http = inject(HttpClient);
  readonly opponents = signal<FantasyTeam[]>([]);
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly error = signal('');
  readonly completedWeeks = computed(() =>
    this.season.weeks().filter((w) => w.number <= this.season.revealed()),
  );
  readonly entrants = computed(() => {
    const team = this.season.squad.teams.team();
    return team ? [team, ...this.opponents().filter((t) => t.id !== team.id)] : [];
  });
  readonly dataError = computed(() => {
    if (
      !this.loaded() ||
      !this.season.loaded() ||
      !this.season.squad.ready() ||
      !this.season.revealed()
    )
      return '';
    const { players, rules } = this.season.squad.catalog;
    const entrants = this.entrants();
    if (
      new Set(entrants.map((t) => t.id)).size !== entrants.length ||
      entrants.some(
        (t) =>
          !squadComplete(t.playerIds, players(), rules()!) ||
          !t.captainId ||
          !t.playerIds.includes(t.captainId) ||
          this.completedWeeks().some(
            (w) =>
              !validPerformances(
                this.season.performances(),
                [...t.playerIds, ...(t.benchIds ?? [])],
                w.id,
              ),
          ),
      )
    ) {
      return 'Standings are unavailable because a squad or its performance facts are incomplete. Reload league data to retry.';
    }
    return '';
  });
  readonly ready = computed(
    () =>
      this.loaded() &&
      this.season.loaded() &&
      this.season.squad.ready() &&
      !this.loading() &&
      !this.error() &&
      !this.season.loading() &&
      !this.season.error() &&
      !this.dataError(),
  );
  readonly rows = computed(() => {
    if (!this.ready()) return [];
    const weeks = this.completedWeeks();
    return rankTeams(
      this.entrants().map((team) => {
        const scores = weeks.map((w) =>
          scoringLineup(
            team,
            this.season.squad.catalog.players(),
            this.season.performances(),
            w.id,
          ).reduce((sum, id) => {
            const player = this.season.squad.catalog.players().find((p) => p.id === id)!;
            const fact = this.season
              .performances()
              .find((p) => p.playerId === id && p.gameweekId === w.id)!;
            return (
              sum +
              applyCaptainBonus(
                scorePerformance(player.position, fact).total,
                id === team.captainId,
              )
            );
          }, 0),
        );
        return {
          id: team.id,
          name: team.name,
          managerName: team.managerName,
          isYou: team.id === this.season.squad.teams.team()?.id,
          total: scores.reduce((sum, points) => sum + points, 0),
          latest: scores.at(-1) ?? 0,
        };
      }),
    );
  });
  readonly yourRow = computed(() => this.rows().find((r) => r.isYou));
  async load() {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      const teams = await firstValueFrom(
        this.http.get<FantasyTeam[]>('/api/fantasyTeams?isDemo=true').pipe(timeout(10000)),
      );
      this.opponents.set(teams.filter((t) => t.isDemo));
      this.loaded.set(true);
    } catch {
      this.error.set('We could not load the demo opponents. Your team is safe. Try again.');
    } finally {
      this.loading.set(false);
    }
  }
  reload() {
    void this.load();
    void this.season.load();
  }
}
