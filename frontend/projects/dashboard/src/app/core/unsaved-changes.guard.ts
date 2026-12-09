import { CanDeactivateFn } from '@angular/router';

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/** The property editor is a 30-field form; losing it to a stray click is unacceptable. */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) =>
  !component.hasUnsavedChanges() || confirm('فيه تعديلات مش محفوظة. تخرج وتضيعها؟');
