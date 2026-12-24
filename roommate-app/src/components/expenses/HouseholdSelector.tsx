import { useEffect, useMemo } from 'react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import useHousehold from '@/hooks/useHousehold';
import type { HouseholdOptions } from '@/types/householdTypes';
import { Home, Users } from 'lucide-react';
import { cn } from '@/utils/utils';

const TRIGGER_CONTAINER_STYLES = ['w-full h-12 px-4 rounded-xl shadow-sm'];

const SELECT_CONTENT_STYLES =
  'w-full min-w-[var(--radix-select-trigger-width)] rounded-xl border border-border bg-popover text-popover-foreground shadow-lg';

const SELECT_ITEM_STYLES = [
  'px-3 py-3 mx-1 rounded-lg cursor-pointer transition-colors duration-150',
  'hover:bg-accent focus:bg-accent',
  'data-[state=checked]:bg-primary/10 data-[state=checked]:text-primary',
];

const SELECTED_HOUSEHOLD_CARD_STYLES = 'mt-3 p-3 bg-primary/10 rounded-lg border border-primary/20';

export default function HouseholdSelector() {
  const { households, selectedHousehold, setSelectedHousehold, fetchAllHouseholds } =
    useHousehold();

  useEffect(() => {
    fetchAllHouseholds();
  }, []);

  const householdOptions: HouseholdOptions[] = useMemo(
    () =>
      households.map((household) => ({
        key: household.householdId,
        value: household.name,
        memberCount: household.members?.length || 0,
      })),
    [households]
  );

  useEffect(() => {
    if (householdOptions.length > 0 && !selectedHousehold) {
      setSelectedHousehold(householdOptions[0]);
    }
  }, [householdOptions]);

  const handleValueChange = (value: string) => {
    const match = householdOptions.find((h) => h.value === value);

    if (match) {
      setSelectedHousehold({
        key: match.key,
        value: match.value,
        memberCount: match.memberCount,
      });
    }
  };

  return (
    <div className="w-full max-w-md mx-auto mb-6">
      <div className="flex items-center gap-2 mb-3">
        <div className="flex items-center justify-center w-8 h-8 bg-primary/10 rounded-lg">
          <Home className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h3 className="text-sm font-medium text-foreground">Select Household</h3>
          <p className="text-xs text-muted-foreground">
            Choose which household to manage expenses for
          </p>
        </div>
      </div>

      <Select onValueChange={handleValueChange} value={selectedHousehold?.value}>
        <SelectTrigger className={cn(...TRIGGER_CONTAINER_STYLES)}>
          <div className="flex items-center gap-3">
            <SelectValue placeholder="Choose a household..." className="text-sm font-medium" />
          </div>
        </SelectTrigger>

        <SelectContent className={SELECT_CONTENT_STYLES}>
          <SelectGroup>
            <SelectLabel className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Available Households
            </SelectLabel>

            {householdOptions.length > 0 ? (
              householdOptions.map((household, index) => (
                <SelectItem
                  key={household.key}
                  value={household.value}
                  className={cn(
                    ...SELECT_ITEM_STYLES,
                    index === 0 && 'mt-1',
                    index === householdOptions.length - 1 && 'mb-1'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-6 h-6 bg-surface-container rounded-md">
                      <Home className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex flex-row">
                      <span className="justify-self-start text-sm font-medium text-foreground">
                        {household.value}
                      </span>
                    </div>
                  </div>
                </SelectItem>
              ))
            ) : (
              <div className="px-3 py-4 text-center">
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center justify-center w-8 h-8 bg-surface-container rounded-full">
                    <Home className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="text-sm text-muted-foreground">No households available</div>
                  <div className="text-xs text-muted-foreground/80">
                    Create a household to get started
                  </div>
                </div>
              </div>
            )}
          </SelectGroup>
        </SelectContent>
      </Select>

      {selectedHousehold && (
        <div className={SELECTED_HOUSEHOLD_CARD_STYLES}>
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-5 h-5 bg-primary/15 rounded">
              <Users className="w-3 h-3 text-primary" />
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium text-foreground">
                Active Member(s): {selectedHousehold.memberCount}
              </div>
              <div className="text-xs text-muted-foreground">
                Managing activity for household {selectedHousehold.value}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
