import { useState, useMemo, useRef } from 'react';
import { Plus, Home } from 'lucide-react';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { getInitials } from '@/utils/utils';
import { computeStockMetrics } from '@/utils/inventoryStock';
import { useInventoryQuery, useUpdateInventoryMutation } from '@/hooks/queries/useInventoryQueries';
import {
  useShoppingCartQuery,
  useAddToCartMutation,
  useAddLowStockToCartMutation,
  useDeleteCartItemMutation,
  useCheckoutCartMutation,
} from '@/hooks/queries/useShoppingCartQueries';
import type { InventoryItem } from '@/types/inventoryTypes';
import {
  PantrySubHeader,
  RestockCommandApron,
  CommunalPantryShelf,
  InStoreShoppingCard,
  AddInventoryItemDrawer,
  InventoryPantrySkeleton,
  InventoryShoppingSkeleton,
} from '@/components/inventory';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function Inventory() {
  const { activeHousehold, householdMembers = [] } = useHousehold();
  const { name } = useAuth();
  const householdId = activeHousehold?.householdId || '';
  const householdName = activeHousehold?.name || 'My Household';
  const memberCount = householdMembers.length || 1;
  const shopperName = name || 'You';
  const shopperInitials = getInitials(shopperName);

  const shoppingCardRef = useRef<HTMLDivElement>(null);

  // Drawer & live status states
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  // TanStack Queries
  const { data: inventoryItems = [], isLoading: isInventoryLoading } =
    useInventoryQuery(householdId);
  const { data: cartItems = [], isLoading: isCartLoading } = useShoppingCartQuery(householdId);

  // TanStack Mutations
  const updateInventoryMutation = useUpdateInventoryMutation();
  const addToCartMutation = useAddToCartMutation();
  const syncLowStockMutation = useAddLowStockToCartMutation();
  const deleteCartItemMutation = useDeleteCartItemMutation();
  const checkoutCartMutation = useCheckoutCartMutation();

  // Low stock items memo
  const lowStockItems = useMemo(() => {
    return inventoryItems.filter(
      (item) => computeStockMetrics(item.quantity, item.lowThreshold).status !== 'ok'
    );
  }, [inventoryItems]);

  // Stepper quantity update handler with optimistic update
  const handleUpdateQuantity = (item: InventoryItem, delta: number) => {
    const newQty = Math.max(0, item.quantity + delta);
    setStatusMessage(`${item.name} quantity updated to ${newQty}`);
    updateInventoryMutation.mutate({
      itemId: item.inventoryItemId,
      householdId,
      data: { quantity: newQty },
    });
  };

  // Add inventory item to shopping cart
  const handleAddPantryItemToCart = (item: InventoryItem) => {
    setStatusMessage(`Added ${item.name} to shopping cart`);
    addToCartMutation.mutate({
      itemName: item.name,
      quantity: 1,
      householdId,
    });
  };

  // 1-Tap Sync All Low Stock Items to Cart
  const handleSyncAllToCart = () => {
    if (!householdId) {
      toast.error('No active household selected');
      return;
    }
    syncLowStockMutation.mutate(householdId, {
      onSuccess: () => {
        setStatusMessage('Synced low stock pantry items to shopping cart');
        handleScrollToCart();
      },
    });
  };

  // Quick-Pick Staple handler
  const handleQuickAddStaple = (stapleName: string, quantity: number, _unit?: string) => {
    if (!householdId) {
      toast.error('No active household selected');
      return;
    }
    setStatusMessage(`Added ${stapleName} to shopping cart`);
    addToCartMutation.mutate({
      itemName: stapleName,
      quantity,
      householdId,
    });
  };

  // Inline one-off grocery item handler
  const handleInlineAddGroceryItem = (itemName: string, quantity: number) => {
    if (!householdId) {
      toast.error('No active household selected');
      return;
    }
    setStatusMessage(`Added ${quantity} × ${itemName} to shopping cart`);
    addToCartMutation.mutate({
      itemName,
      quantity,
      householdId,
    });
  };

  // Delete cart item handler
  const handleDeleteCartItem = (cartItemId: string) => {
    if (!householdId) return;
    setStatusMessage('Removed item from shopping cart');
    deleteCartItemMutation.mutate({
      cartItemId,
      householdId,
    });
  };

  // Bulk Checkout handler
  const handleCheckout = async (
    purchasedItemIds: string[],
    amount: number,
    description: string,
    splitWithMemberIds?: string[]
  ) => {
    if (!householdId) return;
    await checkoutCartMutation.mutateAsync({
      householdId,
      purchasedItemIds,
      amount,
      description,
      splitWithMemberIds,
    });
    setStatusMessage(`Checked out ${purchasedItemIds.length} grocery items and logged expense`);
  };

  const handleOpenAddDrawer = () => {
    setEditingItem(null);
    setIsDrawerOpen(true);
  };

  const handleEditItem = (item: InventoryItem) => {
    setEditingItem(item);
    setIsDrawerOpen(true);
  };

  const handleScrollToCart = () => {
    if (!shoppingCardRef.current) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    shoppingCardRef.current.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="w-full max-w-[1360px] mx-auto space-y-6 pb-28 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {statusMessage}
      </div>

      {/* 1. Header Sub-bar & Context Bar */}
      <PantrySubHeader
        householdName={householdName}
        memberCount={householdId ? memberCount : undefined}
        totalItemCount={householdId ? inventoryItems.length : undefined}
        lowStockCount={householdId ? lowStockItems.length : undefined}
        cartItemCount={cartItems.length}
        onAddCustomItem={handleOpenAddDrawer}
        onScrollToCart={handleScrollToCart}
      />

      {!householdId ? (
        <Card className="p-8 sm:p-10 gap-2 rounded-xl border border-border shadow-none text-center">
          <Home className="w-9 h-9 text-muted-foreground/60 mx-auto" aria-hidden="true" />
          <h2 className="font-display font-bold text-base sm:text-lg text-foreground">
            Select or create a household first
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            Switch to a household from the sidebar or create one to track shared pantry supplies and
            grocery runs.
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* 2. Top Command Apron (Unified Restock Command Strip & Quick Staples) */}
          <RestockCommandApron
            lowStockItems={lowStockItems}
            isSyncing={syncLowStockMutation.isPending}
            shopperName={shopperName}
            onSyncAllToCart={handleSyncAllToCart}
            onQuickAddStaple={handleQuickAddStaple}
          />

          {/* 3. 2-Column Co-Living Split (65% Pantry / 35% Shared Cart) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Communal Pantry Shelf (8 cols on desktop) */}
            <div className="lg:col-span-8 min-w-0 flex flex-col gap-6">
              {isInventoryLoading ? (
                <InventoryPantrySkeleton />
              ) : (
                <CommunalPantryShelf
                  items={inventoryItems}
                  isLoading={isInventoryLoading}
                  onUpdateQuantity={handleUpdateQuantity}
                  onAddToCart={handleAddPantryItemToCart}
                  onEditItem={handleEditItem}
                  onAddNewItem={handleOpenAddDrawer}
                />
              )}
            </div>

            {/* Right Column: In-Store Shopping Checklist (4 cols on desktop) */}
            <div ref={shoppingCardRef} className="lg:col-span-4 min-w-0 flex flex-col gap-6">
              {isCartLoading ? (
                <InventoryShoppingSkeleton />
              ) : (
                <InStoreShoppingCard
                  cartItems={cartItems}
                  householdName={householdName}
                  shopperName={shopperName}
                  shopperInitials={shopperInitials}
                  memberCount={memberCount}
                  members={householdMembers.map((member) => ({
                    userId: member.userId,
                    name: member.user?.name || 'Household member',
                  }))}
                  isLoading={isCartLoading}
                  onDeleteItem={handleDeleteCartItem}
                  onInlineAddItem={handleInlineAddGroceryItem}
                  onCheckout={handleCheckout}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button (FAB) for rapid addition on mobile */}
      {householdId && (
        <Button
          type="button"
          size="icon"
          onClick={handleOpenAddDrawer}
          aria-label="Add custom supply item"
          className="rm-press fixed bottom-24 lg:bottom-8 right-4 sm:right-6 w-14 h-14 min-h-14 min-w-14 rounded-xl shadow-md z-40 transition-opacity hover:opacity-90 group cursor-pointer"
        >
          <Plus
            className="w-7 h-7 stroke-[2.5] motion-safe:group-hover:rotate-90 motion-safe:transition-transform motion-safe:duration-200"
            aria-hidden="true"
          />
        </Button>
      )}

      {/* Slide-over Drawer for Add/Edit Supply */}
      <AddInventoryItemDrawer
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        householdId={householdId}
        itemToEdit={editingItem}
      />
    </div>
  );
}
