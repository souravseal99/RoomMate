import { useState } from 'react';
import { MessageSquare, Mail, Copy, Check, Users, Link2 } from 'lucide-react';
import useHousehold from '@/hooks/useHousehold';
import { useSuggestedMembersQuery } from '@/hooks/queries/useHouseholdQueries';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { QRCodeSVG } from '@/components/ui/qrcode';
import { toast } from 'sonner';

export function InvitesNetworksTab() {
  const { activeHousehold } = useHousehold();
  const { data: suggestedMembers = [], isLoading: isLoadingSuggested } = useSuggestedMembersQuery();
  const [copied, setCopied] = useState(false);

  const inviteCode = activeHousehold?.inviteCode?.trim() || '';
  const joinUrl = inviteCode
    ? `${window.location.origin}/join?code=${encodeURIComponent(inviteCode)}`
    : '';

  const handleCopy = async () => {
    if (!inviteCode) {
      toast.info('Passkey is not available yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      toast.success('Household passkey copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy passkey automatically.');
    }
  };

  const handleCopyLink = async () => {
    if (!joinUrl) {
      toast.info('Invite link is not available yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(joinUrl);
      toast.success('Instant onboarding link copied to clipboard!');
    } catch {
      toast.error('Unable to copy invite link automatically.');
    }
  };

  const handleWhatsAppShare = () => {
    if (!joinUrl) return;
    const text = encodeURIComponent(
      `Hey! Join our flat "${activeHousehold?.name || 'Our Space'}" on RoomMate to manage shared expenses, chores, and groceries: ${joinUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const handleEmailShare = (recipientEmail?: string, recipientName?: string) => {
    if (!joinUrl) return;
    const greeting = recipientName ? `Hey ${recipientName}!` : 'Hey!';
    const subject = encodeURIComponent(
      `Join ${activeHousehold?.name || 'Our Household'} on RoomMate`
    );
    const body = encodeURIComponent(
      `${greeting}\n\nHere is the onboarding link to join our space on RoomMate:\n${joinUrl}\n\nPasskey: ${inviteCode}\n\nLooking forward to having you!`
    );
    window.location.href = `mailto:${recipientEmail || ''}?subject=${subject}&body=${body}`;
  };

  const handleCopyInviteForMember = async (recipientName?: string) => {
    if (!inviteCode || !joinUrl) {
      toast.info('Invite code is not available yet.');
      return;
    }
    const greeting = recipientName ? `Hey ${recipientName}!` : 'Hey!';
    const text = `${greeting} Join our flat "${activeHousehold?.name || 'Our Space'}" on RoomMate using code: ${inviteCode}\nDirect link: ${joinUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied invite message for ${recipientName || 'roommate'}`);
    } catch {
      toast.error('Unable to copy invite message automatically.');
    }
  };

  return (
    <Card className="@container bg-card rounded-2xl p-5 sm:p-6 shadow-xs border-border flex flex-col gap-6 w-full motion-safe:animate-in motion-safe:fade-in duration-200">
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Household passkey copied to clipboard' : ''}
      </span>
      {/* Header */}
      <CardHeader className="p-0 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-4 space-y-0">
        <div>
          <CardTitle className="font-bold text-lg text-foreground font-display tracking-tight">
            <h2>Multi-Channel Invite Engine</h2>
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Invite incoming flatmates or reconnect with trusted roomies from previous spaces.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleCopyLink}
          disabled={!joinUrl}
          className="px-4 py-2 min-h-[44px] h-auto rounded-full bg-primary text-primary-foreground font-bold text-xs shadow-xs hover:bg-primary/90 motion-safe:active:scale-95 transition-all self-start md:self-auto cursor-pointer border-b-2 border-primary-fixed-dim flex items-center gap-1.5 disabled:opacity-50"
        >
          <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Copy Instant Join Link</span>
        </Button>
      </CardHeader>

      <CardContent className="p-0">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left QR Box (5 cols) */}
          <Card className="md:col-span-5 bg-surface-container p-6 rounded-xl border-border/80 flex flex-col items-center justify-center text-center gap-4 shadow-xs">
            <CardContent className="p-0 flex flex-col items-center justify-center text-center gap-4 w-full">
              {joinUrl ? (
                <div className="w-48 h-48 bg-white rounded-2xl p-3 shadow-md border border-border/60 flex items-center justify-center">
                  <QRCodeSVG value={joinUrl} size={168} className="w-full h-full" />
                </div>
              ) : (
                <div className="w-48 h-48 bg-surface-container-high rounded-2xl p-4 border border-dashed border-border flex items-center justify-center text-xs text-muted-foreground font-mono">
                  Passkey pending
                </div>
              )}

              <div className="flex flex-col gap-1 max-w-xs">
                <h3 className="font-bold text-xs text-foreground font-display">
                  {activeHousehold?.name || 'Household'} Instant Onboarding
                </h3>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Scan with phone camera or RoomMate client for instant membership.
                </p>
              </div>

              {inviteCode && (
                <div className="flex items-center gap-2 bg-card border border-border pl-3.5 pr-1 py-1 min-h-[44px] rounded-full shadow-xs">
                  <span className="text-xs font-mono font-bold text-primary tracking-wider select-all">
                    Passkey: {inviteCode}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleCopy}
                    aria-label={copied ? 'Passkey copied' : 'Copy household passkey'}
                    className="w-9 h-9 min-w-[36px] min-h-[36px] rounded-full text-muted-foreground hover:text-foreground hover:bg-surface-container transition-colors cursor-pointer p-0"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Right Sharing Channels & Past Flatmates (7 cols) */}
          <div className="md:col-span-7 flex flex-col gap-5">
            <h3 className="font-bold text-xs text-foreground font-display">
              Direct Share Channels
            </h3>

            <div className="grid grid-cols-1 @lg:grid-cols-2 gap-3">
              {/* WhatsApp */}
              <Button
                type="button"
                variant="outline"
                disabled={!joinUrl}
                onClick={handleWhatsAppShare}
                className="p-3.5 h-auto bg-surface-container hover:bg-surface-container-high rounded-xl border-border flex items-center justify-start gap-3 transition-all text-left cursor-pointer motion-safe:active:scale-95 min-h-[44px]"
              >
                <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <MessageSquare className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-xs text-foreground truncate">
                    WhatsApp Group Link
                  </span>
                  <span className="text-[10px] text-muted-foreground truncate font-mono">
                    Post deep-link to group chat
                  </span>
                </div>
              </Button>

              {/* Email Pack */}
              <Button
                type="button"
                variant="outline"
                disabled={!joinUrl}
                onClick={() => handleEmailShare()}
                className="p-3.5 h-auto bg-surface-container hover:bg-surface-container-high rounded-xl border-border flex items-center justify-start gap-3 transition-all text-left cursor-pointer motion-safe:active:scale-95 min-h-[44px]"
              >
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-xs">
                  <Mail className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-xs text-foreground truncate">
                    Email Onboarding Pack
                  </span>
                  <span className="text-[10px] text-muted-foreground truncate font-mono">
                    Send join link and passkey
                  </span>
                </div>
              </Button>
            </div>

            {/* Past Flatmates Discovery */}
            <h3 className="font-bold text-xs text-foreground font-display pt-2">
              Familiar Flatmates from Past Spaces
            </h3>

            <div className="flex flex-col gap-2.5">
              {isLoadingSuggested ? (
                <div className="p-4 text-center text-xs text-muted-foreground font-mono">
                  Loading suggestions...
                </div>
              ) : suggestedMembers.length > 0 ? (
                suggestedMembers.map((sm) => {
                  const initials = sm.name
                    ? sm.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()
                    : sm.email.slice(0, 2).toUpperCase();

                  return (
                    <Card
                      key={sm.userId}
                      className="bg-surface-container-low p-3.5 rounded-xl border-border shadow-xs"
                    >
                      <CardContent className="p-0 flex items-center justify-between gap-3 w-full">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar className="w-9 h-9 rounded-full shrink-0 shadow-xs border border-border">
                            <AvatarFallback className="bg-surface-container-high text-foreground font-bold text-xs font-mono">
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-xs text-foreground truncate">
                              {sm.name || sm.email}
                            </span>
                            <span className="text-[11px] text-muted-foreground truncate font-mono">
                              {sm.sharedHouseholds?.length > 0
                                ? `Co-lived in ${sm.sharedHouseholds.join(', ')}`
                                : sm.email}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={!inviteCode}
                            onClick={() => handleCopyInviteForMember(sm.name)}
                            aria-label={`Copy invite message for ${sm.name || 'flatmate'}`}
                            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full text-muted-foreground hover:text-foreground hover:bg-surface-container cursor-pointer"
                            title="Copy invite text"
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!joinUrl}
                            onClick={() => handleEmailShare(sm.email, sm.name)}
                            className="px-3.5 py-1.5 min-h-[44px] h-auto rounded-full bg-surface-container hover:bg-primary hover:text-primary-foreground font-semibold text-xs text-foreground transition-all shrink-0 cursor-pointer motion-safe:active:scale-95 border-border"
                          >
                            Email
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <Card className="bg-surface-container-low p-4 rounded-xl border-border/80 shadow-xs text-center flex flex-col items-center gap-1.5">
                  <Users className="w-6 h-6 text-primary mb-1" />
                  <span className="font-bold text-xs text-foreground">
                    No Past Co-Residents Found
                  </span>
                  <p className="text-[11px] text-muted-foreground max-w-sm">
                    As you live in multiple households, former flatmates will automatically appear
                    here for quick invites to new spaces.
                  </p>
                </Card>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default InvitesNetworksTab;
