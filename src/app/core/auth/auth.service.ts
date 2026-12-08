import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
export interface Account {
  id: string;
  email: string;
}
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly user = signal<Account | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly ready = this.restore();
  async restore() {
    this.loading.set(true);
    this.error.set('');
    try {
      this.user.set(
        (
          await firstValueFrom(
            this.http.get<{ user: Account | null }>('/api/auth/session').pipe(timeout(10000)),
          )
        ).user,
      );
    } catch {
      this.error.set('Could not check your session. Refresh to retry.');
    } finally {
      this.loading.set(false);
    }
  }
  async submit(mode: 'login' | 'register', email: string, password: string) {
    this.error.set('');
    try {
      const result = await firstValueFrom(
        this.http
          .post<{ user: Account }>('/api/auth/' + mode, { email, password })
          .pipe(timeout(15000)),
      );
      this.user.set(result.user);
      return true;
    } catch (error: any) {
      this.error.set(error.error?.message ?? 'Unable to sign in. Please try again.');
      return false;
    }
  }
  async logout() {
    try {
      await firstValueFrom(this.http.post('/api/auth/logout', {}).pipe(timeout(10000)));
      localStorage.removeItem('touchline-fantasy:active-team');
      this.user.set(null);
      window.location.assign('/fantasy/login');
    } catch {
      this.error.set('Sign out failed. Please try again.');
    }
  }
}
