import { AuthService } from '../../core/auth/auth.service';
import { ClubThemeService } from '../../core/theme/club-theme.service';
import { afterNextRender, Component, ElementRef, inject, Injector, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
@Component({
  selector: 'app-fantasy-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './layout.html',
})
export class FantasyLayout {
  readonly auth = inject(AuthService);
  private readonly theme = inject(ClubThemeService);
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  private readonly injector = inject(Injector);
  private firstActivation = true;
  skipToContent(event: Event) {
    event.preventDefault();
    this.main()?.nativeElement.focus();
    this.main()?.nativeElement.scrollIntoView({ block: 'start' });
  }
  focusPage() {
    // Preserve normal initial page focus; announce the new content after internal navigation.
    if (this.firstActivation) {
      this.firstActivation = false;
      return;
    }
    afterNextRender(() => this.main()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }
}
