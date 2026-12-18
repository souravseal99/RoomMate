import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildPaymentLinks } from '@/services/payment/paymentLinkService';
import type { PaymentHandles } from '@/services/payment/paymentLinkService';

const PAYMENT_LINK_NOTICE =
  'Payment links open the selected provider only. Return here after paying and explicitly confirm the transfer to update the RoomMate ledger.';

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
      <p className="text-[11px] text-muted-foreground">{PAYMENT_LINK_NOTICE}</p>
    </section>
  );
}
