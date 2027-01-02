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
  const {
    data: inventoryItems = [],
    isLoading: isInventoryLoading,
    isError: isInventoryError,
    refetch: refetchInventory,
  } = useInventoryQuery(householdId);
  const {
    data: cartItems = [],
    isLoading: isCartLoading,
    isError: isCartError,
    refetch: refetchCart,
  } = useShoppingCartQuery(householdId);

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
    updateInventoryMutation.mutate(
      {
        itemId: item.inventoryItemId,
        householdId,
        data: { quantity: newQty },
      },
      {
        onSuccess: () => {
          setStatusMessage(`${item.name} quantity updated to ${newQty}`);
        },
        onError: () => {
          setStatusMessage(`Failed to update ${item.name} quantity`);
        },
      }
    );
  };

  // Add inventory item to shopping cart
  const handleAddPantryItemToCart = (item: InventoryItem) => {
    addToCartMutation.mutate(
      {
        itemName: item.name,
        quantity: 1,
        householdId,
      },
      {
        onSuccess: () => {
          setStatusMessage(`Added ${item.name} to shopping cart`);
        },
        onError: () => {
          setStatusMessage(`Failed to add ${item.name} to shopping cart`);
        },
      }
    );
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
      onError: () => {
        setStatusMessage('Failed to sync low stock items to shopping cart');
      },
    });
  };

  // Quick-Pick Staple handler
  const handleQuickAddStaple = (stapleName: string, quantity: number, unit?: string) => {
    if (!householdId) {
      toast.error('No active household selected');
      return;
    }
    const itemName = unit ? `${stapleName} (${unit})` : stapleName;
    addToCartMutation.mutate(
      {
        itemName,
        quantity,
        householdId,
      },
      {
        onSuccess: () => {
          setStatusMessage(`Added ${itemName} to shopping cart`);
        },
        onError: () => {
          setStatusMessage(`Failed to add ${itemName} to shopping cart`);
        },
      }
    );
  };

  // Inline one-off grocery item handler
  const handleInlineAddGroceryItem = (itemName: string, quantity: number) => {
    if (!householdId) {
      toast.error('No active household selected');
      return;
    }
    addToCartMutation.mutate(
      {
        itemName,
        quantity,
        householdId,
      },
      {
        onSuccess: () => {
          setStatusMessage(`Added ${quantity} × ${itemName} to shopping cart`);
        },
        onError: () => {
          setStatusMessage(`Failed to add ${itemName} to shopping cart`);
        },
      }
    );
  };

  // Delete cart item handler
  const handleDeleteCartItem = (cartItemId: string) => {
    if (!householdId) return;
    const deletedItem = cartItems.find((item) => item.shoppingCartId === cartItemId);
    deleteCartItemMutation.mutate(
      {
        cartItemId,
        householdId,
      },
      {
        onSuccess: () => {
          setStatusMessage('Removed item from shopping cart');
          if (deletedItem) {
            toast('Removed from cart', {
              description: deletedItem.itemName,
              action: {
                label: 'Undo',
                onClick: () => {
                  addToCartMutation.mutate({
                    itemName: deletedItem.itemName,
                    quantity: deletedItem.quantity,
                    householdId,
                  });
                },
              },
            });
          }
        },
        onError: () => {
          setStatusMessage('Failed to remove item from shopping cart');
        },
      }
    );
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
    <div className="w-full max-w-[1220px] mx-auto space-y-6 pb-28 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {statusMessage}
      </div>

      {/* 1. Header Sub-bar & Context Bar */}
      <PantrySubHeader
        householdName={householdName}
        memberCount={householdId ? memberCount : undefined}
        totalItemCount={
          householdId && !isInventoryLoading && !isInventoryError
            ? inventoryItems.length
            : undefined
        }
        lowStockCount={
          householdId && !isInventoryLoading && !isInventoryError ? lowStockItems.length : undefined
        }
        cartItemCount={householdId ? cartItems.length : undefined}
        onAddCustomItem={handleOpenAddDrawer}
        onScrollToCart={handleScrollToCart}
        disabled={!householdId}
      />

      {!householdId ? (
        <Card className="p-8 sm:p-10 gap-2 rounded-xl border border-border shadow-none text-center">
          <Home className="w-9 h-9 text-muted-foreground/60 mx-auto" aria-hidden="true" />
          <h2 className="font-display font-bold text-base sm:text-lg text-foreground">
            Select or create a household first
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            Switch to a household from the header or create one to track shared pantry supplies and
            grocery runs.
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* 1. Stitch Pantry V2 Top Row: 7-col Stock Health & Staples | 5-col Next Grocery Run (Cart) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 min-w-0 flex flex-col">
              {isInventoryLoading ? (
                <div
                  aria-busy="true"
                  aria-label="Loading restock overview"
                  className="h-48 w-full rounded-xl bg-surface-container motion-safe:animate-pulse"
                />
              ) : (
                !isInventoryError && (
                  <RestockCommandApron
                    lowStockItems={lowStockItems}
                    isSyncing={syncLowStockMutation.isPending}
                    shopperName={shopperName}
                    onSyncAllToCart={handleSyncAllToCart}
                    onQuickAddStaple={handleQuickAddStaple}
                  />
                )
              )}
            </div>

            <div ref={shoppingCardRef} className="lg:col-span-5 min-w-0 flex flex-col">
              {isCartLoading ? (
                <InventoryShoppingSkeleton />
              ) : isCartError ? (
                <Card
                  role="alert"
                  className="p-6 rounded-xl border border-border shadow-none text-center space-y-3"
                >
                  <p className="font-display font-semibold text-base text-destructive">
                    Could not load shopping cart.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void refetchCart()}
                    className="min-h-11 px-4 rounded-lg text-sm font-medium cursor-pointer"
                  >
                    Retry
                  </Button>
                </Card>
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

          {/* 2. Stitch Pantry V2 Full-Width Bottom Section: Tracked Supplies Ledger */}
          <div className="w-full min-w-0">
            {isInventoryLoading ? (
              <InventoryPantrySkeleton />
            ) : isInventoryError ? (
              <Card
                role="alert"
                className="p-8 rounded-xl border border-border shadow-none text-center space-y-3"
              >
                <p className="font-display font-semibold text-base text-destructive">
                  Could not load pantry items.
                </p>
                <p className="text-xs text-muted-foreground">
                  Please check your connection and try again.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void refetchInventory()}
                  className="min-h-11 px-4 rounded-lg text-sm font-medium cursor-pointer"
                >
                  Retry
                </Button>
              </Card>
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
        </div>
      )}

      {/* Floating Action Button (mobile/tablet rapid addition only; header has Add item on desktop) */}
      {householdId && (
        <Button
          type="button"
          size="icon"
          onClick={handleOpenAddDrawer}
          aria-label="Add custom supply item"
          className="rm-press lg:hidden fixed bottom-24 right-4 sm:right-6 w-14 h-14 min-h-14 min-w-14 rounded-xl shadow-md z-40 transition-opacity hover:opacity-90 group cursor-pointer"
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
