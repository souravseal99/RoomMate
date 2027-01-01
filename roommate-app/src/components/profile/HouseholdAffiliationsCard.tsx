import { Home } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export interface ProfileHouseholdItem {
  householdId: string;
  name: string;
  role: string;
  memberCount: number;
}

interface HouseholdAffiliationsCardProps {
  households: ProfileHouseholdItem[];
  activeHouseholdId: string;
  onSwitchHousehold: (householdId: string) => void;
}

export function HouseholdAffiliationsCard({
  households,
  activeHouseholdId,
  onSwitchHousehold,
}: Readonly<HouseholdAffiliationsCardProps>) {
  return (
    <Card className="rounded-xl p-5 sm:p-6 bg-card border-border shadow-none gap-4">
      <div className="flex items-center justify-between border-b border-border/50 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Home className="w-4 h-4 stroke-[2.2]" />
          </span>
          <div>
            <h2 className="font-display font-bold text-base text-foreground">Your Household</h2>
            <p className="text-xs text-muted-foreground">Shared spaces you currently belong to</p>
          </div>
        </div>
        <Badge
          variant="outline"
          className="bg-surface-container text-foreground text-xs font-semibold px-2.5 py-0.5 rounded-full"
        >
          {households.length} Spaces
        </Badge>
      </div>

      <div className="space-y-3 pt-1">
        {households.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground text-xs bg-surface-container/30 rounded-xl border border-dashed border-border/60">
            You are not a member of any household yet.
          </div>
        ) : (
          households.map((h) => {
            const isActive = h.householdId === activeHouseholdId;
            return (
              <div
                key={h.householdId}
                className={`p-4 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isActive
                    ? 'bg-primary/10 border-primary/40 shadow-2xs'
                    : 'bg-surface-container-low border-border/60 hover:border-border'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-sm text-foreground truncate">
                      {h.name}
                    </h3>
                    {isActive && (
                      <Badge
                        variant="default"
                        className="bg-primary text-primary-foreground text-xs font-semibold uppercase px-2 py-0.5 rounded-full"
                      >
                        Active
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge
                      variant="secondary"
                      className="text-xs uppercase font-semibold px-1.5 py-0.5 rounded-md"
                    >
                      {h.role}
                    </Badge>
                    <span>•</span>
                    <span>{h.memberCount} flatmates</span>
                  </div>
                </div>

                {!isActive && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onSwitchHousehold(h.householdId)}
                    className="min-h-11 px-3.5 rounded-xl bg-card hover:bg-surface-container text-foreground font-semibold text-xs border-border cursor-pointer active:scale-95 transition-colors shrink-0 self-start sm:self-center"
                  >
                    Switch Space
                  </Button>
                )}
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
