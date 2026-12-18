export interface PaymentHandles {
  upiId?: string;
  paypalUsername?: string;
}

export interface PaymentLink {
  provider: 'UPI' | 'PayPal';
  href: string;
  label: string;
}

export function buildPaymentLinks(
  handles: PaymentHandles | undefined,
  amount: number,
  currency: string,
  recipientName: string
): PaymentLink[] {
  if (!handles || !Number.isFinite(amount) || amount <= 0) return [];

  const value = amount.toFixed(2);
  const code = currency.toUpperCase();
  const links: PaymentLink[] = [];

  const upiId = handles.upiId?.trim() || '';
  if (code === 'INR' && /^[\\w.-]{2,256}@[\\w.-]{2,64}$/.test(upiId)) {
    const params = new URLSearchParams({
      pa: upiId,
      pn: recipientName,
      am: value,
      cu: 'INR',
      tn: 'RoomMate Settlement',
    });
    links.push({ provider: 'UPI', href: `upi://pay?${params.toString()}`, label: 'Pay via UPI' });
  }

  const paypal = handles.paypalUsername?.trim().replace(/^@/, '') || '';
  if (/^[A-Za-z0-9._-]{1,50}$/.test(paypal)) {
    links.push({
      provider: 'PayPal',
      href: `https://paypal.me/${encodeURIComponent(paypal)}/${value}${code}`,
      label: `Pay via PayPal (${value} ${code})`,
    });
  }

  return links;
}
