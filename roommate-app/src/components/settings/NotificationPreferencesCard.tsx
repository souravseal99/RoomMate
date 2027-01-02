import { Bell } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { UserPreferences } from '@/api/settingsApi';

type NotificationKey =
  'choreAssigned' | 'choreDue' | 'expenseAdded' | 'settlementConfirmed' | 'lowStockAlerts';

const NOTIFICATION_OPTIONS: Array<{
  key: NotificationKey;
  label: string;
  description: string;
}> = [
  {
    key: 'choreAssigned',
    label: 'Chore Assignment Alerts',
    description: 'Get notified when a roommate assigns you a chore or swaps duties',
  },
  {
    key: 'choreDue',
    label: 'Due Date Reminders',
    description: 'Gentle nudge 24 hours and 2 hours before your chore is due',
  },
  {
    key: 'expenseAdded',
    label: 'New Shared Expense Alerts',
    description: 'Instant alert whenever a flatmate logs an expense with your owed split',
  },
  {
    key: 'settlementConfirmed',
    label: 'Settlement Confirmations',
    description: 'Notify you immediately when someone records a balance payment',
  },
  {
    key: 'lowStockAlerts',
    label: 'Low Stock & Pantry Warnings',
    description: 'Alert when pantry items drop below their minimum restock threshold',
  },
];

interface NotificationPreferencesCardProps {
  notifications: UserPreferences['notifications'];
  onToggle: (key: NotificationKey) => void;
}

export function NotificationPreferencesCard({
  notifications,
  onToggle,
}: Readonly<NotificationPreferencesCardProps>) {
  return (
    <Card className="rounded-xl p-5 sm:p-6 bg-card border-border shadow-none gap-4">
      <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
        <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Bell className="w-4 h-4 stroke-[2.2]" />
        </span>
        <div>
          <h2 className="font-display font-bold text-base text-foreground">
            Notification Channels &amp; Alerts
          </h2>
          <p className="text-xs text-muted-foreground">
            Control which flatmate activities trigger alerts
          </p>
        </div>
      </div>

      <div className="space-y-4 pt-1">
        {NOTIFICATION_OPTIONS.map((item, idx) => (
          <div
            key={item.key}
            className={`flex items-center justify-between gap-3 ${
              idx > 0 ? 'border-t border-border/40 pt-3' : ''
            }`}
          >
            <div className="space-y-0.5">
              <Label className="text-xs font-bold text-foreground">{item.label}</Label>
              <p className="text-xs text-muted-foreground">{item.description}</p>
            </div>
            <Switch checked={notifications[item.key]} onCheckedChange={() => onToggle(item.key)} />
          </div>
        ))}
      </div>
    </Card>
  );
}
