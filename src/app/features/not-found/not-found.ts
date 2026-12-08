import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `<main class="shell py-24">
    <p class="eyebrow">404 / OUT OF PLAY</p>
    <h1 class="page-title">Page not found.</h1>
    <a routerLink="/fantasy" class="button mt-8">Back to Touchline →</a>
  </main>`,
})
export class NotFound {}
