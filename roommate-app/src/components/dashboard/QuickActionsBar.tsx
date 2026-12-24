import { ReceiptText, PlusCircle, ShoppingBag, Banknote } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { splitLabel, settleLabel } from '@/components/dashboard/quickActionsLabels';

interface QuickActionsBarProps {
  lowStockCount?: number;
  debtAmount?: number;
  memberCount?: number;
  isUserDebtor?: boolean;
  onOpenSettleModal?: () => void;
  onOpenAddExpense?: () => void;
  onOpenAddChore?: () => void;
}

export function QuickActionsBar({
  lowStockCount = 0,
  debtAmount = 0,
  memberCount = 1,
  isUserDebtor = true,
  onOpenSettleModal,
  onOpenAddExpense,
  onOpenAddChore,
}: Readonly<QuickActionsBarProps>) {
  const navigate = useNavigate();

  const expenseSubtitle = splitLabel(memberCount);
  const settleSubtitle = settleLabel(debtAmount, isUserDebtor);
  const hasNothingToSettle = debtAmount <= 0;

  const stockSubtitle =
    lowStockCount > 0
      ? `${lowStockCount} ${lowStockCount === 1 ? 'item' : 'items'} low`
      : 'Pantry stocked';

  const actions = [
    {
      id: 'log-expense',
      label: 'Log Expense',
      subtitle: expenseSubtitle,
      icon: ReceiptText,
      iconWrapClass: 'bg-primary text-primary-foreground',
      hoverBorderClass: 'hover:border-primary/40',
      onClick: onOpenAddExpense || (() => navigate('/expenses')),
    },
    {
      id: 'add-chore',
      label: 'Add Chore',
      subtitle: 'Post to Rota',
      icon: PlusCircle,
      iconWrapClass: 'bg-surface-container border border-border text-primary',
      hoverBorderClass: 'hover:border-primary/30',
      onClick: onOpenAddChore || (() => navigate('/chores')),
    },
    {
      id: 'shopping-cart',
      label: 'Pantry & Cart',
      subtitle: stockSubtitle,
      icon: ShoppingBag,
      iconWrapClass: 'bg-surface-container border border-border text-primary',
      hoverBorderClass: 'hover:border-primary/30',
      onClick: () => navigate('/inventory'),
    },
    {
      id: 'settle-balance',
      label: 'Settle Balance',
      subtitle: settleSubtitle,
      icon: Banknote,
      iconWrapClass: 'bg-surface-container border border-border text-primary',
      hoverBorderClass: 'hover:border-primary/30',
      disabled: hasNothingToSettle,
      onClick: onOpenSettleModal || (() => navigate('/expenses')),
    },
  ];

  return (
    <nav aria-label="Quick Living Actions" className="w-full @container">
      <div className="grid grid-cols-1 @sm:grid-cols-2 @3xl:grid-cols-4 gap-2.5 sm:gap-3 w-full">
        {actions.map((action) => {
          const Icon = action.icon;
          const isDisabled = Boolean(action.disabled);
          return (
            <button
              key={action.id}
              type="button"
              disabled={isDisabled}
              aria-disabled={isDisabled}
              onClick={action.onClick}
              className={`group w-full text-left bg-card border border-border/80 rounded-2xl shadow-xs p-3.5 sm:p-4 flex items-center gap-3 min-h-[60px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring select-none ${
                isDisabled
                  ? 'opacity-60 cursor-not-allowed'
                  : `cursor-pointer hover:bg-surface-container ${action.hoverBorderClass} motion-safe:transition-all motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.98]`
              }`}
            >
              <span
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                  isDisabled
                    ? ''
                    : 'motion-safe:transition-transform motion-safe:group-hover:scale-105'
                } ${action.iconWrapClass}`}
              >
                <Icon className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-xs sm:text-sm text-foreground tracking-tight leading-tight font-display">
                  {action.label}
                </span>
                <span className="block text-[11px] text-muted-foreground font-mono leading-tight mt-0.5 truncate tabular-nums">
                  {action.subtitle}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default QuickActionsBar;
