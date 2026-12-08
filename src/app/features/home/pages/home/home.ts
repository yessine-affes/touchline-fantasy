import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../../../core/data/catalog.service';
import { LoadState } from '../../../../shared/components/load-state/load-state';
@Component({
  selector: 'app-home',
  imports: [RouterLink, LoadState],
  templateUrl: './home.html',
})
export class Home {
  readonly catalog = inject(CatalogService);
  readonly steps = [
    {
      number: '01 / IDENTITY',
      title: 'Wear your colours',
      description:
        'Choose the club you support. Your fantasy squad can include players from every club.',
    },
    {
      number: '02 / SELECTION',
      title: 'Build your eleven',
      description:
        'A €100m budget for starters and substitutes. Flexible formations. Up to four players from any one club.',
    },
    {
      number: '03 / THE ARMBAND',
      title: 'Back your captain',
      description:
        'One captain, double points. Follow three prepared gameweeks in a fictional mini-league.',
    },
  ];
  constructor() {
    this.catalog.load();
  }
}
