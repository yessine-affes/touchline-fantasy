import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable } from '@angular/core';
import { CatalogService } from '../data/catalog.service';
import { FantasyTeamService } from '../data/fantasy-team.service';

@Injectable({ providedIn: 'root' })
export class ClubThemeService {
  private readonly catalog = inject(CatalogService);
  private readonly teams = inject(FantasyTeamService);
  private readonly document = inject(DOCUMENT);
  constructor() {
    this.catalog.load();
    effect(() => {
      const club = this.catalog.clubs().find((c) => c.id === this.teams.team()?.favoriteClubId);
      const primary = club?.colors[0].hex ?? '#c5ed89';
      const secondary = club?.colors[1].hex ?? '#c5ed89';
      const root = this.document.documentElement;
      root.dataset['clubTheme'] = club?.id ?? 'default';
      root.style.setProperty('--club-primary', primary);
      root.style.setProperty('--club-secondary', secondary);
      root.style.setProperty(
        '--button-ink',
        club && ['barcelona', 'inter', 'liverpool'].includes(club.id) ? '#ffffff' : '#172010',
      );
    });
  }
}
