import { useState } from 'react';
import {
  Pin,
  Users,
  Trash2,
  Utensils,
  Sparkles,
  Wind,
  Layers,
  Droplets,
  Flame,
} from 'lucide-react';
import type { ChoreFrequency, ChorePriority } from '@/types/choreTypes';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
  {
    label: 'Trash',
    text: 'Take out kitchen trash & replace liner',
    icon: Trash2,
    color: 'text-amber-500',
  },
  { label: 'Dishes', text: 'Unload & run dishwasher cycle', icon: Utensils, color: 'text-sky-500' },
  { label: 'Kitchen', text: 'Deep scrub stovetop & sink', icon: Sparkles, color: 'text-primary' },
  {
    label: 'Vacuum',
    text: 'Vacuum living room rug & lounge',
    icon: Wind,
    color: 'text-indigo-500',
  },
  {
    label: 'Counters',
    text: 'Wipe quartz kitchen counter & table',
    icon: Layers,
    color: 'text-emerald-500',
  },
  {
    label: 'Mop',
    text: 'Swiffer damp-mop hardwood floors',
    icon: Droplets,
    color: 'text-blue-500',
  },
];

export function FastTaskCreatorDock({
  currentUserName = 'You',
  currentUserId,
  members = [],
  isSubmitting = false,
  onPinTask,
}: FastTaskCreatorDockProps) {
  const [description, setDescription] = useState('');
  const [selectedAssignee, setSelectedAssignee] = useState<string>('YOU'); // 'YOU' | memberId | 'OPEN'
  const [cadence, setCadence] = useState<ChoreFrequency>('daily');
  const [priority, setPriority] = useState<ChorePriority>('HIGH');

  const otherMembers = members.filter((m) => !currentUserId || m.id !== currentUserId);

  const handleSelectPreset = (text: string) => {
    setDescription(text);
  };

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

    // Set next due date to today / tonight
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
    <Card className="@container bg-card p-5 rounded-2xl border-border/70 shadow-xs flex flex-col gap-4">
      {/* Header */}
      <CardHeader className="p-0 flex flex-row items-center justify-between border-b border-border/50 pb-3 space-y-0 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <Pin className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </span>
          <CardTitle className="font-display font-bold text-sm sm:text-base text-foreground truncate">
            <h2>Toss a Task on the Board</h2>
          </CardTitle>
        </div>
        <Badge
          variant="outline"
          className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground bg-surface-container px-2 py-0.5 rounded-full border-border/40 shrink-0 font-mono"
        >
          1-CLICK DOCK
        </Badge>
      </CardHeader>

      <CardContent className="p-0 flex flex-col gap-4">
        {/* Preset 1-Click Chips */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
            Quick Presets
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick task presets">
            {PRESET_CHORES.map((preset) => {
              const Icon = preset.icon;
              const isSelected = description === preset.text;
              return (
                <Button
                  key={preset.label}
                  type="button"
                  aria-pressed={isSelected}
                  variant={isSelected ? 'default' : 'outline'}
                  onClick={() => handleSelectPreset(preset.text)}
                  className={`px-3 min-h-[44px] rounded-full text-xs font-semibold transition-all cursor-pointer motion-safe:active:scale-95 shadow-2xs h-auto py-1.5 flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-surface-container-low hover:bg-surface-container text-foreground border-border/50'
                  }`}
                >
                  <Icon
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-primary-foreground' : preset.color
                    }`}
                  />
                  <span>{preset.label}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 pt-1">
          {/* Task Title Input */}
          <div className="flex flex-col gap-1">
            <Label
              htmlFor="chore-dock-desc"
              className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider"
            >
              Chore Details
            </Label>
            <Input
              id="chore-dock-desc"
              name="description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Clean microwave, wipe coffee maker..."
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-surface-container-low focus:bg-card border-border text-foreground placeholder:text-muted-foreground text-base sm:text-sm"
            />
          </div>

          {/* Flatmate Assignee Avatar Selector */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              Assign To
            </span>
            <div className="grid grid-cols-3 @sm:grid-cols-4 gap-1.5 text-center">
              {/* You */}
              <Button
                type="button"
                aria-pressed={selectedAssignee === 'YOU'}
                variant={selectedAssignee === 'YOU' ? 'default' : 'outline'}
                onClick={() => setSelectedAssignee('YOU')}
                className={`p-1.5 min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer h-auto motion-safe:active:scale-95 ${
                  selectedAssignee === 'YOU'
                    ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                    : 'bg-surface-container-low hover:bg-surface-container text-foreground border-border/40'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-extrabold ${
                    selectedAssignee === 'YOU'
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-primary text-primary-foreground'
                  }`}
                >
                  {(currentUserName || 'YO').slice(0, 2).toUpperCase()}
                </span>
                <span className="text-[10px] leading-tight">You</span>
              </Button>

              {/* Other flatmates */}
              {otherMembers.map((member) => {
                const isSelected = selectedAssignee === member.id;
                const initials = member.name.slice(0, 2).toUpperCase();
                return (
                  <Button
                    key={member.id}
                    type="button"
                    aria-pressed={isSelected}
                    variant={isSelected ? 'default' : 'outline'}
                    onClick={() => setSelectedAssignee(member.id)}
                    className={`p-1.5 min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer h-auto motion-safe:active:scale-95 ${
                      isSelected
                        ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                        : 'bg-surface-container-low hover:bg-surface-container text-foreground border-border/40'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        isSelected
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : 'bg-secondary text-secondary-foreground'
                      }`}
                    >
                      {initials}
                    </span>
                    <span className="text-[10px] leading-tight truncate max-w-[56px]">
                      {member.name.split(' ')[0]}
                    </span>
                  </Button>
                );
              })}

              {/* Open / Any */}
              <Button
                type="button"
                aria-pressed={selectedAssignee === 'OPEN'}
                variant={selectedAssignee === 'OPEN' ? 'default' : 'outline'}
                onClick={() => setSelectedAssignee('OPEN')}
                className={`p-1.5 min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer h-auto motion-safe:active:scale-95 ${
                  selectedAssignee === 'OPEN'
                    ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                    : 'bg-surface-container-low hover:bg-surface-container text-foreground border-border/40'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center ${
                    selectedAssignee === 'OPEN'
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-surface-container text-muted-foreground'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="text-[10px] leading-tight">Open</span>
              </Button>
            </div>
          </div>

          {/* Cadence & Priority */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Cadence
              </span>
              <div className="flex rounded-xl bg-surface-container p-1 gap-1 border border-border/50">
                <Button
                  type="button"
                  aria-pressed={cadence === 'daily'}
                  variant="ghost"
                  onClick={() => setCadence('daily')}
                  className={`flex-1 min-h-[44px] text-center text-xs font-bold rounded-lg transition-all cursor-pointer h-auto py-1.5 ${
                    cadence === 'daily'
                      ? 'bg-card text-foreground shadow-2xs'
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
                  className={`flex-1 min-h-[44px] text-center text-xs font-bold rounded-lg transition-all cursor-pointer h-auto py-1.5 ${
                    cadence === 'weekly'
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Weekly
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Priority
              </span>
              <div className="flex rounded-xl bg-surface-container p-1 gap-1 border border-border/50">
                <Button
                  type="button"
                  aria-pressed={priority === 'MEDIUM'}
                  variant="ghost"
                  onClick={() => setPriority('MEDIUM')}
                  className={`flex-1 min-h-[44px] text-center text-xs font-bold rounded-lg transition-all cursor-pointer h-auto py-1.5 ${
                    priority === 'MEDIUM'
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Med
                </Button>
                <Button
                  type="button"
                  aria-pressed={priority === 'HIGH'}
                  variant={priority === 'HIGH' ? 'default' : 'ghost'}
                  onClick={() => setPriority('HIGH')}
                  className={`flex-1 min-h-[44px] text-center text-xs font-bold rounded-lg transition-all cursor-pointer h-auto py-1.5 flex items-center justify-center gap-1 ${
                    priority === 'HIGH'
                      ? 'bg-primary text-primary-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Flame
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 shrink-0 ${
                      priority === 'HIGH'
                        ? 'text-primary-foreground fill-primary-foreground'
                        : 'text-primary'
                    }`}
                  />
                  High
                </Button>
              </div>
            </div>
          </div>

          {/* Pin to Board CTA */}
          <Button
            type="submit"
            disabled={!description.trim() || isSubmitting}
            className="w-full py-3 min-h-[44px] rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs sm:text-sm shadow-xs border-b-2 border-primary-fixed-dim transition-all flex items-center justify-center gap-2 cursor-pointer motion-safe:active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mt-1"
          >
            <Pin className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
            <span>Pin to Household Board</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default FastTaskCreatorDock;
