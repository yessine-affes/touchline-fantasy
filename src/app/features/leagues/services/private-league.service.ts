import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
export interface League {
  id: string;
  name: string;
  code: string;
  isOwner: boolean;
  memberCount: number;
  gameweek: number;
}
export interface LeagueDetail extends League {
  rows: {
    id: string;
    name: string;
    managerName: string;
    rank: number;
    total: number;
    latest: number;
    isYou: boolean;
    ready: boolean;
  }[];
}
@Injectable({ providedIn: 'root' })
export class PrivateLeagueService {
  private readonly http = inject(HttpClient);
  list() {
    return firstValueFrom(this.http.get<League[]>('/api/leagues').pipe(timeout(10000)));
  }
  detail(id: string) {
    return firstValueFrom(
      this.http.get<LeagueDetail>('/api/leagues/' + encodeURIComponent(id)).pipe(timeout(10000)),
    );
  }
  submit(url: string, body: unknown) {
    return firstValueFrom(this.http.post<League>(url, body).pipe(timeout(10000)));
  }
}
