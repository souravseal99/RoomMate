import { useState } from 'react';
import type { ChoreFrequency, ChorePriority } from '@/types/choreTypes';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getInitials } from '@/utils/utils';

interface FastTaskCreatorDockProps {
  currentUserName?: string;
  currentUserId?: string | null;
  members?: Array<{ id: string; name: string }>;
  isSubmitting?: boolean;
  onPinTask: (task: {
    description: string;
    assignedToId: string | null;
    assignedToName: string;
    frequency: ChoreFrequency;
    priority: ChorePriority;
    nextDue: string;
  }) => void;
}

const PRESET_CHORES = [
  { label: 'Trash', text: 'Take out kitchen trash & replace liner' },
  { label: 'Dishes', text: 'Unload & run dishwasher cycle' },
  { label: 'Kitchen', text: 'Deep scrub stovetop & sink' },
  { label: 'Vacuum', text: 'Vacuum living room rug & lounge' },
  { label: 'Counters', text: 'Wipe quartz kitchen counter & table' },
  { label: 'Mop', text: 'Swiffer damp-mop hardwood floors' },
];

export function FastTaskCreatorDock({
  currentUserName = 'You',
  currentUserId,
  members = [],
  isSubmitting = false,
  onPinTask,
}: FastTaskCreatorDockProps) {
  const [description, setDescription] = useState('');
  const [selectedAssignee, setSelectedAssignee] = useState<string>('YOU');
  const [cadence, setCadence] = useState<ChoreFrequency>('daily');
  const [priority, setPriority] = useState<ChorePriority>('HIGH');

  const otherMembers = members.filter((m) => !currentUserId || m.id !== currentUserId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = description.trim();
    if (!trimmed) return;

    let assignedId: string | null = null;
    let assignedName = 'Open (Any)';

    if (selectedAssignee === 'YOU') {
      assignedId = currentUserId || null;
      assignedName =
        currentUserName && currentUserName !== 'You' ? `${currentUserName} (You)` : 'You';
    } else if (selectedAssignee !== 'OPEN') {
      const found = otherMembers.find((m) => m.id === selectedAssignee);
      if (found) {
        assignedId = found.id;
        assignedName = found.name;
      }
    }

    const today = new Date();
    today.setHours(22, 0, 0, 0);

    onPinTask({
      description: trimmed,
      assignedToId: assignedId,
      assignedToName: assignedName,
      frequency: cadence,
      priority,
      nextDue: today.toISOString(),
    });

    setDescription('');
  };

  return (
    <Card className="@container bg-card p-5 rounded-xl border border-border shadow-none flex flex-col gap-3.5">
      <CardHeader className="p-0 flex flex-row items-center justify-between space-y-0 gap-2">
        <CardTitle className="font-display font-semibold text-base text-foreground truncate">
          <h2>Pin a New Chore</h2>
        </CardTitle>
        <Badge
          variant="outline"
          className="text-xs font-medium text-muted-foreground bg-surface-container px-2.5 py-0.5 rounded-full border-border shrink-0"
        >
          1-Click Dock
        </Badge>
      </CardHeader>

      <CardContent className="p-0 flex flex-col gap-3">
        {/* Text-only preset chips */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick task presets">
          {PRESET_CHORES.map((preset) => {
            const isSelected = description === preset.text;
            return (
              <Button
                key={preset.label}
                type="button"
                aria-pressed={isSelected}
                variant={isSelected ? 'default' : 'outline'}
                onClick={() => setDescription(preset.text)}
                className={`rm-press px-3 min-h-11 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-surface-container/60 hover:bg-surface-container text-foreground border-border'
                }`}
              >
                {preset.label}
              </Button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <Input
            id="chore-dock-desc"
            name="description"
            type="text"
            aria-label="Chore details"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., Clean microwave, wipe coffee maker..."
            className="w-full px-3.5 min-h-11 rounded-lg bg-surface-container/50 focus:bg-card border-border text-foreground placeholder:text-muted-foreground text-sm"
          />

          {/* Compact 1-line assignee pills */}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Assign chore to">
            <Button
              type="button"
              aria-pressed={selectedAssignee === 'YOU'}
              variant={selectedAssignee === 'YOU' ? 'default' : 'outline'}
              onClick={() => setSelectedAssignee('YOU')}
              className={`rm-press flex-1 min-w-[78px] min-h-11 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedAssignee === 'YOU'
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-surface-container/50 hover:bg-surface-container text-foreground border-border'
              }`}
            >
              {getInitials(currentUserName || 'You')} You
            </Button>

            {otherMembers.map((member) => {
              const isSelected = selectedAssignee === member.id;
              return (
                <Button
                  key={member.id}
                  type="button"
                  aria-pressed={isSelected}
                  variant={isSelected ? 'default' : 'outline'}
                  onClick={() => setSelectedAssignee(member.id)}
                  className={`rm-press flex-1 min-w-[78px] min-h-11 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer truncate ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-surface-container/50 hover:bg-surface-container text-foreground border-border'
                  }`}
                >
                  {getInitials(member.name)} {member.name.split(' ')[0]}
                </Button>
              );
            })}

            <Button
              type="button"
              aria-pressed={selectedAssignee === 'OPEN'}
              variant={selectedAssignee === 'OPEN' ? 'default' : 'outline'}
              onClick={() => setSelectedAssignee('OPEN')}
              className={`rm-press flex-1 min-w-[68px] min-h-11 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedAssignee === 'OPEN'
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-surface-container/50 hover:bg-surface-container text-foreground border-border'
              }`}
            >
              Open
            </Button>
          </div>

          {/* Cadence & Priority toggles */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex rounded-lg bg-surface-container p-1 gap-1 border border-border">
              <Button
                type="button"
                aria-pressed={cadence === 'daily'}
                variant="ghost"
                onClick={() => setCadence('daily')}
                className={`flex-1 min-h-11 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  cadence === 'daily'
                    ? 'bg-primary text-primary-foreground hover:bg-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Daily
              </Button>
              <Button
                type="button"
                aria-pressed={cadence === 'weekly'}
                variant="ghost"
                onClick={() => setCadence('weekly')}
                className={`flex-1 min-h-11 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  cadence === 'weekly'
                    ? 'bg-primary text-primary-foreground hover:bg-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Weekly
              </Button>
            </div>

            <div className="flex rounded-lg bg-surface-container p-1 gap-1 border border-border">
              <Button
                type="button"
                aria-pressed={priority === 'MEDIUM'}
                variant="ghost"
                onClick={() => setPriority('MEDIUM')}
                className={`flex-1 min-h-11 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  priority === 'MEDIUM'
                    ? 'bg-primary text-primary-foreground hover:bg-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Med
              </Button>
              <Button
                type="button"
                aria-pressed={priority === 'HIGH'}
                variant="ghost"
                onClick={() => setPriority('HIGH')}
                className={`flex-1 min-h-11 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  priority === 'HIGH'
                    ? 'bg-primary text-primary-foreground hover:bg-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                High
              </Button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={!description.trim() || isSubmitting}
            className="rm-press w-full min-h-11 rounded-lg bg-primary hover:opacity-90 text-primary-foreground font-semibold text-sm transition-opacity cursor-pointer disabled:opacity-50"
          >
            Pin to Household Board
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default FastTaskCreatorDock;
