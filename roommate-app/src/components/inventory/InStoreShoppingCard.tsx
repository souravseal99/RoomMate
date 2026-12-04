import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShoppingCart, Users, Share2, ShoppingBag, Trash2, Plus, CheckCircle2 } from 'lucide-react';
import type { ShoppingCartItem } from '@/types/inventoryTypes';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

const checkoutSchema = z
  .object({
    receiptTotal: z.coerce.number().positive('Enter a valid receipt total').finite(),
    receiptDescription: z
      .string()
      .trim()
      .min(1, 'Enter a description for this grocery expense')
      .max(200),
    splitMode: z.enum(['EQUAL', 'CUSTOM']),
    selectedSplitMemberIds: z.array(z.string()),
  })
  .refine((values) => values.splitMode !== 'CUSTOM' || values.selectedSplitMemberIds.length > 0, {
    message: 'Select at least one household member to split this expense',
    path: ['selectedSplitMemberIds'],
  });

type CheckoutFormInput = z.input<typeof checkoutSchema>;

interface InStoreShoppingCardProps {
  cartItems: ShoppingCartItem[];
  householdName?: string;
  shopperName?: string;
  shopperInitials?: string;
  memberCount?: number;
  members?: Array<{ userId: string; name: string }>;
  isLoading?: boolean;
  onDeleteItem: (cartItemId: string) => void;
  onInlineAddItem: (name: string, quantity: number) => void;
  onCheckout: (
    purchasedItemIds: string[],
    amount: number,
    description: string,
    splitWithMemberIds?: string[]
  ) => Promise<void>;
}

export function InStoreShoppingCard({
  cartItems,
  householdName = 'Unit #4B',
  shopperName = 'Sarah',
  shopperInitials = 'SL',
  memberCount = 4,
  members = [],
  isLoading = false,
  onDeleteItem,
  onInlineAddItem,
  onCheckout,
}: InStoreShoppingCardProps) {
  // Local state for checked/crossed off items during shopping run
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [inlineInput, setInlineInput] = useState('');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormInput, unknown, z.output<typeof checkoutSchema>>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      receiptTotal: '',
      receiptDescription: 'Weekly Grocery Run',
      splitMode: 'EQUAL',
      selectedSplitMemberIds: [],
    },
  });
  const splitMode = watch('splitMode');
  const selectedSplitMemberIds = watch('selectedSplitMemberIds');

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleInlineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inlineInput.trim();
    if (!trimmed) return;
    onInlineAddItem(trimmed, 1);
    setInlineInput('');
  };

  const itemsToCheckout =
    checkedIds.size > 0
      ? cartItems.filter((item) => checkedIds.has(item.shoppingCartId))
      : cartItems;

  const openCheckout = () => {
    if (!itemsToCheckout.length) {
      toast.info('Your cart is empty');
      return;
    }
    reset({
      receiptTotal: '',
      receiptDescription: 'Weekly Grocery Run',
      splitMode: 'EQUAL',
      selectedSplitMemberIds: [],
    });
    setIsCheckoutOpen(true);
  };

  const handleBulkCheckout = async (values: z.output<typeof checkoutSchema>) => {
    try {
      await onCheckout(
        itemsToCheckout.map((item) => item.shoppingCartId),
        values.receiptTotal,
        values.receiptDescription,
        values.splitMode === 'CUSTOM' ? values.selectedSplitMemberIds : undefined
      );
      setCheckedIds(new Set());
      setIsCheckoutOpen(false);
      reset();
      toast.success(
        `Checked out ${itemsToCheckout.length} item(s). Expense logged and pantry restocked.`
      );
    } catch {
      toast.error('Checkout failed. Please try again.');
    }
  };

  const handleShareList = async () => {
    const listText = cartItems.map((item) => `• ${item.itemName} (x${item.quantity})`).join('\n');
    const shareMessage = `${householdName} Grocery List:\n${listText}`;

    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareMessage);
      toast.success('Shopping list copied to clipboard for flatmates!');
    } else {
      toast.info('List ready: ' + shareMessage);
    }
  };

  return (
    <aside className="w-full">
      <Card className="rounded-2xl border-border/80 shadow-xs overflow-hidden sticky top-24 flex flex-col p-0">
        {/* Checklist Header */}
        <div className="p-4 border-b border-border/60 bg-muted/40 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-lg shrink-0">
              <ShoppingCart className="w-4 h-4 stroke-[2.2]" />
            </span>
            <div>
              <h2 className="font-display font-bold text-sm sm:text-base text-foreground leading-tight">
                In-Store Grocery Run
              </h2>
              <span className="text-[11px] text-muted-foreground">
                {cartItems.length} items queued for {householdName}
              </span>
            </div>
          </div>

          {/* Assigned Flatmate Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted text-xs font-medium text-foreground border border-border/50">
            <Avatar className="w-5 h-5">
              <AvatarFallback className="bg-secondary text-secondary-foreground text-[10px] font-bold">
                {shopperInitials}
              </AvatarFallback>
            </Avatar>
            <span>{shopperName}</span>
          </div>
        </div>

        {/* Tap-to-Cross Checklist Rows */}
        <div className="divide-y divide-border/50 p-2 text-sm max-h-[380px] overflow-y-auto scrollbar-thin">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-xs space-y-2">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              <p>Loading grocery items...</p>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground space-y-1">
              <CheckCircle2 className="w-8 h-8 text-primary/40 mx-auto" />
              <p className="text-xs font-bold text-foreground">Shopping cart is clear</p>
              <p className="text-[11px] text-muted-foreground">
                Sync low stock supplies or add items below for your next store run.
              </p>
            </div>
          ) : (
            cartItems.map((item) => {
              const isChecked = checkedIds.has(item.shoppingCartId);
              return (
                <div
                  key={item.shoppingCartId}
                  className="group flex items-center justify-between p-2.5 rounded-xl hover:bg-muted/50 transition-colors"
                >
                  <label
                    htmlFor={`cart-item-${item.shoppingCartId}`}
                    className="flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer select-none"
                  >
                    <input
                      id={`cart-item-${item.shoppingCartId}`}
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleCheck(item.shoppingCartId)}
                      className="mt-1 w-4 h-4 rounded text-primary focus:ring-primary border-border cursor-pointer shrink-0 accent-primary"
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`font-medium text-xs sm:text-sm text-foreground flex items-center gap-1.5 flex-wrap transition-opacity ${
                          isChecked ? 'line-through opacity-50' : ''
                        }`}
                      >
                        <span>{item.itemName}</span>
                        <span className="text-muted-foreground font-normal">x{item.quantity}</span>
                      </div>
                      <Badge
                        variant="secondary"
                        className="mt-0.5 text-[10px] font-medium h-5 px-1.5"
                      >
                        Staple item
                      </Badge>
                    </div>
                  </label>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onDeleteItem(item.shoppingCartId)}
                    title="Remove item from cart"
                    aria-label={`Remove ${item.itemName}`}
                    className="min-h-[44px] min-w-[44px] rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              );
            })
          )}
        </div>

        {/* Inline Quick-Add Item */}
        <form
          onSubmit={handleInlineSubmit}
          className="p-3 border-t border-border/60 bg-card flex items-center gap-2"
        >
          <Input
            type="text"
            value={inlineInput}
            onChange={(e) => setInlineInput(e.target.value)}
            placeholder="+ Add one-off grocery item..."
            className="flex-1 min-h-[44px] rounded-xl text-xs bg-muted/30 focus:bg-card"
          />
          <Button
            type="submit"
            variant="outline"
            disabled={!inlineInput.trim()}
            className="min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </Button>
        </form>

        {/* Checkout Summary */}
        <div className="p-4 bg-muted/30 border-t border-border/70 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Items selected for checkout:</span>
            <span className="font-bold text-foreground text-sm">
              {itemsToCheckout.length} / {cartItems.length}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-card border border-border/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-muted-foreground">Expense split:</span>
            </div>
            <span className="font-semibold text-primary">Confirmed at checkout</span>
          </div>
          <p className="text-[10px] text-muted-foreground italic text-center">
            Enter the actual receipt total before recording the shared expense.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="p-4 pt-2 bg-card flex flex-col gap-2">
          <Button
            type="button"
            disabled={cartItems.length === 0 || isSubmitting}
            onClick={openCheckout}
            className="w-full min-h-[44px] rounded-xl font-bold text-xs sm:text-sm gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Check Out Cart</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleShareList}
            className="w-full min-h-[44px] rounded-xl font-semibold text-xs sm:text-sm gap-1.5"
          >
            <Share2 className="w-4 h-4 text-muted-foreground" />
            <span>Share List via SMS / WhatsApp</span>
          </Button>
        </div>
      </Card>
      {isCheckoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="grocery-checkout-title"
            className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl space-y-4"
          >
            <div className="space-y-1">
              <h3 id="grocery-checkout-title" className="text-lg font-bold">
                Complete grocery checkout
              </h3>
              <p className="text-sm text-muted-foreground">
                {itemsToCheckout.length} selected item(s) will be restocked and removed from the
                cart.
              </p>
            </div>
            <div className="rounded-xl bg-muted/50 p-3 text-sm space-y-1">
              {itemsToCheckout.map((item) => (
                <div key={item.shoppingCartId} className="flex justify-between gap-3">
                  <span>
                    {item.itemName} × {item.quantity}
                  </span>
                  <span className="text-muted-foreground">Restock</span>
                </div>
              ))}
            </div>
            <label className="block space-y-1.5 text-sm font-medium">
              Receipt total
              <Input type="number" min="0.01" step="0.01" {...register('receiptTotal')} required />
              {errors.receiptTotal?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.receiptTotal.message}
                </p>
              )}
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Expense description
              <Input maxLength={200} {...register('receiptDescription')} required />
              {errors.receiptDescription?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.receiptDescription.message}
                </p>
              )}
            </label>
            <div className="space-y-2">
              <p className="text-sm font-medium">Expense split</p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={splitMode === 'EQUAL' ? 'default' : 'outline'}
                  onClick={() => setValue('splitMode', 'EQUAL', { shouldValidate: true })}
                >
                  Split equally
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={splitMode === 'CUSTOM' ? 'default' : 'outline'}
                  onClick={() => setValue('splitMode', 'CUSTOM', { shouldValidate: true })}
                >
                  Choose members
                </Button>
              </div>
              {splitMode === 'CUSTOM' && (
                <div className="max-h-32 overflow-y-auto rounded-lg border border-border p-2 space-y-2">
                  {members.map((member) => (
                    <label key={member.userId} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={selectedSplitMemberIds.includes(member.userId)}
                        onChange={(event) => {
                          const nextIds = event.target.checked
                            ? [...selectedSplitMemberIds, member.userId]
                            : selectedSplitMemberIds.filter((id) => id !== member.userId);
                          setValue('selectedSplitMemberIds', nextIds, { shouldValidate: true });
                        }}
                      />
                      {member.name}
                    </label>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                {splitMode === 'EQUAL'
                  ? `Split equally across all ${memberCount} household members.`
                  : `Split the receipt across ${selectedSplitMemberIds.length} selected member(s).`}
              </p>
              {errors.selectedSplitMemberIds?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.selectedSplitMemberIds.message}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                disabled={isSubmitting}
                onClick={() => setIsCheckoutOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="flex-1"
                disabled={isSubmitting}
                onClick={handleSubmit(handleBulkCheckout)}
              >
                {isSubmitting ? 'Checking out…' : 'Confirm checkout'}
              </Button>
            </div>
          </section>
        </div>
      )}
    </aside>
  );
}
