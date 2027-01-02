import { useState, useEffect, useId } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  DollarSign,
  UserCheck,
  Users,
  Sparkles,
  Check,
  ShoppingCart,
  Zap,
  Home,
  Utensils,
  Package,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import {
  createExpenseSchema,
  EXPENSE_CATEGORIES,
  type CreateExpenseFormInput,
} from '@/schemas/expenseSchemas';
import { useCreateExpenseMutation } from '@/hooks/queries/useExpenseQueries';
import { formatCurrency, getInitials } from '@/utils/utils';
import { toast } from 'sonner';
import type { HouseholdMember } from '@/types/householdTypes';

const CATEGORY_ICON_MAP: Record<string, { icon: typeof Sparkles; color: string }> = {
  groceries: { icon: ShoppingCart, color: 'text-primary' },
  utilities: { icon: Zap, color: 'text-primary' },
  rent: { icon: Home, color: 'text-primary' },
  takeout: { icon: Utensils, color: 'text-primary' },
  supplies: { icon: Package, color: 'text-primary' },
  cleaning: { icon: Sparkles, color: 'text-primary' },
};

interface AddExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  householdId: string;
  householdMembers: HouseholdMember[];
  currentUserId: string | null;
}

export function AddExpenseDialog({
  open,
  onOpenChange,
  householdId,
  householdMembers,
  currentUserId,
}: AddExpenseDialogProps) {
  const createExpenseMutation = useCreateExpenseMutation();

  const allMemberIds = householdMembers.map((m) => m.userId || m.householdMemberId);

  const [isSplitEqually, setIsSplitEqually] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [wasOpen, setWasOpen] = useState(open);

  const amountInputId = useId();
  const amountErrorId = useId();
  const descInputId = useId();
  const descErrorId = useId();
  const paidBySelectId = useId();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateExpenseFormInput>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      description: '',
      amount: undefined as unknown as number,
      paidById: currentUserId || allMemberIds[0] || '',
      sharedWith: allMemberIds,
      category: '',
    },
  });

  const watchedAmount = watch('amount') || 0;
  const watchedPaidById = watch('paidById');
  const watchedSharedWith = watch('sharedWith') || [];

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setIsSplitEqually(true);
      setSelectedCategory('');
    }
  }

  // Sync default payer and members when dialog opens or members load
  useEffect(() => {
    if (open) {
      const memberIds = householdMembers.map((m) => m.userId || m.householdMemberId);
      const defaultPayer = currentUserId || memberIds[0] || '';
      reset({
        description: '',
        amount: undefined as unknown as number,
        paidById: defaultPayer,
        sharedWith: memberIds,
        category: '',
      });
    }
  }, [open, householdId, currentUserId, householdMembers, reset]);

  const handleCategorySelect = (cat: (typeof EXPENSE_CATEGORIES)[number]) => {
    setSelectedCategory(cat.id);
    setValue('category', cat.id);
    const currentDesc = watch('description');
    if (!currentDesc || EXPENSE_CATEGORIES.some((c) => c.label === currentDesc)) {
      setValue('description', cat.label, { shouldValidate: true });
    }
  };

  const handleToggleMember = (memberId: string) => {
    let newShared = [...watchedSharedWith];
    if (newShared.includes(memberId)) {
      // Don't allow empty
      if (newShared.length > 1) {
        newShared = newShared.filter((id) => id !== memberId);
      } else {
        toast.error('At least 1 flatmate must be included in the split');
        return;
      }
    } else {
      newShared.push(memberId);
    }
    setValue('sharedWith', newShared, { shouldValidate: true });
  };

  const onSubmit = async (data: CreateExpenseFormInput) => {
    if (!householdId) return;

    try {
      await createExpenseMutation.mutateAsync({
        description: data.description,
        amount: Number(data.amount),
        paidById: data.paidById,
        householdId: householdId,
        sharedWith: data.sharedWith,
        category: data.category,
      });

      toast.success(
        `Added ${formatCurrency(Number(data.amount))} ${data.description} (Split ${data.sharedWith.length} ways)`
      );
      onOpenChange(false);
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { message?: string } } };
      console.error('Failed to log expense:', error);
      toast.error(axiosError?.response?.data?.message || 'Failed to log expense');
    }
  };

  const activeSplitCount = watchedSharedWith.length || 1;
  const perPersonShare = watchedAmount > 0 ? watchedAmount / activeSplitCount : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card text-foreground border-border max-w-md p-6 max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <DialogHeader className="border-b border-border/40 pb-3 min-w-0">
          <DialogTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary shrink-0" />
            <span>Log Shared Expense</span>
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            void handleSubmit(onSubmit)(e);
          }}
          className="min-w-0 w-full space-y-4 pt-1"
        >
          {/* Amount Field (Large digits) */}
          <div className="space-y-1.5">
            <Label
              htmlFor={amountInputId}
              className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"
            >
              <DollarSign className="w-3.5 h-3.5 text-primary" aria-hidden="true" /> Amount
            </Label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="absolute left-3.5 top-2.5 text-lg font-bold text-muted-foreground tabular-nums"
              >
                {formatCurrency(0).replace(/[\d.,\s]/g, '') || '$'}
              </span>
              <Input
                id={amountInputId}
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                aria-invalid={!!errors.amount}
                aria-describedby={errors.amount ? amountErrorId : undefined}
                {...register('amount', { valueAsNumber: true })}
                className="pl-8 text-base sm:text-xl font-extrabold font-mono tabular-nums bg-surface-container-low border-input text-foreground h-12 focus-visible:ring-primary"
                autoFocus
              />
            </div>
            {errors.amount && (
              <p id={amountErrorId} className="text-xs text-destructive font-medium" role="alert">
                {errors.amount.message}
              </p>
            )}
          </div>

          {/* Category Preset Chips */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Quick Categories
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {EXPENSE_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const iconConfig = CATEGORY_ICON_MAP[cat.id];
                const Icon = iconConfig?.icon || Sparkles;
                const color = iconConfig?.color || 'text-primary';
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleCategorySelect(cat)}
                    className={`min-h-[44px] text-xs px-3.5 py-1.5 rounded-full border transition-colors cursor-pointer font-semibold flex items-center gap-1.5 justify-center motion-safe:active:scale-95 ${
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                        : 'bg-surface-container text-foreground border-border hover:bg-surface-container-high'
                    }`}
                  >
                    <Icon
                      aria-hidden="true"
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? 'text-primary-foreground' : color
                      }`}
                    />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description Field */}
          <div className="space-y-1.5">
            <Label
              htmlFor={descInputId}
              className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
            >
              Description
            </Label>
            <Input
              id={descInputId}
              placeholder="e.g. Grocery run, Pizza night, Electricity bill"
              aria-invalid={!!errors.description}
              aria-describedby={errors.description ? descErrorId : undefined}
              {...register('description')}
              className="bg-surface-container-low border-input text-foreground text-base sm:text-sm min-h-[44px]"
            />
            {errors.description && (
              <p id={descErrorId} className="text-xs text-destructive font-medium" role="alert">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Paid By Selector */}
          <div className="space-y-1.5">
            <Label
              htmlFor={paidBySelectId}
              className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5 text-primary" aria-hidden="true" /> Paid By
            </Label>
            <Select
              value={watchedPaidById}
              onValueChange={(val) => setValue('paidById', val, { shouldValidate: true })}
            >
              <SelectTrigger
                id={paidBySelectId}
                className="w-full min-h-[44px] bg-surface-container-low border-input text-sm"
              >
                <SelectValue placeholder="Select payer" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                {householdMembers.map((member) => {
                  const mId = member.userId || member.householdMemberId;
                  const isCurrent = mId === currentUserId;
                  return (
                    <SelectItem key={mId} value={mId} className="text-xs cursor-pointer">
                      {member.user?.name || 'Roommate'} {isCurrent ? '(You)' : ''}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            {errors.paidById && (
              <p className="text-xs text-destructive font-medium" role="alert">
                {errors.paidById.message}
              </p>
            )}
          </div>

          {/* Split Mode & Member Selection */}
          <div className="space-y-2 pt-1 border-t border-border/40">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-primary" aria-hidden="true" /> Split Breakdown
              </Label>
              <button
                type="button"
                onClick={() => {
                  if (!isSplitEqually) {
                    setValue('sharedWith', allMemberIds);
                  }
                  setIsSplitEqually((prev) => !prev);
                }}
                className="min-h-11 px-2 text-xs font-semibold text-primary hover:underline cursor-pointer rounded-md inline-flex items-center"
              >
                {isSplitEqually ? 'Customize Split' : 'Split with Everyone'}
              </button>
            </div>

            {/* Split preview indicator */}
            <div className="p-2.5 bg-surface-container rounded-lg flex items-center justify-between text-xs tabular-nums">
              <span className="font-semibold text-foreground">
                Split {activeSplitCount} {activeSplitCount === 1 ? 'way' : 'ways'}
              </span>
              <span className="font-bold text-primary font-mono">
                {perPersonShare > 0 ? `${formatCurrency(perPersonShare)} / person` : '—'}
              </span>
            </div>

            {/* Member Checkbox Pills if Custom Split */}
            {!isSplitEqually && (
              <div className="flex flex-wrap gap-2 pt-1">
                {householdMembers.map((member) => {
                  const mId = member.userId || member.householdMemberId;
                  const name = member.user?.name || 'Roommate';
                  const isSelected = watchedSharedWith.includes(mId);

                  return (
                    <button
                      key={mId}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleToggleMember(mId)}
                      className={`min-h-[44px] flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer motion-safe:active:scale-95 ${
                        isSelected
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-surface-container text-muted-foreground border-border hover:text-foreground'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-surface text-xs font-semibold flex items-center justify-center border text-foreground">
                        {getInitials(name)}
                      </span>
                      <span>{name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter className="pt-3 border-t border-border/40 flex-row gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="min-h-[44px] border-border text-foreground font-semibold text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || createExpenseMutation.isPending}
              className="rm-press min-h-11 bg-primary hover:opacity-90 text-primary-foreground font-semibold text-sm px-5 cursor-pointer transition-opacity rounded-lg"
            >
              {createExpenseMutation.isPending ? 'Saving...' : 'Save Expense'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
