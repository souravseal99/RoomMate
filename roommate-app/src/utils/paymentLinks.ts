export interface PaymentHandles {
  upiId?: string;
  venmoUsername?: string;
  revolutTag?: string;
  paypalUsername?: string;
  cashAppTag?: string;
}

export interface PaymentLink {
  provider: 'UPI' | 'Venmo' | 'Revolut' | 'PayPal' | 'Cash App';
  href: string;
  label: string;
}

const clean = (value?: string) => value?.trim().replace(/^[@$]/, '') || '';

export function buildPaymentLinks(
  handles: PaymentHandles | undefined,
  amount: number,
  currency: string,
  recipientName: string,
): PaymentLink[] {
  if (!handles || !Number.isFinite(amount) || amount <= 0) return [];

  const value = amount.toFixed(2);
  const code = currency.toUpperCase();
  const links: PaymentLink[] = [];

  const upiId = handles.upiId?.trim() || '';
  if (code === 'INR' && /^[\w.-]{2,256}@[\w.-]{2,64}$/.test(upiId)) {
    const params = new URLSearchParams({
      pa: upiId,
      pn: recipientName,
      am: value,
      cu: 'INR',
      tn: 'RoomMate Settlement',
    });
    links.push({
      provider: 'UPI',
      href: `upi://pay?${params.toString()}`,
      label: 'Pay via UPI',
    });
  }

  const venmo = clean(handles.venmoUsername);
  if (code === 'USD' && /^[A-Za-z0-9_-]{1,30}$/.test(venmo)) {
    const params = new URLSearchParams({
      txn: 'pay',
      recipients: venmo,
      amount: value,
      note: 'RoomMate Settlement',
    });
    links.push({
      provider: 'Venmo',
      href: `venmo://paycharge?${params.toString()}`,
      label: `Pay via Venmo ($${value})`,
    });
  }

  const revolut = clean(handles.revolutTag);
  if (/^[A-Za-z0-9_-]{2,30}$/.test(revolut)) {
    links.push({
      provider: 'Revolut',
      href: `https://revolut.me/${encodeURIComponent(revolut)}`,
      label: 'Pay via Revolut',
    });
  }

  const paypal = clean(handles.paypalUsername);
  if (/^[A-Za-z0-9._-]{1,50}$/.test(paypal)) {
    links.push({
      provider: 'PayPal',
      href: `https://paypal.me/${encodeURIComponent(paypal)}/${value}${code}`,
      label: `Pay via PayPal (${value})`,
    });
  }

  const cashApp =
    handles.cashAppTag?.trim().replace(/^\$/, '').replace(/^@/, '') || '';
  if (code === 'USD' && /^[A-Za-z0-9_]{1,20}$/.test(cashApp)) {
    links.push({
      provider: 'Cash App',
      href: `https://cash.app/$${encodeURIComponent(cashApp)}/${value}`,
      label: `Pay via Cash App ($${value})`,
    });
  }

  return links;
}
