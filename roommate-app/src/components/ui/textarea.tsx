import * as React from 'react';
import { cn } from '@/utils/utils';
import { formControlBaseClasses } from '@/components/ui/formControlStyles';

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        data-slot="textarea"
        className={cn(
          'flex min-h-[80px] w-full rounded-md px-3 py-2 text-sm shadow-xs',
          formControlBaseClasses,
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
