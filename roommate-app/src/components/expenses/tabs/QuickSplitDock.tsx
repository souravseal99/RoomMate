import { useState, useId } from 'react';
import {
  Loader2,
  Plus,
  Users,
  Check,
  Calculator,
  SlidersHorizontal,
  ShoppingCart,
  Wifi,
  Home,
  Utensils,
  Package,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useCreateExpenseMutation } from '@/hooks/queries/useExpenseQueries';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency, getCurrencySymbol } from '@/utils/utils';
import type { HouseholdMember } from '@/types/householdTypes';

interface QuickSplitDockProps {
  householdId: string;
  householdMembers: HouseholdMember[];
  currentUserId: string;
}

interface CategoryItem {
  id: string;
  icon: LucideIcon;
  label: string;
}

const CATEGORIES: CategoryItem[] = [
  { id: 'groceries', icon: ShoppingCart, label: 'Groceries' },
  { id: 'utilities', icon: Wifi, label: 'Wi-Fi & Utility' },
  { id: 'rent', icon: Home, label: 'Rent' },
  { id: 'takeout', icon: Utensils, label: 'Takeout' },
  { id: 'supplies', icon: Package, label: 'Supplies' },
  { id: 'cleaning', icon: Sparkles, label: 'Cleaning' },
];

const QUICK_AMOUNTS = [15, 30, 50, 80];

export function QuickSplitDock({
  householdId,
  householdMembers,
  currentUserId,
}: QuickSplitDockProps) {
  const [amount, setAmount] = useState<string>('48.00');
  const [selectedCategory, setSelectedCategory] = useState<string>('groceries');
  const [customDescription, setCustomDescription] = useState<string>('');
  const [splitAll, setSplitAll] = useState(true);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(
    () =>
      householdMembers
        .map((m) => m.userId || m.user?.userId || m.householdMemberId)
        .filter(Boolean) as string[]
  );

  // Synchronize member selections during render when household members load or change
  const [prevMembers, setPrevMembers] = useState(householdMembers);
  if (householdMembers !== prevMembers) {
    setPrevMembers(householdMembers);
    if (householdMembers.length > 0) {
      const validIds = selectedMemberIds.filter((id) =>
        householdMembers.some((m) => (m.userId || m.user?.userId || m.householdMemberId) === id)
      );
      const nextIds =
        validIds.length > 0
          ? validIds
          : (householdMembers
              .map((m) => m.userId || m.user?.userId || m.householdMemberId)
              .filter(Boolean) as string[]);
      setSelectedMemberIds(nextIds);
    }
  }

  const amountInputId = useId();
  const noteInputId = useId();
  const createExpenseMutation = useCreateExpenseMutation();

  const numAmount = parseFloat(amount) || 0;

  // Derive active split count
  const effectiveSplitMembers = splitAll
    ? householdMembers
    : householdMembers.filter((m) => {
        const id = m.userId || m.user?.userId || m.householdMemberId;
        return id && selectedMemberIds.includes(id);
      });

  const splitCount = Math.max(1, effectiveSplitMembers.length);
  const perPersonAmount = numAmount / splitCount;
  const currencySymbol = getCurrencySymbol();

  const handleSelectQuickAmount = (val: number) => {
    setAmount(val.toFixed(2));
  };

  const handleToggleMember = (userId: string) => {
    if (selectedMemberIds.includes(userId)) {
      if (selectedMemberIds.length > 1) {
        setSelectedMemberIds(selectedMemberIds.filter((id) => id !== userId));
      } else {
        toast.warning('At least one flatmate must be included in the split');
      }
    } else {
      setSelectedMemberIds([...selectedMemberIds, userId]);
    }
  };

  const handleSaveAndSplit = async () => {
    if (!householdId) {
      toast.error('No household selected');
      return;
    }
    if (numAmount <= 0) {
      toast.error('Please enter an amount greater than zero');
      return;
    }

    const categoryObj = CATEGORIES.find((c) => c.id === selectedCategory);
    const finalDescription = customDescription.trim() || `${categoryObj?.label || 'Shared'} run`;

    const allMemberIds = householdMembers
      .map((m) => m.userId || m.user?.userId || m.householdMemberId)
      .filter(Boolean) as string[];

    const customMemberIds = effectiveSplitMembers
      .map((m) => m.userId || m.user?.userId || m.householdMemberId)
      .filter(Boolean) as string[];

    const sharedWithIds = splitAll
      ? allMemberIds
      : customMemberIds.length > 0
        ? customMemberIds
        : allMemberIds;

    const finalSharedWith = sharedWithIds.length > 0 ? sharedWithIds : [currentUserId];

    try {
      await createExpenseMutation.mutateAsync({
        householdId,
        paidById: currentUserId,
        amount: numAmount,
        description: finalDescription,
        sharedWith: finalSharedWith,
        category: selectedCategory,
      });

      toast.success(
        `Logged ${formatCurrency(numAmount)} split ${splitCount}-ways (${formatCurrency(perPersonAmount)} each)`
      );
      // Reset form
      setCustomDescription('');
      setAmount('48.00');
    } catch (err: unknown) {
      console.error('Failed to log quick split:', err);
      const message = err instanceof Error ? err.message : 'Failed to save expense';
      toast.error(message);
    }
  };

  return (
    <Card
      aria-label="1-Tap Instant Split Dock"
      className="@container bg-card rounded-xl shadow-xs p-5 sm:p-6 border-border relative overflow-hidden flex flex-col gap-4"
    >
      {/* Split Bill Form */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-primary/70 to-secondary"
      />

      {/* Header and Quick Picks */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/40">
        <div>
          <h2 className="font-display font-extrabold text-xl text-foreground">Log Shared Bill</h2>
          <p className="text-xs text-muted-foreground">
            Tap amount, pick category, and split across flatmates instantly.
          </p>
        </div>

        {/* Quick Amount Picks */}
        <div
          className="flex items-center gap-1.5 flex-wrap"
          role="group"
          aria-label="Quick amount picks"
        >
          <span className="text-xs text-muted-foreground font-semibold mr-1">Quick Picks:</span>
          {QUICK_AMOUNTS.map((val) => {
            const isSelected = parseFloat(amount) === val;
            return (
              <Button
                key={val}
                type="button"
                aria-pressed={isSelected}
                variant={isSelected ? 'default' : 'outline'}
                onClick={() => handleSelectQuickAmount(val)}
                className={`px-3 min-h-[44px] rounded-lg text-xs font-bold transition-colors cursor-pointer motion-safe:active:scale-95 h-auto py-2 tabular-nums ${
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-surface-container hover:bg-surface-container-high text-foreground border-transparent'
                }`}
              >
                {formatCurrency(val, undefined, 0)}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Unified 1-Tap Split Control Deck */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSaveAndSplit();
        }}
        className="flex flex-col gap-3 bg-surface-container p-3 sm:p-4 rounded-xl"
      >
        <div className="flex flex-col @3xl:flex-row items-stretch @3xl:items-center gap-3">
          {/* Top/Left: Amount Input + Mobile/Tablet CTA */}
          <div className="flex items-center gap-2.5 w-full @3xl:w-auto">
            {/* Odometer Amount Input */}
            <div className="flex-1 @3xl:w-44 @3xl:flex-initial flex items-center bg-card px-3.5 py-2.5 min-h-[48px] rounded-lg border border-border shadow-inner focus-within:ring-2 focus-within:ring-ring">
              <span aria-hidden="true" className="font-display text-xl text-primary font-bold mr-1">
                {currencySymbol}
              </span>
              <label htmlFor={amountInputId} className="sr-only">
                Split Amount
              </label>
              <input
                id={amountInputId}
                name="amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-transparent font-extrabold text-xl text-foreground focus:outline-none tabular-nums"
                placeholder="0.00"
              />
            </div>

            {/* Save & Split CTA on Mobile/Tablet */}
            <Button
              type="submit"
              disabled={createExpenseMutation.isPending || numAmount <= 0}
              className="@3xl:hidden shrink-0 min-h-[48px] bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs sm:text-sm rounded-xl shadow-sm border-b-2 border-primary-fixed-dim transition-colors flex items-center justify-center gap-2 cursor-pointer motion-safe:active:scale-95 disabled:opacity-50 px-4 sm:px-6 py-2"
            >
              {createExpenseMutation.isPending ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              )}
              <span>Save &amp; Split</span>
            </Button>
          </div>

          {/* Optional custom note input */}
          <div className="@3xl:w-48 shrink-0">
            <label htmlFor={noteInputId} className="sr-only">
              Optional bill note
            </label>
            <input
              id={noteInputId}
              name="description"
              type="text"
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              placeholder={`Note (${CATEGORIES.find((c) => c.id === selectedCategory)?.label || 'Bill'})`}
              className="w-full bg-surface-container-low px-3 py-2.5 min-h-[48px] rounded-lg border border-border text-base sm:text-xs font-medium text-foreground placeholder:text-muted-foreground/70 caret-primary focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/35"
            />
          </div>

          {/* Category Selector Pills - Scrollable row */}
          <div
            role="group"
            aria-label="Expense categories"
            className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scroll-smooth py-1"
          >
            {CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat.id;
              const Icon = cat.icon;
              return (
                <Button
                  key={cat.id}
                  type="button"
                  aria-pressed={isActive}
                  variant={isActive ? 'default' : 'outline'}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer motion-safe:active:scale-95 h-auto py-2 shrink-0 ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'bg-card text-muted-foreground hover:text-foreground hover:bg-card/80 border-border/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{cat.label}</span>
                </Button>
              );
            })}
          </div>

          {/* Save & Split CTA on Desktop */}
          <Button
            type="submit"
            disabled={createExpenseMutation.isPending || numAmount <= 0}
            className="hidden @3xl:flex shrink-0 min-h-[48px] bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm rounded-xl shadow-sm border-b-2 border-primary-fixed-dim transition-colors items-center justify-center gap-2 cursor-pointer motion-safe:active:scale-95 disabled:opacity-50 px-5 py-2"
          >
            {createExpenseMutation.isPending ? (
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            )}
            <span>Save &amp; Split</span>
          </Button>
        </div>
      </form>

      {/* Split Mode & Live Calculation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs">
        {/* Segmented Control for Split Mode */}
        <div className="inline-flex items-center p-1 bg-surface-container rounded-xl border border-border/40 gap-1 self-start sm:self-auto">
          <Button
            type="button"
            variant="ghost"
            aria-pressed={splitAll}
            onClick={() => setSplitAll(true)}
            className={`px-3 min-h-[44px] rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5 h-auto py-2 tabular-nums ${
              splitAll
                ? 'bg-card text-foreground font-bold shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Split Equally (All {householdMembers.length || 1})</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            aria-pressed={!splitAll}
            onClick={() => setSplitAll(false)}
            className={`px-3 min-h-[44px] rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5 h-auto py-2 ${
              !splitAll
                ? 'bg-card text-foreground font-bold shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Custom Split</span>
          </Button>
        </div>

        {/* Real-time Math Output Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl bg-surface-container border border-border/40 text-xs self-stretch sm:self-auto justify-between sm:justify-start">
          <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
            <Calculator className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
            <span>
              Split &nbsp;
              <span className="font-bold text-primary tabular-nums">{splitCount}</span>
              &nbsp; {splitCount === 1 ? 'way' : 'ways'}:
            </span>
          </div>
          <span className="font-bold text-primary font-mono tabular-nums">
            {formatCurrency(perPersonAmount)} each
          </span>
        </div>
      </div>

      {/* Custom Avatar Selector (when not splitAll) */}
      {!splitAll && (
        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-border/40">
          <span className="text-xs text-muted-foreground font-semibold mr-1">
            Include flatmates:
          </span>
          {householdMembers.map((member) => {
            const memberId = member.userId || member.user?.userId || member.householdMemberId;
            const isChecked = selectedMemberIds.includes(memberId);
            const initial = (member.user?.name?.[0] || 'U').toUpperCase();

            return (
              <Button
                key={memberId}
                type="button"
                aria-pressed={isChecked}
                variant={isChecked ? 'default' : 'outline'}
                onClick={() => handleToggleMember(memberId)}
                className={`px-3 min-h-[44px] rounded-full text-xs font-semibold flex items-center gap-2 border transition-colors cursor-pointer h-auto py-1.5 motion-safe:active:scale-95 ${
                  isChecked
                    ? 'bg-primary/15 border-primary text-primary font-bold shadow-xs'
                    : 'bg-surface-container border-border text-muted-foreground opacity-70 hover:opacity-100'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">
                  {isChecked ? (
                    <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                  ) : (
                    initial
                  )}
                </span>
                <span>{(member.user?.name || 'Roommate').split(' ')[0]}</span>
              </Button>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export default QuickSplitDock;
