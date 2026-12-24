import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ShoppingCart,
  Users,
  Share2,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
} from 'lucide-react';
import type { ShoppingCartItem } from '@/types/inventoryTypes';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CART_ITEM_QUANTITY, EXPENSE_SPLIT_MODES } from './config';
import { checkoutSchema, type CheckoutFormInput, type CheckoutFormValues } from './schema';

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
  householdName = 'My Household',
  shopperName = 'You',
  shopperInitials = 'YO',
  memberCount = 1,
  members = [],
  isLoading = false,
  onDeleteItem,
  onInlineAddItem,
  onCheckout,
}: InStoreShoppingCardProps) {
  // Local state for checked/crossed off items during shopping run
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [inlineInput, setInlineInput] = useState('');
  const [inlineQuantity, setInlineQuantity] = useState<number>(CART_ITEM_QUANTITY.DEFAULT);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormInput, unknown, CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      receiptTotal: '',
      receiptDescription: 'Weekly Grocery Run',
      splitMode: EXPENSE_SPLIT_MODES.EQUAL,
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

  const clampQuantity = (value: number) =>
    Math.min(CART_ITEM_QUANTITY.MAX, Math.max(CART_ITEM_QUANTITY.MIN, value));

  const handleQuantityChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '');
    if (!digitsOnly) {
      setInlineQuantity(CART_ITEM_QUANTITY.MIN);
      return;
    }
    const parsed = Number.parseInt(digitsOnly, 10);
    if (Number.isNaN(parsed)) {
      setInlineQuantity(CART_ITEM_QUANTITY.MIN);
      return;
    }
    setInlineQuantity(clampQuantity(parsed));
  };

  const handleInlineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inlineInput.trim();
    if (!trimmed) return;
    onInlineAddItem(trimmed, clampQuantity(inlineQuantity));
    setInlineInput('');
    setInlineQuantity(CART_ITEM_QUANTITY.DEFAULT);
    inlineInputRef.current?.focus();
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
      splitMode: EXPENSE_SPLIT_MODES.EQUAL,
      selectedSplitMemberIds: [],
    });
    setIsCheckoutOpen(true);
  };

  const handleBulkCheckout = async (values: CheckoutFormValues) => {
    try {
      await onCheckout(
        itemsToCheckout.map((item) => item.shoppingCartId),
        values.receiptTotal,
        values.receiptDescription,
        values.splitMode === EXPENSE_SPLIT_MODES.CUSTOM ? values.selectedSplitMemberIds : undefined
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
    if (!cartItems.length) {
      toast.info('Your shopping cart is empty');
      return;
    }

    const listText = cartItems.map((item) => `• ${item.itemName} (x${item.quantity})`).join('\n');
    const shareMessage = `${householdName} Grocery List:\n${listText}`;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareMessage);
        toast.success('Shopping list copied to clipboard for flatmates!');
        return;
      }
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: `${householdName} Grocery List`, text: shareMessage });
        return;
      }
      toast.info('List ready to copy: ' + shareMessage);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      toast.error('Could not copy shopping list to clipboard.');
    }
  };

  return (
    <aside className="w-full" aria-label="In-store grocery checklist">
      <Card className="rounded-2xl border-border/80 shadow-xs overflow-hidden lg:sticky lg:top-24 flex flex-col p-0 gap-0">
        {/* Checklist Header */}
        <div className="px-4 sm:px-5 py-4 border-b border-border/60 bg-muted/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-lg shrink-0"
              aria-hidden="true"
            >
              <ShoppingCart className="w-4 h-4 stroke-[2.2]" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm sm:text-base text-foreground leading-tight">
                In-Store Grocery Run
              </h2>
              <span className="text-[11px] text-muted-foreground tabular-nums block truncate">
                {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'} queued for{' '}
                {householdName}
              </span>
            </div>
          </div>

          {/* Assigned Flatmate Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted text-xs font-medium text-foreground border border-border/50 shrink-0">
            <Avatar className="w-5 h-5">
              <AvatarFallback className="bg-secondary text-secondary-foreground text-[10px] font-bold">
                {shopperInitials}
              </AvatarFallback>
            </Avatar>
            <span className="max-w-[96px] truncate">{shopperName}</span>
          </div>
        </div>

        {/* Tap-to-Cross Checklist Rows */}
        <div className="divide-y divide-border/50 p-2 text-sm max-h-[380px] overflow-y-auto [scrollbar-width:thin]">
          {isLoading ? (
            <div role="status" className="p-8 text-center text-muted-foreground text-xs space-y-2">
              <div
                className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full motion-safe:animate-spin mx-auto"
                aria-hidden="true"
              />
              <p>Loading grocery items…</p>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground space-y-1">
              <CheckCircle2 className="w-8 h-8 text-primary/40 mx-auto" aria-hidden="true" />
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
                  className="group flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-muted/50 motion-safe:transition-colors"
                >
                  <label
                    htmlFor={`cart-item-${item.shoppingCartId}`}
                    className="flex items-center gap-3 min-w-0 flex-1 min-h-[44px] py-1 cursor-pointer select-none"
                  >
                    <Checkbox
                      id={`cart-item-${item.shoppingCartId}`}
                      checked={isChecked}
                      onChange={() => toggleCheck(item.shoppingCartId)}
                    />
                    <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                      <span
                        className={`font-medium text-xs sm:text-sm text-foreground truncate motion-safe:transition-opacity ${
                          isChecked ? 'line-through opacity-50' : ''
                        }`}
                      >
                        {item.itemName}
                      </span>
                      <span
                        className={`text-xs font-semibold tabular-nums shrink-0 px-2 py-0.5 rounded-md bg-muted text-muted-foreground ${
                          isChecked ? 'opacity-50' : ''
                        }`}
                      >
                        ×{item.quantity}
                      </span>
                    </div>
                  </label>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onDeleteItem(item.shoppingCartId)}
                    title="Remove item from cart"
                    aria-label={`Remove ${item.itemName}`}
                    className="h-11 w-11 min-h-[44px] min-w-[44px] rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              );
            })
          )}
        </div>

        {/* Inline Quick-Add Item */}
        <form
          onSubmit={handleInlineSubmit}
          className="px-4 py-3 border-t border-border/60 bg-card flex flex-col gap-2"
        >
          <label htmlFor="cart-quick-add" className="sr-only">
            Add one-off grocery item
          </label>
          <Input
            ref={inlineInputRef}
            id="cart-quick-add"
            type="text"
            value={inlineInput}
            onChange={(e) => setInlineInput(e.target.value)}
            placeholder="+ Add one-off grocery item..."
            className="w-full min-h-[44px] rounded-xl text-base sm:text-xs bg-muted/30 focus:bg-card"
          />
          <div className="flex items-center gap-2">
            <div
              className="inline-flex items-center border border-border rounded-xl bg-muted/30 overflow-hidden shrink-0"
              role="group"
              aria-label="Item quantity"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={inlineQuantity <= CART_ITEM_QUANTITY.MIN}
                onClick={() => setInlineQuantity((q) => clampQuantity(q - 1))}
                aria-label="Decrease quantity"
                className="h-11 w-10 min-h-[44px] min-w-[40px] rounded-none text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
              <Input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="Quantity"
                value={inlineQuantity}
                onChange={(e) => handleQuantityChange(e.target.value)}
                onFocus={(e) => e.currentTarget.select()}
                className="w-11 min-h-[44px] h-11 px-1 text-center text-sm font-semibold tabular-nums border-0 rounded-none bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={inlineQuantity >= CART_ITEM_QUANTITY.MAX}
                onClick={() => setInlineQuantity((q) => clampQuantity(q + 1))}
                aria-label="Increase quantity"
                className="h-11 w-10 min-h-[44px] min-w-[40px] rounded-none text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            </div>
            <Button
              type="submit"
              variant="outline"
              disabled={!inlineInput.trim()}
              className="flex-1 min-h-[44px] px-4 rounded-xl text-xs font-semibold gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </Button>
          </div>
        </form>

        {/* Checkout Summary */}
        <div className="px-4 py-3.5 bg-muted/30 border-t border-border/70 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Items selected for checkout:</span>
            <span className="font-bold text-foreground text-sm tabular-nums">
              {itemsToCheckout.length} / {cartItems.length}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-card border border-border/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" aria-hidden="true" />
              <span className="text-muted-foreground">Expense split:</span>
            </div>
            <span className="font-semibold text-primary">Confirmed at checkout</span>
          </div>
          <p className="text-[11px] text-muted-foreground text-center">
            Enter the actual receipt total before recording the shared expense.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="p-4 border-t border-border/50 bg-card flex flex-col gap-2.5">
          <Button
            type="button"
            disabled={cartItems.length === 0 || isSubmitting}
            onClick={openCheckout}
            className="w-full min-h-[44px] rounded-xl font-bold text-xs sm:text-sm gap-2 cursor-pointer motion-safe:active:scale-95"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Check Out Cart</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={cartItems.length === 0}
            onClick={handleShareList}
            className="w-full min-h-[44px] rounded-xl font-semibold text-xs sm:text-sm gap-1.5 cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <span>Share Grocery List</span>
          </Button>
        </div>
      </Card>

      <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-border bg-card p-5 sm:p-6 max-h-[90vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader className="min-w-0">
            <DialogTitle className="font-display text-lg font-bold">
              Complete grocery checkout
            </DialogTitle>
            <DialogDescription className="tabular-nums">
              {itemsToCheckout.length} selected {itemsToCheckout.length === 1 ? 'item' : 'items'}{' '}
              will be restocked and removed from the cart.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(handleBulkCheckout)}
            noValidate
            className="min-w-0 w-full space-y-4"
          >
            <div className="max-h-36 overflow-y-auto rounded-xl bg-muted/50 p-3 text-sm space-y-1.5 [scrollbar-width:thin]">
              {itemsToCheckout.map((item) => (
                <div
                  key={item.shoppingCartId}
                  className="flex justify-between gap-3 items-center tabular-nums"
                >
                  <span className="truncate font-medium text-foreground">
                    {item.itemName} × {item.quantity}
                  </span>
                  <span className="text-xs text-muted-foreground shrink-0">Restock</span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="checkout-receipt-total" className="block text-sm font-medium">
                Receipt total
              </label>
              <Input
                id="checkout-receipt-total"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                aria-invalid={Boolean(errors.receiptTotal)}
                aria-describedby={
                  errors.receiptTotal?.message ? 'checkout-receipt-total-error' : undefined
                }
                className="min-h-[44px] text-base sm:text-sm tabular-nums"
                {...register('receiptTotal')}
              />
              {errors.receiptTotal?.message && (
                <p
                  id="checkout-receipt-total-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.receiptTotal.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="checkout-receipt-description" className="block text-sm font-medium">
                Expense description
              </label>
              <Input
                id="checkout-receipt-description"
                maxLength={200}
                aria-invalid={Boolean(errors.receiptDescription)}
                aria-describedby={
                  errors.receiptDescription?.message
                    ? 'checkout-receipt-description-error'
                    : undefined
                }
                className="min-h-[44px] text-base sm:text-sm"
                {...register('receiptDescription')}
              />
              {errors.receiptDescription?.message && (
                <p
                  id="checkout-receipt-description-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.receiptDescription.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Expense split</p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  aria-pressed={splitMode === EXPENSE_SPLIT_MODES.EQUAL}
                  variant={splitMode === EXPENSE_SPLIT_MODES.EQUAL ? 'default' : 'outline'}
                  className="flex-1 min-h-[44px] rounded-xl cursor-pointer"
                  onClick={() =>
                    setValue('splitMode', EXPENSE_SPLIT_MODES.EQUAL, { shouldValidate: true })
                  }
                >
                  Split equally
                </Button>
                <Button
                  type="button"
                  size="sm"
                  aria-pressed={splitMode === EXPENSE_SPLIT_MODES.CUSTOM}
                  variant={splitMode === EXPENSE_SPLIT_MODES.CUSTOM ? 'default' : 'outline'}
                  className="flex-1 min-h-[44px] rounded-xl cursor-pointer"
                  onClick={() =>
                    setValue('splitMode', EXPENSE_SPLIT_MODES.CUSTOM, { shouldValidate: true })
                  }
                >
                  Choose members
                </Button>
              </div>
              {splitMode === EXPENSE_SPLIT_MODES.CUSTOM && (
                <div className="max-h-40 overflow-y-auto rounded-xl border border-border p-2 space-y-1">
                  {members.map((member) => (
                    <label
                      key={member.userId}
                      className="flex items-center gap-3 text-sm min-h-[44px] px-2.5 rounded-lg hover:bg-muted/50 cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedSplitMemberIds.includes(member.userId)}
                        onChange={(event) => {
                          const nextIds = event.target.checked
                            ? [...selectedSplitMemberIds, member.userId]
                            : selectedSplitMemberIds.filter((id) => id !== member.userId);
                          setValue('selectedSplitMemberIds', nextIds, { shouldValidate: true });
                        }}
                      />
                      <span className="truncate">{member.name}</span>
                    </label>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground tabular-nums">
                {splitMode === EXPENSE_SPLIT_MODES.EQUAL
                  ? `Split equally across all ${memberCount} household ${memberCount === 1 ? 'member' : 'members'}.`
                  : `Split the receipt across ${selectedSplitMemberIds.length} selected ${selectedSplitMemberIds.length === 1 ? 'member' : 'members'}.`}
              </p>
              {errors.selectedSplitMemberIds?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.selectedSplitMemberIds.message}
                </p>
              )}
            </div>

            <DialogFooter className="gap-2 pt-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className="flex-1 min-h-[44px] rounded-xl cursor-pointer"
                disabled={isSubmitting}
                onClick={() => setIsCheckoutOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl font-bold cursor-pointer"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Checking out…' : 'Confirm checkout'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
