import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CatalogService } from '../../../../core/data/catalog.service';
import { ClubPanel } from '../../components/club-panel/club-panel';
import { LoadState } from '../../../../shared/components/load-state/load-state';
import { FantasyTeamService } from '../../../../core/data/fantasy-team.service';
import { trimmedLength } from '../../../../shared/validators/identity.validators';
import { ClubColours } from '../../components/club-colours/club-colours';
import { FocusInvalidDirective } from '../../../../shared/directives/focus-invalid.directive';

@Component({
  selector: 'app-onboarding',
  imports: [ClubPanel, ClubColours, LoadState, ReactiveFormsModule, FocusInvalidDirective],
  templateUrl: './onboarding.html',
})
export class Onboarding {
  readonly catalog = inject(CatalogService);
  readonly teams = inject(FantasyTeamService);
  private readonly router = inject(Router);
  readonly active = signal('madrid');
  readonly selected = signal('');
  readonly favorite = computed(() => this.catalog.clubs().find((c) => c.id === this.selected()));
  readonly form = new FormGroup({
    managerName: new FormControl('', { nonNullable: true, validators: [trimmedLength(2, 30)] }),
    name: new FormControl('', { nonNullable: true, validators: [trimmedLength(3, 30)] }),
    favoriteClubId: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        (control) =>
          this.catalog.clubs().some((c) => c.id === control.value) ? null : { unknownClub: true },
      ],
    }),
  });
  constructor() {
    this.catalog.load();
    effect(() => {
      const team = this.teams.team();
      if (team) {
        this.form.patchValue({
          managerName: team.managerName,
          name: team.name,
          favoriteClubId: team.favoriteClubId,
        });
        this.selected.set(team.favoriteClubId);
        this.active.set(team.favoriteClubId);
      }
    });
    effect(() => {
      this.catalog.clubs();
      this.form.controls.favoriteClubId.updateValueAndValidity();
    });
  }
  choose(id: string) {
    if (this.teams.saving()) return;
    this.active.set(id);
    this.selected.set(id);
    this.form.controls.favoriteClubId.setValue(id);
    this.form.controls.favoriteClubId.markAsTouched();
  }
  async submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.catalog.loading() || this.catalog.error()) return;
    const values = this.form.getRawValue();
    if (
      await this.teams.save({
        ...values,
        managerName: values.managerName.trim(),
        name: values.name.trim(),
      })
    ) {
      await this.router.navigate(['/fantasy/dashboard']);
    }
  }
}
