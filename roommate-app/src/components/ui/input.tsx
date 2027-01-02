import * as React from 'react';
import { cn } from '@/utils/utils';
import { formControlBaseClasses } from '@/components/ui/formControlStyles';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'file:text-foreground selection:bg-primary selection:text-primary-foreground flex h-9 w-full min-w-0 rounded-md px-3 py-1 text-base shadow-xs file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium md:text-sm',
        formControlBaseClasses,
        className
      )}
      {...props}
    />
  );
}

export { Input };
