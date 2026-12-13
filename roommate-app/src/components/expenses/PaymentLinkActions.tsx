import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildPaymentLinks } from '@/utils/paymentLinks';
import type { PaymentHandles } from '@/utils/paymentLinks';

interface PaymentLinkActionsProps {
  handles?: PaymentHandles;
  amount: number;
  currency: string;
  recipientName: string;
}

export function PaymentLinkActions({
  handles,
  amount,
  currency,
  recipientName,
}: PaymentLinkActionsProps) {
  const links = buildPaymentLinks(handles, amount, currency, recipientName);

  if (links.length === 0) return null;

  return (
    <section
      className="space-y-2 rounded-xl border border-border/60 bg-surface-container-low p-3"
      aria-label="Quick payment options"
    >
      <p className="text-xs font-semibold text-foreground">Pay outside RoomMate</p>
      <div className="flex flex-wrap gap-2">
        {links.map((link) => (
          <Button
            key={link.provider}
            asChild
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[40px] text-xs"
          >
            <a href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label}
              <ExternalLink className="ml-1.5 h-3 w-3" />
            </a>
          </Button>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">
        Opening a payment app does not record a payment. UPI, Venmo, and
        PayPal.Me prefill supported amounts; Revolut and Cash App open the
        recipient profile, so enter the amount in that app. Return here and
        record the settlement only after the transfer succeeds.
      </p>
    </section>
  );
}
