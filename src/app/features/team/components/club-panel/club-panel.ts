import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Club } from '../../../../core/models/models';
import { ClubColours } from '../club-colours/club-colours';
@Component({
  selector: 'app-club-panel',
  imports: [ClubColours],
  host: { '[class.expanded]': 'active()', '[style.--club]': 'club().color' },
  templateUrl: './club-panel.html',
  styleUrl: './club-panel.css',
})
export class ClubPanel {
  readonly club = input.required<Club>();
  readonly active = input(false);
  readonly selected = input(false);
  readonly activate = output<void>();
  readonly choose = output<void>();
  readonly failed = signal(false);
  readonly playing = signal(false);
  private readonly clip = viewChild<ElementRef<HTMLVideoElement>>('clip');
  private readonly replay = signal(0);
  explore() {
    this.activate.emit();
    // Re-entering the same expanded panel should restart it too.
    this.replay.update((value) => value + 1);
  }
  constructor() {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reducedMotion = signal(motion.matches);
    const onMotionChange = (event: MediaQueryListEvent) => reducedMotion.set(event.matches);
    motion.addEventListener('change', onMotionChange);
    inject(DestroyRef).onDestroy(() => motion.removeEventListener('change', onMotionChange));
    effect((onCleanup) => {
      this.replay();
      const video = this.clip()?.nativeElement;
      if (!video) return;
      this.playing.set(false);
      video.pause();
      if (this.active() && !reducedMotion()) {
        video.muted = true;
        // Let the panel settle before decoding; quick passes never start a clip.
        const timer = setTimeout(() => {
          video.currentTime = 0;
          void video.play().catch(() => {
            this.playing.set(false);
          });
        }, 350);
        onCleanup(() => {
          clearTimeout(timer);
          video.pause();
        });
      }
    });
  }
}
