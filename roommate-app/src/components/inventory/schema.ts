import { z } from 'zod';
import { EXPENSE_SPLIT_MODES } from './config';

export const checkoutSchema = z
  .object({
    receiptTotal: z.coerce.number().positive('Enter a valid receipt total').finite(),
    receiptDescription: z
      .string()
      .trim()
      .min(1, 'Enter a description for this grocery expense')
      .max(200),
    splitMode: z.enum([
      EXPENSE_SPLIT_MODES.EQUAL,
      EXPENSE_SPLIT_MODES.CUSTOM,
    ] as const),
    selectedSplitMemberIds: z.array(z.string()),
  })
  .refine(
    (values) =>
      values.splitMode !== EXPENSE_SPLIT_MODES.CUSTOM ||
      values.selectedSplitMemberIds.length > 0,
    {
      message: 'Select at least one household member to split this expense',
      path: ['selectedSplitMemberIds'],
    }
  );

export type CheckoutFormInput = z.input<typeof checkoutSchema>;
export type CheckoutFormValues = z.output<typeof checkoutSchema>;
