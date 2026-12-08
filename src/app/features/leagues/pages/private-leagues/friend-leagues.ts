import { PrivateLeagueService, League, LeagueDetail } from '../../services/private-league.service';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FantasyTeamService } from '../../../../core/data/fantasy-team.service';
import { FocusInvalidDirective } from '../../../../shared/directives/focus-invalid.directive';
@Component({
  selector: 'app-friend-leagues',
  imports: [ReactiveFormsModule, RouterLink, FocusInvalidDirective],
  templateUrl: './friend-leagues.html',
})
export class FriendLeagues {
  readonly teams = inject(FantasyTeamService);
  private readonly api = inject(PrivateLeagueService);
  private readonly route = inject(ActivatedRoute);
  readonly leagues = signal<League[]>([]);
  readonly detail = signal<LeagueDetail | null>(null);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly createForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), Validators.maxLength(40)],
    }),
  });
  readonly joinForm = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Fa-f0-9]{12}$/)],
    }),
  });
  constructor() {
    this.joinForm.controls.code.setValue(this.route.snapshot.queryParamMap.get('code') ?? '');
    void this.load();
  }
  private failure(error: any) {
    this.error.set(error.error?.message ?? 'Could not reach the league service. Please retry.');
  }
  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      const rows = await this.api.list();
      this.leagues.set(rows);
      const id = this.detail()?.id ?? rows[0]?.id;
      if (id) await this.select(id);
      else this.detail.set(null);
    } catch (e) {
      this.failure(e);
    } finally {
      this.loading.set(false);
    }
  }
  async select(id: string) {
    this.busy.set(true);
    this.error.set('');
    try {
      this.detail.set(await this.api.detail(id));
    } catch (e) {
      this.detail.set(null);
      this.failure(e);
    } finally {
      this.busy.set(false);
    }
  }
  async create() {
    this.createForm.controls.name.setValue(this.createForm.controls.name.value.trim());
    this.createForm.markAllAsTouched();
    if (this.createForm.invalid || this.busy()) return;
    await this.action(
      '/api/leagues',
      { name: this.createForm.controls.name.value },
      'League created. Share the invite code with friends.',
    );
  }
  async join() {
    this.joinForm.controls.code.setValue(this.joinForm.controls.code.value.trim());
    this.joinForm.markAllAsTouched();
    if (this.joinForm.invalid || this.busy()) return;
    await this.action(
      '/api/leagues/join',
      { code: this.joinForm.controls.code.value },
      'You joined the league.',
    );
  }
  private async action(url: string, body: unknown, message: string) {
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try {
      const league = await this.api.submit(url, body);
      await this.load();
      await this.select(league.id);
      this.message.set(message);
    } catch (e) {
      this.failure(e);
    } finally {
      this.busy.set(false);
    }
  }
  async advance(league: League) {
    if (this.busy()) return;
    await this.action(
      '/api/leagues/' + league.id + '/advance',
      { gameweek: league.gameweek + 1 },
      'Gameweek revealed for every member.',
    );
    await this.teams.restore();
  }
  async copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      this.message.set('Invite code copied. Share it with your friends.');
    } catch {
      this.message.set('Select the visible invite code and copy it manually.');
    }
  }
}
