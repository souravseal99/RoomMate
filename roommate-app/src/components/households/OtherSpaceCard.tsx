import { ArrowRightLeft, Users } from 'lucide-react';
import { getInitials } from '@/utils/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import type { HouseholdResponse } from '@/types/householdTypes';

interface OtherSpaceCardProps {
  household: HouseholdResponse;
  onSwitch: () => void;
  onOpenRoster?: () => void;
}

export function OtherSpaceCard({ household, onSwitch }: OtherSpaceCardProps) {
  const initial = (household.name.trim()[0] || 'H').toUpperCase();
  const members = household.members || [];
  const memberCount = members.length;

  return (
    <Card className="bg-surface-container rounded-2xl p-0 group hover:shadow-md motion-safe:hover:-translate-y-0.5 transition-all duration-300 border-border/60 hover:border-primary/40 focus-within:border-primary/60">
      <CardContent className="p-0">
        <button
          type="button"
          onClick={onSwitch}
          aria-label={`Switch to ${household.name}`}
          className="w-full p-4 rounded-2xl flex items-center justify-between text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Monogram Badge */}
            <div className="w-12 h-12 bg-surface-container-high text-primary rounded-xl flex items-center justify-center font-extrabold text-xl shadow-xs shrink-0 border border-border/40">
              {initial}
            </div>

            {/* Space Info */}
            <div className="space-y-1 min-w-0">
              <span className="block text-base font-bold text-foreground font-display leading-tight truncate">
                {household.name}
              </span>

              {/* Mini Avatar Stack */}
              <div className="flex items-center gap-2">
                <div className="flex -space-x-1.5" aria-hidden="true">
                  {members.slice(0, 2).map((member, idx) => {
                    const name = member.user?.name || 'Roommate';
                    const avatar = member.user?.avatarUrl;
                    return (
                      <Avatar key={idx} className="w-5 h-5 border border-surface-container">
                        {avatar && <AvatarImage src={avatar} alt={name} className="object-cover" />}
                        <AvatarFallback className="bg-surface text-[8px] font-bold text-foreground">
                          {getInitials(name)}
                        </AvatarFallback>
                      </Avatar>
                    );
                  })}
                  {memberCount > 2 && (
                    <div className="w-5 h-5 rounded-full bg-surface-container-high border border-surface-container flex items-center justify-center text-[8px] font-bold text-muted-foreground tabular-nums">
                      +{memberCount - 2}
                    </div>
                  )}
                </div>

                <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1 tabular-nums">
                  <Users className="w-3 h-3 text-muted-foreground" aria-hidden="true" />
                  {memberCount} {memberCount === 1 ? 'member' : 'members'}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Switch Visual Indicator */}
          <span
            aria-hidden="true"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-muted-foreground bg-surface group-hover:bg-primary/10 group-hover:text-primary transition-colors border border-border shadow-xs shrink-0 motion-safe:group-active:scale-95 ml-3"
          >
            <ArrowRightLeft className="w-4 h-4" />
          </span>
        </button>
      </CardContent>
    </Card>
  );
}

export default OtherSpaceCard;
