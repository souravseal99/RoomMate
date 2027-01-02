import api from '@/api/axios';
import { ledgerRangeSuffix, type LedgerDateRange } from '@/utils/ledgerDateRange';

export interface UserPreferences {
  paymentHandles?: {
    upiId?: string;
    paypalUsername?: string;
  };
  theme: string;
  currency: string;
  dateFormat: string;
  measurementUnit: string;
  notifications: {
    choreAssigned: boolean;
    choreDue: boolean;
    expenseAdded: boolean;
    settlementConfirmed: boolean;
    lowStockAlerts: boolean;
    frequency: 'instant' | 'daily' | 'muted';
  };
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'bento-terracotta',
  paymentHandles: {},
  currency: 'USD',
  dateFormat: 'MM/DD/YYYY',
  measurementUnit: 'Metric',
  notifications: {
    choreAssigned: true,
    choreDue: true,
    expenseAdded: true,
    settlementConfirmed: true,
    lowStockAlerts: true,
    frequency: 'instant',
  },
};

export const getSavedPreferences = (): UserPreferences => {
  try {
    const raw = localStorage.getItem('roommate_notification_prefs');
    const currency = localStorage.getItem('roommate_currency') || 'USD';
    const dateFormat = localStorage.getItem('roommate_date_format') || 'MM/DD/YYYY';
    const measurementUnit = localStorage.getItem('roommate_measurement_unit') || 'Metric';
    const theme = localStorage.getItem('roommate_theme') || 'bento-terracotta';

    const notifications = raw ? JSON.parse(raw) : DEFAULT_PREFERENCES.notifications;

    return {
      theme,
      currency,
      dateFormat,
      measurementUnit,
      notifications,
      paymentHandles: JSON.parse(localStorage.getItem('roommate_payment_handles') || '{}'),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
};

export const savePreferencesLocally = (prefs: UserPreferences) => {
  localStorage.setItem('roommate_theme', prefs.theme);
  localStorage.setItem('roommate_currency', prefs.currency);
  localStorage.setItem('roommate_date_format', prefs.dateFormat);
  localStorage.setItem('roommate_measurement_unit', prefs.measurementUnit);
  localStorage.setItem('roommate_notification_prefs', JSON.stringify(prefs.notifications));
  localStorage.setItem('roommate_payment_handles', JSON.stringify(prefs.paymentHandles || {}));
};

export const exportHouseholdLedger = async (
  householdId: string,
  format: 'csv' | 'json',
  householdName = 'Household',
  range: LedgerDateRange = {}
) => {
  const params = { format, ...range };
  const endpoint = `/household/export/${householdId}`;
  let blob: Blob;
  if (format === 'csv') {
    // The shared Api wrapper returns the response body, not AxiosResponse.
    blob = await api.get<Blob>(endpoint, { params, responseType: 'blob' });
    if (!(blob instanceof Blob)) throw new Error('Invalid CSV export response');
  } else {
    const response = await api.get<{ data: unknown }>(endpoint, { params });
    if (!response?.data) throw new Error('Invalid JSON export response');
    blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
  }

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const sanitizedName = householdName.toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
  link.download = `ledger-${sanitizedName}-${new Date().toISOString().slice(0, 10)}${ledgerRangeSuffix(range)}.${format}`;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.URL.revokeObjectURL(url);
  }
};

export const checkHealthLatency = async (): Promise<{ status: string; latencyMs: number }> => {
  const start = performance.now();
  try {
    const res = await api.get('/health');
    const end = performance.now();
    return {
      status: res.data.status || 'healthy',
      latencyMs: Math.round(end - start),
    };
  } catch {
    const end = performance.now();
    return {
      status: 'unhealthy',
      latencyMs: Math.round(end - start),
    };
  }
};
