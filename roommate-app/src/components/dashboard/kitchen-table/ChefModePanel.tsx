import { Check, Loader2, Minus, Plus, Radio } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TimeWheelPicker } from '@/components/ui/time-wheel-picker';
import type { KitchenTableMeal, KitchenTableRsvp } from '@/types/householdTypes';

const QUICK_DISH_CHIPS = ['Thai Curry', '+ Sourdough', '+ Veggie Stirfry', '+ Pasta'];
const SERVING_TIME_PRESETS = ['7:30 PM', '8:00 PM', '8:30 PM'] as const;

interface ChefModePanelProps {
  dishName: string;
  servingTime: string;
  extraPlates: number;
  activeMeal: KitchenTableMeal | null;
  attendingRsvps: KitchenTableRsvp[];
  isChef: boolean;
  isAttending: boolean;
  isBroadcasting: boolean;
  isRsvpPending: boolean;
  onDishNameChange: (value: string) => void;
  onServingTimeChange: (value: string) => void;
  onExtraPlatesChange: (updater: (prev: number) => number) => void;
  onChipClick: (chip: string) => void;
  onBroadcast: () => void;
  onToggleRsvp: () => void;
}

export function ChefModePanel({
  dishName,
  servingTime,
  extraPlates,
  activeMeal,
  attendingRsvps,
  isChef,
  isAttending,
  isBroadcasting,
  isRsvpPending,
  onDishNameChange,
  onServingTimeChange,
  onExtraPlatesChange,
  onChipClick,
  onBroadcast,
  onToggleRsvp,
}: Readonly<ChefModePanelProps>) {
  return (
    <div className="p-3.5 sm:p-4 rounded-xl bg-surface-container border border-border space-y-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground font-mono">
          Tonight's Dish
        </span>
        <span className="text-xs font-mono font-bold text-primary">Ready @ {servingTime}</span>
      </div>

      <Input
        type="text"
        value={dishName}
        onChange={(e) => onDishNameChange(e.target.value)}
        placeholder="e.g. Thai Curry with Jasmine Rice..."
        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-card border-border text-foreground font-semibold text-sm placeholder:text-muted-foreground/50 shadow-xs"
      />

      <div className="flex items-center gap-1.5 flex-wrap">
        {QUICK_DISH_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => onChipClick(chip)}
            className="min-h-[36px] text-xs font-medium px-3 py-1.5 rounded-full bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/60 transition-colors cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div className="space-y-1.5">
          <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground font-mono block">
            Serving Time
          </span>
          <TimeWheelPicker
            value={servingTime}
            onChange={onServingTimeChange}
            presets={SERVING_TIME_PRESETS}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground font-mono">
              Extra Plates
            </span>
            <span className="text-xs font-mono font-semibold text-primary">{extraPlates} Open</span>
          </div>
          <div className="flex items-center justify-between bg-card border border-border rounded-xl px-2 py-1 min-h-[38px]">
            <button
              type="button"
              disabled={extraPlates <= 0}
              onClick={() => onExtraPlatesChange((prev) => Math.max(0, prev - 1))}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-foreground hover:bg-muted transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              aria-label="Decrease extra plates"
            >
              <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
            <span className="font-mono font-bold text-xs sm:text-sm text-foreground">
              {extraPlates} extra
            </span>
            <button
              type="button"
              onClick={() => onExtraPlatesChange((prev) => prev + 1)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Increase extra plates"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </div>

      <Button
        type="button"
        onClick={onBroadcast}
        disabled={isBroadcasting || !dishName.trim()}
        className="w-full min-h-[44px] py-2.5 h-auto rounded-xl font-bold text-xs sm:text-sm tracking-wide uppercase transition-all active:scale-[0.99] cursor-pointer shadow-xs bg-primary text-primary-foreground hover:bg-primary/90 border-b-2 border-primary-fixed-dim flex items-center justify-center gap-2"
      >
        {isBroadcasting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Broadcasting Dish...</span>
          </>
        ) : (
          <>
            <Radio className="w-4 h-4" />
            <span>Save & Broadcast Chef Dish</span>
          </>
        )}
      </Button>

      {activeMeal && activeMeal.status === 'ACTIVE' && (
        <div className="pt-3 border-t border-border/60 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Avatar className="w-7 h-7 rounded-lg bg-primary text-primary-foreground">
                <AvatarFallback className="rounded-lg bg-primary text-primary-foreground font-mono font-bold text-xs">
                  {(activeMeal.chefName || 'C').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-xs font-semibold text-foreground leading-none">
                  Chef: {activeMeal.chefName} {isChef && '(You)'}
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {activeMeal.extraPlates} portions available
                </p>
              </div>
            </div>
            <Button
              type="button"
              onClick={onToggleRsvp}
              disabled={isRsvpPending}
              className={`min-h-[38px] px-3 py-1.5 h-auto rounded-xl font-bold text-xs transition-all active:scale-95 cursor-pointer shadow-xs ${
                isAttending
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-primary text-primary-foreground hover:bg-primary/90'
              }`}
            >
              {isAttending ? (
                <span className="flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Attending</span>
                </span>
              ) : (
                <span>RSVP</span>
              )}
            </Button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <span className="text-[10px] font-mono text-muted-foreground uppercase">
              Attending ({attendingRsvps.length}):
            </span>
            {attendingRsvps.map((rsvp) => (
              <Badge
                key={rsvp.userId}
                variant="outline"
                className="text-[10px] bg-card px-2 py-0.5 border-border text-foreground font-medium inline-flex items-center gap-1"
              >
                <span>{rsvp.userName}</span>
                <Check className="w-3 h-3 text-emerald-600 stroke-[2.5]" />
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
