import { afterNextRender, Directive, ElementRef, inject, Injector } from '@angular/core';

/** Focus the first visible validation error after the form renders its messages. */
@Directive({
  selector: 'form[appFocusInvalid]',
  host: { '(submit)': 'focusInvalid()' },
})
export class FocusInvalidDirective {
  private readonly element = inject<ElementRef<HTMLFormElement>>(ElementRef);
  private readonly injector = inject(Injector);

  focusInvalid() {
    afterNextRender(
      () => {
        const invalid =
          this.element.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]');
        if (!invalid) return;
        const target = invalid.matches('input, select, textarea, button, [tabindex]')
          ? invalid
          : invalid.querySelector<HTMLElement>(
              'button:not(:disabled), input:not(:disabled), [tabindex="0"]',
            );
        target?.focus();
      },
      { injector: this.injector },
    );
  }
}
