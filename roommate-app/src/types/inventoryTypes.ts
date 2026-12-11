import type { ExpenseResponse } from '@/types/expenseTypes';

export interface ShoppingCartCheckoutInput {
  purchasedItemIds: string[];
  amount: number;
  description: string;
  splitWithMemberIds?: string[];
}

export interface ShoppingCartCheckoutResult {
  expense: ExpenseResponse;
  purchasedCount: number;
  restockedCount: number;
}

export interface ShoppingCartCheckoutResponse {
  message: string;
  data: ShoppingCartCheckoutResult;
}

export interface InventoryItem {
  inventoryItemId: string;
  name: string;
  quantity: number;
  lowThreshold: number;
  threshold?: number;
  unit?: string;
  category?: string;
  householdId?: string;
  createdAt?: string;
  updatedAt?: string;
  lastUpdated?: string;
}

export interface ShoppingCartItem {
  shoppingCartId: string;
  itemName: string;
  quantity: number;
  householdId?: string;
  isPurchased?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateInventoryItemInput {
  name: string;
  quantity: number;
  lowThreshold: number;
  householdId: string;
}

export interface UpdateInventoryItemInput {
  name?: string;
  quantity?: number;
  lowThreshold?: number;
}

export interface CreateCartItemInput {
  itemName: string;
  quantity: number;
  householdId: string;
}

export interface UpdateCartItemInput {
  quantity?: number;
}
