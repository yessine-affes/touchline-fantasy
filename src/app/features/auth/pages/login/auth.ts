import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { FocusInvalidDirective } from '../../../../shared/directives/focus-invalid.directive';
@Component({
  selector: 'app-auth',
  imports: [ReactiveFormsModule, FocusInvalidDirective],
  templateUrl: './auth.html',
})
export class AuthPage {
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  readonly mode = signal<'login' | 'register'>('login');
  readonly busy = signal(false);
  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8), Validators.maxLength(128)],
    }),
  });
  toggle() {
    this.mode.update((m) => (m === 'login' ? 'register' : 'login'));
    this.auth.error.set('');
  }
  async submit() {
    if (this.busy()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    const { email, password } = this.form.getRawValue();
    if (await this.auth.submit(this.mode(), email, password)) {
      this.form.controls.password.reset();
      localStorage.removeItem('touchline-fantasy:active-team');
      const next = this.route.snapshot.queryParamMap.get('next');
      window.location.assign(
        next &&
          /^\/fantasy\/(new|squad|market|dashboard|captain|gameweeks|leagues)(\?.*)?$/.test(next)
          ? next
          : '/fantasy/dashboard',
      );
    }
    this.busy.set(false);
  }
}
