import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/utils/utils';

type CheckboxProps = Omit<React.ComponentProps<'input'>, 'type'>;

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, ...props }, ref) => {
    return (
      <span className="relative inline-flex items-center justify-center shrink-0">
        <input
          ref={ref}
          type="checkbox"
          data-slot="checkbox"
          className={cn(
            'peer h-4 w-4 appearance-none rounded border border-border bg-surface-container-low transition-colors cursor-pointer',
            'checked:bg-primary checked:border-primary',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 focus-visible:border-primary',
            'disabled:cursor-not-allowed disabled:opacity-50',
            className
          )}
          {...props}
        />
        <Check
          aria-hidden="true"
          className="pointer-events-none absolute h-3 w-3 text-primary-foreground opacity-0 transition-opacity peer-checked:opacity-100 stroke-[3]"
        />
      </span>
    );
  }
);
Checkbox.displayName = 'Checkbox';

export { Checkbox };
