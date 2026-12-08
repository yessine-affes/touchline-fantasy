import { ValidatorFn } from '@angular/forms';

/** Validate the value that will actually be persisted, after trimming. */
export const trimmedLength =
  (min: number, max: number): ValidatorFn =>
  (control) => {
    const length = String(control.value ?? '').trim().length;
    return length >= min && length <= max ? null : { trimmedLength: true };
  };
