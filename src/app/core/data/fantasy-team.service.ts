import { AuthService } from '../auth/auth.service';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { FantasyTeam } from '../models/models';
import { CatalogService } from './catalog.service';
import { squadComplete, rosterError } from '../../domain/fantasy/squad-rules';

export type TeamIdentity = Pick<FantasyTeam, 'name' | 'managerName' | 'favoriteClubId'>;
const STORAGE_KEY = 'touchline-fantasy:active-team';

@Injectable({ providedIn: 'root' })
export class FantasyTeamService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogService);
  readonly team = signal<FantasyTeam | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly loadError = signal('');
  readonly saveError = signal('');
  readonly storageWarning = signal('');
  private id: string | null = null;

  constructor() {
    void this.restore();
  }

  async restore() {
    this.loading.set(true);
    this.loadError.set('');
    try {
      await this.auth.ready;
      if (this.auth.error()) throw new Error('Session unavailable');
      const team = this.auth.user()
        ? await firstValueFrom(
            this.http.get<FantasyTeam | null>('/api/account/team').pipe(timeout(10000)),
          )
        : null;
      this.id = team?.id ?? null;
      this.team.set(team);
    } catch {
      this.loadError.set(
        'We could not restore your team. Try again before creating or editing a team.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  private warnStorage() {
    this.storageWarning.set(
      'Browser storage is unavailable. Your team can be saved, but this browser may not remember it after reload.',
    );
  }

  private async fetch(id: string): Promise<FantasyTeam | null> {
    try {
      const team = await firstValueFrom(
        this.http
          .get<FantasyTeam>('/api/fantasyTeams/' + encodeURIComponent(id))
          .pipe(timeout(10000)),
      );
      if (team.isDemo) throw new Error('Demo opponents cannot be edited.');
      return team;
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) return null;
      throw error;
    }
  }

  async save(identity: TeamIdentity): Promise<boolean> {
    if (!this.auth.user() || this.saving() || this.loading() || this.loadError()) return false;
    this.saving.set(true);
    this.saveError.set('');
    // Keep the same ID on retry if the server saved but its response was lost.
    this.id ??= crypto.randomUUID();
    try {
      localStorage.setItem(STORAGE_KEY, this.id);
    } catch {
      this.warnStorage();
    }
    try {
      const existing = this.team() ?? (await this.fetch(this.id));
      const url = '/api/fantasyTeams';
      const saved = existing
        ? await firstValueFrom(
            this.http
              .patch<FantasyTeam>(url + '/' + encodeURIComponent(this.id), identity)
              .pipe(timeout(10000)),
          )
        : await firstValueFrom(
            this.http
              .post<FantasyTeam>(url, {
                id: this.id,
                ...identity,
                playerIds: [],
                captainId: null,
                seasonStarted: false,
                lastRevealedGameweek: 0,
                isDemo: false,
              } satisfies FantasyTeam)
              .pipe(timeout(10000)),
          );
      this.team.set(saved);
      return true;
    } catch {
      this.saveError.set(
        'Your team could not be saved. Your entries are still here. Please try again.',
      );
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  async saveCaptain(captainId: string | null): Promise<boolean> {
    const team = this.team();
    const rules = this.catalog.rules();
    if (
      !team ||
      !rules ||
      this.saving() ||
      this.loading() ||
      this.loadError() ||
      this.catalog.loading() ||
      this.catalog.error()
    )
      return false;
    this.saving.set(true);
    this.saveError.set('');
    try {
      const current = await this.fetch(team.id);
      if (!current) throw new Error('Team no longer exists');
      if (current.seasonStarted) {
        this.team.set(current);
        this.saveError.set('Your season has started. Captain changes are locked.');
        return false;
      }
      if (JSON.stringify(current.playerIds) !== JSON.stringify(team.playerIds)) {
        this.team.set(current);
        this.saveError.set(
          'Your saved squad has changed. Review your eleven before choosing a captain.',
        );
        return false;
      }
      if (
        !!rosterError(current.playerIds, current.benchIds ?? [], this.catalog.players(), rules) ||
        !squadComplete(current.playerIds, this.catalog.players(), rules) ||
        (captainId !== null && !current.playerIds.includes(captainId))
      ) {
        this.team.set(current);
        this.saveError.set('Choose a captain from a complete, valid saved eleven.');
        return false;
      }
      const saved = await firstValueFrom(
        this.http
          .patch<FantasyTeam>('/api/fantasyTeams/' + encodeURIComponent(team.id), { captainId })
          .pipe(timeout(10000)),
      );
      this.team.set(saved);
      return true;
    } catch {
      this.saveError.set(
        'Your captain could not be saved. Your previous selection is unchanged on this screen. Please retry.',
      );
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  /** Absolute progress makes a retry safe even when the previous response was lost. */
  async advanceSeason(target: number): Promise<boolean> {
    const team = this.team();
    const rules = this.catalog.rules();
    if (
      !team ||
      !rules ||
      this.saving() ||
      this.loading() ||
      this.loadError() ||
      this.catalog.error()
    )
      return false;
    this.saving.set(true);
    this.saveError.set('');
    try {
      const current = await this.fetch(team.id);
      if (!current) throw new Error('Missing team');
      if (
        JSON.stringify([current.playerIds, current.benchIds, current.captainId]) !==
        JSON.stringify([team.playerIds, team.benchIds, team.captainId])
      ) {
        this.team.set(current);
        this.saveError.set(
          'Your saved squad or captain has changed. Review them before continuing.',
        );
        return false;
      }
      if (
        !squadComplete(current.playerIds, this.catalog.players(), rules) ||
        !current.captainId ||
        !current.playerIds.includes(current.captainId)
      ) {
        this.team.set(current);
        this.saveError.set('Save a complete squad and choose its captain before starting.');
        return false;
      }
      if (
        !Number.isInteger(target) ||
        target < 0 ||
        target > rules.gameweekCount ||
        target > current.lastRevealedGameweek + 1 ||
        (target > 0 && !current.seasonStarted)
      )
        throw new Error('Invalid progress');
      if (current.seasonStarted && current.lastRevealedGameweek >= target) {
        this.team.set(current);
        return true;
      }
      const saved = await firstValueFrom(
        this.http
          .patch<FantasyTeam>('/api/fantasyTeams/' + encodeURIComponent(team.id), {
            seasonStarted: true,
            lastRevealedGameweek: target,
          })
          .pipe(timeout(10000)),
      );
      this.team.set(saved);
      return true;
    } catch {
      this.saveError.set(
        'Season progress could not be saved. Retry the same action; results will not be counted twice.',
      );
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  async saveSquad(
    playerIds: string[],
    benchIds: string[] = [],
    formation = '4-3-3',
  ): Promise<boolean> {
    const team = this.team();
    if (!team || this.saving() || this.loading() || this.loadError()) return false;
    const rules = this.catalog.rules();
    if (!rules || rosterError(playerIds, benchIds, this.catalog.players(), rules)) return false;
    this.saving.set(true);
    this.saveError.set('');
    try {
      const current = await this.fetch(team.id);
      if (!current) throw new Error('Team no longer exists');
      if (current.seasonStarted) {
        this.team.set(current);
        this.saveError.set('Your season has started. Squad changes are locked.');
        return false;
      }
      const saved = await firstValueFrom(
        this.http
          .patch<FantasyTeam>('/api/fantasyTeams/' + encodeURIComponent(team.id), {
            playerIds,
            benchIds,
            formation,
            captainId:
              current.captainId && playerIds.includes(current.captainId) ? current.captainId : null,
          })
          .pipe(timeout(10000)),
      );
      this.team.set(saved);
      return true;
    } catch {
      this.saveError.set(
        'Your squad could not be saved. Your draft is still here. Please try again.',
      );
      return false;
    } finally {
      this.saving.set(false);
    }
  }
}
