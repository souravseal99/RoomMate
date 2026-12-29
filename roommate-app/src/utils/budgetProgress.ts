export function getBudgetProgress(spent: number, total: number) {
  const percent =
    Number.isFinite(spent) && Number.isFinite(total) && total > 0
      ? Math.round((Math.max(spent, 0) / total) * 100)
      : 0;

  return { percent, progress: Math.min(percent, 100) };
}
