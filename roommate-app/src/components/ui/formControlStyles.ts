/**
 * Single source of truth for theme-aware form control styling (DRY).
 * Composed by Input, Textarea, and SelectTrigger primitives.
 */
export const FORM_CONTROL_SURFACE =
  'bg-surface-container-low text-foreground border border-border caret-primary';

export const FORM_CONTROL_PLACEHOLDER = 'placeholder:text-muted-foreground/70';

export const FORM_CONTROL_FOCUS =
  'outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/35';

export const FORM_CONTROL_INVALID =
  'aria-invalid:border-destructive aria-invalid:ring-destructive/30';

export const FORM_CONTROL_DISABLED =
  'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';

export const formControlBaseClasses = [
  FORM_CONTROL_SURFACE,
  FORM_CONTROL_PLACEHOLDER,
  FORM_CONTROL_FOCUS,
  FORM_CONTROL_INVALID,
  FORM_CONTROL_DISABLED,
  'transition-[color,background-color,border-color,box-shadow]',
].join(' ');
