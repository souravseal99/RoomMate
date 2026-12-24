export type StockStatus = 'out' | 'low' | 'ok';

export interface StockMetrics {
  status: StockStatus;
  /** Stock level relative to the minimum threshold, clamped to 0..100. */
  percent: number;
}

/**
 * Computes stock status and percentage relative to the item's minimum threshold.
 * - `quantity === 0` -> out of stock (0%)
 * - `lowThreshold === 0` -> in stock (100%, avoids division by zero)
 * - `quantity < lowThreshold` -> running low (`round(quantity / lowThreshold * 100)%`)
 * - `quantity >= lowThreshold` -> in stock (clamped to 100%)
 */
export function computeStockMetrics(quantity: number, lowThreshold: number): StockMetrics {
  const safeQuantity = Number.isFinite(quantity) ? Math.max(0, quantity) : 0;
  const safeThreshold = Number.isFinite(lowThreshold) ? Math.max(0, lowThreshold) : 0;

  if (safeQuantity === 0) {
    return { status: 'out', percent: 0 };
  }

  if (safeThreshold === 0) {
    return { status: 'ok', percent: 100 };
  }

  const status: StockStatus = safeQuantity < safeThreshold ? 'low' : 'ok';
  const percent = Math.min(100, Math.round((safeQuantity / safeThreshold) * 100));

  return { status, percent };
}
