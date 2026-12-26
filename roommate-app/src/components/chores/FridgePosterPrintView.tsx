import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { getWeeklyRota, formatPosterDate as format } from './FridgePosterPrintViewHelper';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { QRCodeSVG } from '@/components/ui/qrcode';
import type { ChoreItem } from '@/types/choreTypes';
import type { HouseholdResponse } from '@/types/householdTypes';

import { HOUSE_CHARTER } from '@/utils/houseCharter';

interface FridgePosterPrintViewProps {
  household: HouseholdResponse;
  chores: ChoreItem[];
}

export default function FridgePosterPrintView({ household, chores }: FridgePosterPrintViewProps) {
  const [open, setOpen] = useState(false);
  const [includeWifi, setIncludeWifi] = useState(false);
  const [includeInvite, setIncludeInvite] = useState(false);
  const [landlord, setLandlord] = useState('');
  const [plumber, setPlumber] = useState('');

  useEffect(() => {
    if (!open) return;
    const classes = [
      'print:!overflow-visible',
      'print:[&>*:not([data-slot=dialog-content])]:!hidden',
    ];
    document.body.classList.add(...classes);
    return () => document.body.classList.remove(...classes);
  }, [open]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    setIncludeWifi(false);
    setIncludeInvite(false);
    setLandlord(next ? household.settings?.landlordContact || '' : '');
    setPlumber(next ? household.settings?.plumberContact || '' : '');
  };

  const joinUrl = `${window.location.origin}/join?code=${encodeURIComponent(household.inviteCode)}`;
  const { start, last, rota } = getWeeklyRota(chores, household.householdId);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <Printer className="size-4" /> Print for Fridge
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl print:!static print:!block print:!max-h-none print:!w-auto print:!max-w-none print:!translate-x-0 print:!translate-y-0 print:!overflow-visible print:!border-0 print:!p-0 print:!shadow-none print:!bg-white"
      >
        <DialogTitle className="print:hidden">Fridge poster preview</DialogTitle>
        <DialogDescription className="print:hidden">
          Choose the details to include on your printed copy.
        </DialogDescription>
            <div className="grid gap-3 print:hidden [&_label]:flex [&_label]:flex-wrap [&_label]:items-center [&_label]:gap-2">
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
                <Input value={landlord} onChange={(event) => setLandlord(event.target.value)} />
              </label>
              <label>
                Plumber contact (optional)
                <Input value={plumber} onChange={(event) => setPlumber(event.target.value)} />
              </label>
              <Button type="button" onClick={() => window.print()}>
                Print / Save as PDF
              </Button>
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Close preview
              </Button>
            </div>
            <article className="mx-auto w-full max-w-3xl bg-white p-4 font-sans text-[11pt] leading-[1.4] text-black [overflow-wrap:anywhere] print:max-w-none print:p-0 [&_h2]:mt-3 [&_h2]:mb-1 [&_h2]:text-[14pt] [&_h2]:font-bold print:[&_h2]:break-after-avoid [&_th]:border [&_td]:border [&_th]:border-neutral-600 [&_td]:border-neutral-600 [&_th]:p-1.5 [&_td]:p-1.5 [&_th]:text-left print:[&_tr]:break-inside-avoid print:[&_thead]:table-header-group">
              <header className="border-b-2 border-black pb-2 text-center">
                <h1 className="text-[22pt] font-bold">{household.name}</h1>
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
                <ol className="list-decimal pl-6">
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
                  <table className="w-full table-fixed border-collapse">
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
      </DialogContent>
    </Dialog>
  );
}
