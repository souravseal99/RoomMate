import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { QRCodeSVG } from '@/components/ui/qrcode';
import type { ChoreItem } from '@/types/choreTypes';
import type { HouseholdResponse } from '@/types/householdTypes';
import './fridge-poster.css';

import { HOUSE_CHARTER } from '@/utils/houseCharter';

interface Props {
  household: HouseholdResponse;
  chores: ChoreItem[];
}

export default function FridgePosterPrintView({ household, chores }: Props) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closePreview = () => {
    dialogRef.current?.close();
    setOpen(false);
    setIncludeWifi(false);
    setIncludeInvite(false);
    setLandlord('');
    setPlumber('');
    triggerRef.current?.focus();
  };
  useEffect(() => {
    if (open && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [open]);
  const [includeWifi, setIncludeWifi] = useState(false);
  const [includeInvite, setIncludeInvite] = useState(false);
  const joinUrl = `${window.location.origin}/join?code=${encodeURIComponent(household.inviteCode)}`;
  const [landlord, setLandlord] = useState('');
  const [plumber, setPlumber] = useState('');
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  const last = new Date(end);
  last.setDate(end.getDate() - 1);
  const format = (date: Date) =>
    date.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  const rota = chores
    .filter((chore) => {
      const due = new Date(chore.nextDue);
      return chore.householdId === household.householdId && due >= start && due < end;
    })
    .sort((a, b) => new Date(a.nextDue).getTime() - new Date(b.nextDue).getTime());

  return (
    <>
      <Button
        type="button"
        variant="outline"
        ref={triggerRef}
        onClick={() => {
          setLandlord(household.settings?.landlordContact || '');
          setPlumber(household.settings?.plumberContact || '');
          setOpen(true);
        }}
      >
        <Printer className="w-4 h-4" /> Print for Fridge
      </Button>
      {open &&
        createPortal(
          <dialog
            ref={dialogRef}
            className="fridge-poster-overlay"
            aria-label="Fridge poster preview"
            onCancel={(event) => {
              event.preventDefault();
              closePreview();
            }}
          >
            <div className="fridge-poster-controls">
              <label>
                <input
                  type="checkbox"
                  checked={includeWifi}
                  onChange={(event) => setIncludeWifi(event.target.checked)}
                />{' '}
                Include Wi-Fi details on printed copy
              </label>
              <p>Only include credentials if everyone who can see the poster may use them.</p>
              {household.inviteCode && (
                <label>
                  <input
                    type="checkbox"
                    checked={includeInvite}
                    onChange={(event) => setIncludeInvite(event.target.checked)}
                  />{' '}
                  Include household invitation (anyone with the code may attempt to join)
                </label>
              )}
              <label>
                Landlord contact (optional)
                <input value={landlord} onChange={(event) => setLandlord(event.target.value)} />
              </label>
              <label>
                Plumber contact (optional)
                <input value={plumber} onChange={(event) => setPlumber(event.target.value)} />
              </label>
              <Button type="button" onClick={() => window.print()}>
                Print / Save as PDF
              </Button>
              <Button type="button" variant="outline" onClick={closePreview}>
                Close preview
              </Button>
            </div>
            <article className="fridge-poster-sheet">
              <header>
                <h1>{household.name}</h1>
                <p>House Charter &amp; Weekly Chore Rota</p>
                <p>
                  {format(start)} – {format(last)}, {last.getFullYear()}
                </p>
              </header>
              {includeInvite && household.inviteCode && (
                <section>
                  <h2>Join this household</h2>
                  {new TextEncoder().encode(joinUrl).length <= 105 && (
                    <QRCodeSVG value={joinUrl} size={120} level="L" includeMargin />
                  )}
                  <p>Invite code: {household.inviteCode}</p>
                  <p>Join at {window.location.origin}/join</p>
                </section>
              )}
              {includeWifi && (
                <section>
                  <h2>Wi-Fi</h2>
                  <p>Network: {household.settings?.wifiSsid || 'Not configured'}</p>
                  <p>Password: {household.settings?.wifiPassword || 'Not configured'}</p>
                </section>
              )}
              <section>
                <h2>Emergency contacts</h2>
                <p>Landlord: {landlord || '________________'}</p>
                <p>Plumber: {plumber || '________________'}</p>
              </section>
              <section>
                <h2>House Charter</h2>
                <ol>
                  {HOUSE_CHARTER.map((rule) => (
                    <li key={rule.title}>
                      <strong>{rule.title}:</strong> {rule.description}
                    </li>
                  ))}
                </ol>
              </section>
              <section>
                <h2>This week's chores</h2>
                {rota.length === 0 ? (
                  <p>No chores scheduled this week.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Day</th>
                        <th>Chore</th>
                        <th>Assignee</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rota.map((chore) => (
                        <tr key={chore.choreId}>
                          <td>{format(new Date(chore.nextDue))}</td>
                          <td>{chore.description}</td>
                          <td>{chore.assignedToName || 'Unassigned'}</td>
                          <td>{chore.completed ? 'Done' : 'Pending'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            </article>
          </dialog>,
          document.body
        )}
    </>
  );
}
