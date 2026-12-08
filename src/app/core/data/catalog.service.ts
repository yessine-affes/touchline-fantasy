import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin, timeout } from 'rxjs';
import { Club, GameRules, Gameweek, Player } from '../models/models';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  readonly clubs = signal<Club[]>([]);
  readonly competitionClubs = computed(() => this.clubs().filter((c) => c.inCompetition));
  readonly players = signal<Player[]>([]);
  readonly gameweeks = signal<Gameweek[]>([]);
  readonly rules = signal<GameRules | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  private loaded = false;

  load() {
    if (this.loaded || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      clubs: this.http.get<Club[]>('/api/clubs'),
      players: this.http.get<Player[]>('/api/players'),
      gameweeks: this.http.get<Gameweek[]>('/api/gameweeks'),
      rules: this.http.get<GameRules>('/api/rules'),
    })
      .pipe(timeout(10000))
      .subscribe({
        next: (data) => {
          this.clubs.set(data.clubs);
          this.players.set(data.players);
          this.gameweeks.set(data.gameweeks);
          this.rules.set(data.rules);
          this.loaded = true;
          this.loading.set(false);
        },
        error: () => {
          this.error.set('We could not load the competition. Please try again.');
          this.loading.set(false);
        },
      });
  }
}
