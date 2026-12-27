import { Globe } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { UserPreferences } from '@/api/settingsApi';

const CURRENCY_OPTIONS = [
  { code: 'USD', label: 'USD ($) — US Dollar' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'GBP', label: 'GBP (£) — British Pound' },
  { code: 'INR', label: 'INR (₹) — Indian Rupee' },
  { code: 'CAD', label: 'CAD (C$) — Canadian Dollar' },
  { code: 'AUD', label: 'AUD (A$) — Australian Dollar' },
];

interface LocalizationSettingsCardProps {
  currency: UserPreferences['currency'];
  dateFormat: UserPreferences['dateFormat'];
  measurementUnit: UserPreferences['measurementUnit'];
  onUpdate: <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => void;
}

export function LocalizationSettingsCard({
  currency,
  dateFormat,
  measurementUnit,
  onUpdate,
}: Readonly<LocalizationSettingsCardProps>) {
  return (
    <Card className="rounded-3xl p-6 bg-card border-border shadow-xs gap-4">
      <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
        <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Globe className="w-4 h-4 stroke-[2.2]" />
        </span>
        <div>
          <h2 className="font-display font-bold text-base text-foreground">
            Financial Localization
          </h2>
          <p className="text-xs text-muted-foreground">Currency symbol and date formatting</p>
        </div>
      </div>

      <div className="space-y-4 pt-1 min-w-0">
        <div className="space-y-1.5 min-w-0">
          <Label className="text-xs font-bold text-foreground">Display Currency</Label>
          <Select value={currency} onValueChange={(val) => onUpdate('currency', val)}>
            <SelectTrigger className="w-full min-h-[44px] bg-surface-container border-border rounded-xl text-sm sm:text-xs cursor-pointer">
              <SelectValue placeholder="Select currency" />
            </SelectTrigger>
            <SelectContent
              position="popper"
              className="bg-popover text-popover-foreground border-border rounded-xl shadow-lg"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <SelectItem key={c.code} value={c.code} className="text-xs cursor-pointer">
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 min-w-0">
          <Label className="text-xs font-bold text-foreground">Date Format</Label>
          <Select value={dateFormat} onValueChange={(val) => onUpdate('dateFormat', val)}>
            <SelectTrigger className="w-full min-h-[44px] bg-surface-container border-border rounded-xl text-sm sm:text-xs cursor-pointer">
              <SelectValue placeholder="Select date format" />
            </SelectTrigger>
            <SelectContent
              position="popper"
              className="bg-popover text-popover-foreground border-border rounded-xl shadow-lg"
            >
              <SelectItem value="MM/DD/YYYY" className="text-xs cursor-pointer">
                MM/DD/YYYY (e.g. 11/18/2026)
              </SelectItem>
              <SelectItem value="DD/MM/YYYY" className="text-xs cursor-pointer">
                DD/MM/YYYY (e.g. 18/11/2026)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 min-w-0">
          <Label className="text-xs font-bold text-foreground">Pantry Units</Label>
          <Select value={measurementUnit} onValueChange={(val) => onUpdate('measurementUnit', val)}>
            <SelectTrigger className="w-full min-h-[44px] bg-surface-container border-border rounded-xl text-sm sm:text-xs cursor-pointer">
              <SelectValue placeholder="Select units" />
            </SelectTrigger>
            <SelectContent
              position="popper"
              className="bg-popover text-popover-foreground border-border rounded-xl shadow-lg"
            >
              <SelectItem value="Metric" className="text-xs cursor-pointer">
                Metric (kg, L, pack)
              </SelectItem>
              <SelectItem value="Imperial" className="text-xs cursor-pointer">
                Imperial (lbs, gal, oz)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </Card>
  );
}
