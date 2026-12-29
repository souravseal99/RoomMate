import { useState } from 'react';
import { Check } from 'lucide-react';

type PreviewTab = 'bills' | 'chores' | 'pantry';

interface PreviewChore {
  id: string;
  title: string;
  due: string;
  done: boolean;
}

interface PreviewPantryItem {
  id: string;
  name: string;
  status: string;
  inCart: boolean;
}

const TABS: { id: PreviewTab; label: string }[] = [
  { id: 'bills', label: 'Bills' },
  { id: 'chores', label: 'Chores' },
  { id: 'pantry', label: 'Pantry' },
];

const INITIAL_CHORES: PreviewChore[] = [
  { id: 'dishes', title: 'Empty dishwasher', due: 'Today', done: false },
  { id: 'trash', title: 'Take out recycling', due: 'Today', done: true },
  { id: 'plants', title: 'Water balcony plants', due: 'Tomorrow', done: false },
];

const INITIAL_PANTRY: PreviewPantryItem[] = [
  { id: 'milk', name: 'Oat milk', status: 'Low', inCart: true },
  { id: 'oil', name: 'Olive oil', status: 'Out', inCart: false },
  { id: 'soap', name: 'Dish soap', status: 'Low', inCart: false },
];

export function AuthSidePanel() {
  const [tab, setTab] = useState<PreviewTab>('bills');
  const [groceriesSettled, setGroceriesSettled] = useState(false);
  const [chores, setChores] = useState<PreviewChore[]>(INITIAL_CHORES);
  const [pantry, setPantry] = useState<PreviewPantryItem[]>(INITIAL_PANTRY);

  const toggleChore = (id: string) =>
    setChores((prev) => prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c)));

  const togglePantry = (id: string) =>
    setPantry((prev) => prev.map((p) => (p.id === id ? { ...p, inCart: !p.inCart } : p)));

  const openBalance = groceriesSettled ? 0 : 28.5;

  return (
    <section className="flex flex-col gap-6 max-w-lg" aria-label="About RoomMate">
      <div className="flex flex-col gap-2.5">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-foreground">
          One calm home for shared living.
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          Bills, chores, and pantry staples in sync with your roommates. Tap below to try how it
          works.
        </p>
      </div>

      {/* Interactive mini preview of core RoomMate flows */}
      <div className="rounded-2xl bg-card border border-border p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Preview features"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container"
          >
            {TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`min-h-11 px-3.5 rounded-full text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-muted-foreground shrink-0">Sample preview</span>
        </div>

        <div className="min-h-[172px] flex flex-col justify-between gap-3">
          {tab === 'bills' && (
            <>
              <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-border">
                <span className="text-sm text-muted-foreground">Your share due</span>
                <span className="font-display text-2xl font-semibold tabular-nums text-foreground">
                  ${openBalance.toFixed(2)}
                </span>
              </div>
              <ul className="flex flex-col divide-y divide-border">
                <li className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">Weekly groceries</p>
                    <p className="text-xs text-muted-foreground">Split 3 ways</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-medium tabular-nums text-foreground">$28.50</span>
                    <button
                      type="button"
                      onClick={() => setGroceriesSettled((s) => !s)}
                      aria-pressed={groceriesSettled}
                      className={`min-h-11 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        groceriesSettled
                          ? 'bg-primary-container text-foreground'
                          : 'bg-primary text-primary-foreground hover:opacity-90'
                      }`}
                    >
                      {groceriesSettled ? 'Settled · Undo' : 'Settle'}
                    </button>
                  </div>
                </li>
                <li className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">Home internet</p>
                    <p className="text-xs text-muted-foreground">Paid on time</p>
                  </div>
                  <span className="text-sm font-medium tabular-nums text-muted-foreground">
                    $18.00
                  </span>
                </li>
              </ul>
            </>
          )}

          {tab === 'chores' && (
            <ul className="flex flex-col divide-y divide-border">
              {chores.map((chore) => (
                <li key={chore.id} className="py-1.5">
                  <button
                    type="button"
                    onClick={() => toggleChore(chore.id)}
                    aria-pressed={chore.done}
                    className="w-full min-h-11 flex items-center justify-between gap-3 text-left rounded-lg px-1 cursor-pointer hover:bg-surface-container/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors motion-safe:transition-transform ${
                          chore.done
                            ? 'bg-primary border-primary text-primary-foreground motion-safe:scale-105'
                            : 'border-input bg-background'
                        }`}
                        aria-hidden="true"
                      >
                        {chore.done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </span>
                      <span
                        className={`text-sm font-medium truncate ${
                          chore.done ? 'line-through text-muted-foreground' : 'text-foreground'
                        }`}
                      >
                        {chore.title}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {chore.done ? 'Done' : chore.due}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {tab === 'pantry' && (
            <ul className="flex flex-col divide-y divide-border">
              {pantry.map((item) => (
                <li key={item.id} className="py-1.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.status} stock</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePantry(item.id)}
                    aria-pressed={item.inCart}
                    className={`min-h-11 px-3.5 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      item.inCart
                        ? 'bg-primary-container text-foreground'
                        : 'bg-surface-container text-foreground hover:bg-surface-container-high'
                    }`}
                  >
                    {item.inCart ? 'In list' : 'Add to list'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
