export const EXPENSE_SPLIT_MODES = {
  EQUAL: 'EQUAL',
  CUSTOM: 'CUSTOM',
} as const;

export const CART_ITEM_QUANTITY = {
  DEFAULT: 1,
  MIN: 1,
  MAX: 99,
} as const;

export const INVENTORY_EVENTS = {
  REFRESH_SHOPPING_CART: 'refreshShoppingCart',
} as const;

export const dispatchRefreshShoppingCart = () => {
  window.dispatchEvent(new CustomEvent(INVENTORY_EVENTS.REFRESH_SHOPPING_CART));
};
