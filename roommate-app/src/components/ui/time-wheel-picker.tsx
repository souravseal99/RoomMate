import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/utils/utils';

type Period = 'AM' | 'PM';

interface ParsedTime {
  hour: number; // 1..12
  minute: number; // 0..59
  period: Period;
}

const ITEM_HEIGHT = 40;
const VISIBLE_ITEMS = 5;
const WHEEL_PADDING = ((VISIBLE_ITEMS - 1) / 2) * ITEM_HEIGHT;

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const PERIODS: Period[] = ['AM', 'PM'];

function parseTimeString(value: string): ParsedTime {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) {
    return { hour: 8, minute: 0, period: 'PM' };
  }
  const rawHour = Number(match[1]);
  const rawMinute = Number(match[2]);
  const period: Period = match[3]?.toUpperCase() === 'AM' ? 'AM' : 'PM';
  const hour = rawHour >= 1 && rawHour <= 12 ? rawHour : rawHour % 12 || 12;
  const minute = Math.min(59, Math.max(0, rawMinute));
  return { hour, minute, period };
}

function formatTimeString(hour: number, minute: number, period: Period): string {
  return `${hour}:${String(minute).padStart(2, '0')} ${period}`;
}

interface WheelColumnProps<T extends string | number> {
  label: string;
  options: readonly T[];
  value: T;
  formatOption?: (option: T) => string;
  onChange: (value: T) => void;
}

function WheelColumn<T extends string | number>({
  label,
  options,
  value,
  formatOption = (v) => String(v),
  onChange,
}: Readonly<WheelColumnProps<T>>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<number | null>(null);
  const isProgrammaticRef = useRef(false);

  const selectedIndex = Math.max(0, options.indexOf(value));

  // Scroll wheel to current value on mount or external update (e.g., preset click)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      isProgrammaticRef.current = true;
      el.scrollTo({ top: targetTop, behavior: 'smooth' });
      window.setTimeout(() => {
        isProgrammaticRef.current = false;
      }, 180);
    }
  }, [selectedIndex]);

  const handleScroll = () => {
    if (isProgrammaticRef.current) return;
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      const el = scrollRef.current;
      if (!el) return;
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
      const clamped = Math.min(options.length - 1, Math.max(0, idx));
      const next = options[clamped];
      if (next !== value) {
        onChange(next);
      }
    }, 80);
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = options[Math.min(options.length - 1, selectedIndex + 1)];
      onChange(next);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = options[Math.max(0, selectedIndex - 1)];
      onChange(prev);
    }
  };

  return (
    <div className="flex flex-col items-center flex-1 min-w-0">
      <span className="sr-only">{label}</span>
      <div
        ref={scrollRef}
        role="listbox"
        aria-label={label}
        tabIndex={0}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        style={{
          height: ITEM_HEIGHT * VISIBLE_ITEMS,
          paddingTop: WHEEL_PADDING,
          paddingBottom: WHEEL_PADDING,
        }}
        className="w-full overflow-y-auto snap-y snap-mandatory no-scrollbar relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-lg"
      >
        {options.map((opt) => {
          const isSelected = opt === value;
          return (
            <button
              key={String(opt)}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => onChange(opt)}
              style={{ height: ITEM_HEIGHT }}
              className={cn(
                'w-full snap-center flex items-center justify-center font-mono tabular-nums transition-all cursor-pointer select-none',
                isSelected
                  ? 'text-lg font-extrabold text-primary scale-105'
                  : 'text-sm font-medium text-muted-foreground/70 hover:text-foreground'
              )}
            >
              {formatOption(opt)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface TimeWheelPickerProps {
  value: string;
  onChange: (value: string) => void;
  minuteStep?: number;
  presets?: readonly string[];
  className?: string;
}

export function TimeWheelPicker({
  value,
  onChange,
  minuteStep = 5,
  presets = ['7:30 PM', '8:00 PM', '8:30 PM'],
  className,
}: Readonly<TimeWheelPickerProps>) {
  const [open, setOpen] = useState(false);

  const minutes = useMemo(
    () => Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) => i * minuteStep),
    [minuteStep]
  );

  const parsed = useMemo(() => {
    const p = parseTimeString(value);
    const snappedMinute = minutes.reduce((prev, curr) =>
      Math.abs(curr - p.minute) < Math.abs(prev - p.minute) ? curr : prev
    );
    return { ...p, minute: snappedMinute };
  }, [value, minutes]);

  const update = (next: Partial<ParsedTime>) => {
    onChange(
      formatTimeString(
        next.hour ?? parsed.hour,
        next.minute ?? parsed.minute,
        next.period ?? parsed.period
      )
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-surface-container-low border border-border hover:border-primary/50 text-foreground font-mono font-bold text-xs tabular-nums flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35',
            className
          )}
        >
          <span className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
            <span>{value}</span>
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Change
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[260px] p-3.5 rounded-2xl bg-popover text-popover-foreground border border-border shadow-xl space-y-3"
      >
        {/* Quick Presets */}
        {presets.length > 0 && (
          <div className="grid grid-cols-3 gap-1.5">
            {presets.map((preset) => {
              const isActive = preset === value;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChange(preset)}
                  className={cn(
                    'py-1.5 px-1 rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'bg-surface-container-low border border-border text-muted-foreground hover:text-foreground hover:border-primary/40'
                  )}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        )}

        {/* 3-Column Android Alarm-Style Scroll Wheel */}
        <div className="relative flex items-center bg-surface-container-low rounded-xl border border-border overflow-hidden px-1">
          {/* Center selection highlight band */}
          <div
            aria-hidden="true"
            style={{ height: ITEM_HEIGHT }}
            className="pointer-events-none absolute inset-x-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-primary/10 border border-primary/25"
          />

          {/* Top & bottom fade masks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-surface-container-low to-transparent z-10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-surface-container-low to-transparent z-10"
          />

          <WheelColumn
            label="Hour"
            options={HOURS}
            value={parsed.hour}
            onChange={(hour) => update({ hour })}
          />
          <span className="font-mono font-extrabold text-primary text-lg select-none pb-0.5 z-20">
            :
          </span>
          <WheelColumn
            label="Minute"
            options={minutes}
            value={parsed.minute}
            formatOption={(m) => String(m).padStart(2, '0')}
            onChange={(minute) => update({ minute })}
          />
          <WheelColumn
            label="Period"
            options={PERIODS}
            value={parsed.period}
            onChange={(period) => update({ period })}
          />
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <span className="text-xs font-mono font-bold text-primary tabular-nums">{value}</span>
          <Button
            type="button"
            size="sm"
            onClick={() => setOpen(false)}
            className="h-8 px-4 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold cursor-pointer"
          >
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
