import { useState, useId } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Sparkles,
  Loader2,
  User,
  Trash2,
  Utensils,
  Wind,
  Layers,
  Droplets,
  Flame,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateChoreMutation } from '@/hooks/queries/useChoreQueries';
import useHousehold from '@/hooks/useHousehold';
import { useToast } from '@/hooks/use-toast';
import { getInitials } from '@/utils/utils';
import type { ChoreFrequency, ChorePriority } from '@/types/choreTypes';

const choreSchema = z.object({
  description: z
    .string()
    .min(2, 'Task title must be at least 2 characters')
    .max(100, 'Task title is too long'),
  frequency: z.enum(['once', 'daily', 'twice-weekly', 'weekly', 'bi-weekly', 'monthly'] as const),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH'] as const),
  assignedToId: z.string().optional(),
  notes: z.string().max(200, 'Notes are too long').optional(),
});

type ChoreFormData = z.infer<typeof choreSchema>;

const PRESET_TASKS = [
  { label: 'Take Out Trash', icon: Trash2, color: 'text-amber-500' },
  { label: 'Wash Dishes', icon: Utensils, color: 'text-sky-500' },
  { label: 'Clean Kitchen', icon: Sparkles, color: 'text-primary' },
  { label: 'Vacuum Living Room', icon: Wind, color: 'text-indigo-500' },
  { label: 'Wipe Counters', icon: Layers, color: 'text-emerald-500' },
  { label: 'Mop Floors', icon: Droplets, color: 'text-blue-500' },
];

interface AddChoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  householdId?: string;
}

export function AddChoreDialog({ open, onOpenChange, householdId }: AddChoreDialogProps) {
  const { toast } = useToast();
  const { activeHousehold, selectedHousehold, householdMembers } = useHousehold();
  const targetHouseholdId = householdId || activeHousehold?.householdId || selectedHousehold?.key;
  const createMutation = useCreateChoreMutation();
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [selectedPreset, setSelectedPreset] = useState<string>('');

  const descInputId = useId();
  const descErrorId = useId();
  const cadenceId = useId();
  const priorityId = useId();
  const notesId = useId();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChoreFormData>({
    resolver: zodResolver(choreSchema),
    defaultValues: {
      description: '',
      frequency: 'weekly',
      priority: 'MEDIUM',
      assignedToId: '',
      notes: '',
    },
  });

  const onSubmit = async (data: ChoreFormData) => {
    if (!targetHouseholdId) {
      toast({
        title: 'Household Required',
        description: 'Please select a household before adding chores.',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createMutation.mutateAsync({
        householdId: targetHouseholdId,
        description: data.description,
        frequency: data.frequency as ChoreFrequency,
        priority: data.priority as ChorePriority,
        assignedToId: selectedAssignee || undefined,
        notes: data.notes || '',
        nextDue: new Date().toISOString(),
      });

      toast({
        title: 'Chore Created',
        description: `"${data.description}" added to the chore board.`,
      });

      reset();
      setSelectedAssignee('');
      setSelectedPreset('');
      onOpenChange(false);
    } catch {
      toast({
        title: 'Error Creating Chore',
        description: 'Failed to save chore. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleSelectPreset = (title: string) => {
    setSelectedPreset(title);
    setValue('description', title, { shouldValidate: true });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-card text-card-foreground border-border rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <DialogHeader className="space-y-1 text-left min-w-0">
          <DialogTitle className="text-xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <span>Add New Chore</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Create a shared household task with 1-click presets and automated scheduling.
          </DialogDescription>
        </DialogHeader>

        {/* 1-Click Preset Chips */}
        <div className="space-y-2 pt-2 min-w-0">
          <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Quick Presets
          </Label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chore presets">
            {PRESET_TASKS.map((preset) => {
              const Icon = preset.icon;
              const isSelected = selectedPreset === preset.label;
              return (
                <Button
                  key={preset.label}
                  type="button"
                  aria-pressed={isSelected}
                  variant={isSelected ? 'default' : 'outline'}
                  onClick={() => handleSelectPreset(preset.label)}
                  className={`min-h-[44px] px-3.5 text-xs font-semibold rounded-xl motion-safe:active:scale-95 transition-all cursor-pointer flex items-center gap-1.5 h-auto py-2 ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-surface-container hover:bg-surface-container-high text-foreground border-border/60'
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

        <form
          onSubmit={(e) => {
            void handleSubmit(onSubmit)(e);
          }}
          className="min-w-0 w-full space-y-4 pt-2"
        >
          {/* Task Title */}
          <div className="space-y-1.5 min-w-0">
            <Label htmlFor={descInputId} className="text-xs font-bold text-foreground">
              Chore Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id={descInputId}
              placeholder="e.g., Clean living room whiteboard"
              aria-invalid={!!errors.description}
              aria-describedby={errors.description ? descErrorId : undefined}
              {...register('description')}
              className={`w-full min-h-[44px] bg-surface-container border-border rounded-xl text-base sm:text-sm ${
                errors.description ? 'border-destructive' : ''
              }`}
            />
            {errors.description && (
              <p id={descErrorId} role="alert" className="text-destructive text-xs font-semibold">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Roommate Assignment Avatar Selector */}
          <div className="space-y-2 min-w-0">
            <Label className="text-xs font-bold text-foreground">Assign Roommate (Optional)</Label>
            <div
              role="group"
              aria-label="Assign roommate"
              className="flex flex-wrap items-center gap-2 py-1"
            >
              <Button
                type="button"
                aria-pressed={selectedAssignee === ''}
                variant={selectedAssignee === '' ? 'default' : 'outline'}
                onClick={() => setSelectedAssignee('')}
                className={`min-h-[44px] max-w-full flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold transition-all cursor-pointer motion-safe:active:scale-95 h-auto py-2 ${
                  selectedAssignee === ''
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-surface-container text-muted-foreground border-border hover:text-foreground'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Anyone</span>
              </Button>

              {householdMembers.map((member) => {
                const memberId = member.userId || member.householdMemberId;
                const isSelected = selectedAssignee === memberId;
                const memberName = member.user?.name || 'Roommate';

                return (
                  <Button
                    key={memberId}
                    type="button"
                    aria-pressed={isSelected}
                    variant={isSelected ? 'default' : 'outline'}
                    onClick={() => setSelectedAssignee(memberId)}
                    className={`min-h-[44px] max-w-full flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold transition-all cursor-pointer motion-safe:active:scale-95 h-auto py-2 ${
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-surface-container text-foreground border-border hover:bg-surface-container-high'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-surface text-foreground text-[10px] font-bold flex items-center justify-center border shrink-0">
                      {getInitials(memberName)}
                    </span>
                    <span className="truncate max-w-[140px]">{memberName}</span>
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Frequency & Priority Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
            <div className="space-y-1.5 min-w-0">
              <Label htmlFor={cadenceId} className="text-xs font-bold text-foreground">
                Cadence
              </Label>
              <Select
                defaultValue="weekly"
                onValueChange={(val) => setValue('frequency', val as ChoreFrequency)}
              >
                <SelectTrigger
                  id={cadenceId}
                  className="w-full bg-surface-container border-border rounded-xl min-h-[44px] text-sm cursor-pointer"
                >
                  <SelectValue placeholder="Select cadence" />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  className="bg-popover text-popover-foreground border-border rounded-xl shadow-lg"
                >
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="twice-weekly">Twice Weekly</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="bi-weekly">Bi-Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 min-w-0">
              <Label htmlFor={priorityId} className="text-xs font-bold text-foreground">
                Priority
              </Label>
              <Select
                defaultValue="MEDIUM"
                onValueChange={(val) => setValue('priority', val as ChorePriority)}
              >
                <SelectTrigger
                  id={priorityId}
                  className="w-full bg-surface-container border-border rounded-xl min-h-[44px] text-sm cursor-pointer"
                >
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  className="bg-popover text-popover-foreground border-border rounded-xl shadow-lg"
                >
                  <SelectItem value="LOW">Low</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HIGH">
                    <span className="flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                      High
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Optional Notes */}
          <div className="space-y-1.5 min-w-0">
            <Label htmlFor={notesId} className="text-xs font-bold text-foreground">
              Notes (Optional)
            </Label>
            <Input
              id={notesId}
              placeholder="e.g., Use the green microfiber cloth"
              {...register('notes')}
              className="w-full bg-surface-container border-border rounded-xl min-h-[44px] text-base sm:text-sm"
            />
          </div>

          {/* Submit Action */}
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-full px-5 min-h-[44px] cursor-pointer border-border hover:bg-surface-container"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || createMutation.isPending}
              className="rounded-full px-6 min-h-[44px] bg-primary text-primary-foreground font-bold motion-safe:active:scale-95 border-b-2 border-primary-fixed-dim shadow-md shadow-primary/20 cursor-pointer"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 motion-safe:animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                'Add Chore'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddChoreDialog;
