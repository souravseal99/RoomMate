import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ChoreItem } from '@/types/choreTypes';
import type { HouseholdResponse } from '@/types/householdTypes';
import './fridge-poster.css';

export const HOUSE_CHARTER = [
  'Quiet hours: 11:00 PM – 8:00 AM on weekdays.',
  'Wash dishes within 24 hours of meal prep.',
  'Log shared expenses within 48 hours with receipt details.',
];

interface Props {
  household: HouseholdResponse;
  chores: ChoreItem[];
}

export default function FridgePosterPrintView({ household, chores }: Props) {
  const [open, setOpen] = useState(false);
  const [includeWifi, setIncludeWifi] = useState(false);
  const [landlord, setLandlord] = useState('');
  const [plumber, setPlumber] = useState('');
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  const last = new Date(end);
  last.setDate(end.getDate() - 1);
  const format = (date: Date) => date.toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
  });
  const rota = chores.filter((chore) => {
    const due = new Date(chore.nextDue);
    return chore.householdId === household.householdId && due >= start && due < end;
  }).sort((a, b) => new Date(a.nextDue).getTime() - new Date(b.nextDue).getTime());

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(!open)}>
        <Printer className="w-4 h-4" /> Print for Fridge
      </Button>
      {open && createPortal(
        <section className="fridge-poster-overlay" aria-label="Fridge poster preview">
          <div className="fridge-poster-controls">
            <label><input type="checkbox" checked={includeWifi}
              onChange={(event) => setIncludeWifi(event.target.checked)} /> Include Wi-Fi details on printed copy</label>
            <p>Only include credentials if everyone who can see the poster may use them.</p>
            <label>Landlord contact (optional)<input value={landlord} onChange={(event) => setLandlord(event.target.value)} /></label>
            <label>Plumber contact (optional)<input value={plumber} onChange={(event) => setPlumber(event.target.value)} /></label>
            <Button type="button" onClick={() => window.print()}>Print / Save as PDF</Button>
            <Button type="button" variant="outline" onClick={() => {
              setOpen(false); setIncludeWifi(false); setLandlord(''); setPlumber('');
            }}>Close preview</Button>
          </div>
          <article className="fridge-poster-sheet">
            <header><h1>{household.name}</h1><p>House Charter &amp; Weekly Chore Rota</p><p>{format(start)} – {format(last)}, {last.getFullYear()}</p></header>
            {includeWifi && <section><h2>Wi-Fi</h2><p>Network: {household.settings?.wifiSsid || 'Not configured'}</p><p>Password: {household.settings?.wifiPassword || 'Not configured'}</p></section>}
            <section><h2>Emergency contacts</h2><p>Landlord: {landlord || '________________'}</p><p>Plumber: {plumber || '________________'}</p></section>
            <section><h2>House Charter</h2><ol>{HOUSE_CHARTER.map((rule) => <li key={rule}>{rule}</li>)}</ol></section>
            <section><h2>This week's chores</h2>
              {rota.length === 0 ? <p>No chores scheduled this week.</p> : <table>
                <thead><tr><th>Day</th><th>Chore</th><th>Assignee</th><th>Status</th></tr></thead>
                <tbody>{rota.map((chore) => <tr key={chore.choreId}><td>{format(new Date(chore.nextDue))}</td><td>{chore.description}</td><td>{chore.assignedToName || 'Unassigned'}</td><td>{chore.completed ? 'Done' : 'Pending'}</td></tr>)}</tbody>
              </table>}
            </section>
          </article>
        </section>, document.body)}
    </>
  );
}
