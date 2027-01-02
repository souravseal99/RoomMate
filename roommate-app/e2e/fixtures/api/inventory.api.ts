import type { APIRequestContext } from '@playwright/test';
import { authHeaders, type AuthedApiUser } from './auth.api';

export async function createInventoryItemViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser,
  householdId: string,
  name: string,
  quantity = 1,
  lowThreshold = 2
): Promise<string> {
  const res = await user.api.post('/inventory/add', {
    headers: authHeaders(user),
    data: {
      householdId,
      name,
      quantity,
      lowThreshold,
    },
  });
  if (!res.ok()) {
    throw new Error(`Create inventory item failed (${res.status()}): ${await res.text()}`);
  }
  const body = await res.json();
  return (body?.data?.itemId ?? body?.data?.item?.itemId) as string;
}

export async function addCartItemViaApi(
  _unused: APIRequestContext,
  user: AuthedApiUser,
  householdId: string,
  itemName: string,
  quantity = 1
): Promise<string> {
  const res = await user.api.post('/shopping-cart/add', {
    headers: authHeaders(user),
    data: {
      householdId,
      itemName,
      quantity,
    },
  });
  if (!res.ok()) {
    throw new Error(`Add cart item failed (${res.status()}): ${await res.text()}`);
  }
  const body = await res.json();
  return (body?.data?.shoppingCartId ?? body?.data?.cartItem?.shoppingCartId) as string;
}
