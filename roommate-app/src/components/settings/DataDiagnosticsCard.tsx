import { Activity, Download, FileCode, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface DataDiagnosticsCardProps {
  householdName: string;
  activeHouseholdId: string;
  isExportingCsv: boolean;
  isExportingJson: boolean;
  isCheckingPing: boolean;
  healthStatus: { status: string; latencyMs: number } | null;
  onExport: (format: 'csv' | 'json') => void;
  onCheckPing: () => void;
  onClearCache: () => void;
}

export function DataDiagnosticsCard({
  householdName,
  activeHouseholdId,
  isExportingCsv,
  isExportingJson,
  isCheckingPing,
  healthStatus,
  onExport,
  onCheckPing,
  onClearCache,
}: Readonly<DataDiagnosticsCardProps>) {
  return (
    <>
      <Card className="rounded-3xl p-6 bg-card border-border shadow-xs gap-4">
        <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
          <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Download className="w-4 h-4 stroke-[2.2]" />
          </span>
          <div>
            <h2 className="font-display font-bold text-base text-foreground">
              Data Portability &amp; Backups
            </h2>
            <p className="text-xs text-muted-foreground">Download historical household records</p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed pt-1">
          Download your complete communal ledger including expenses, splits, settlements, and chores
          history for {householdName}.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={isExportingCsv || !activeHouseholdId}
            onClick={() => onExport('csv')}
            className="min-h-[44px] rounded-xl font-bold text-xs gap-2 border-border bg-card hover:bg-surface-container cursor-pointer active:scale-95"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>{isExportingCsv ? 'Exporting...' : 'Export CSV'}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isExportingJson || !activeHouseholdId}
            onClick={() => onExport('json')}
            className="min-h-[44px] rounded-xl font-bold text-xs gap-2 border-border bg-card hover:bg-surface-container cursor-pointer active:scale-95"
          >
            <FileCode className="w-4 h-4 text-primary" />
            <span>{isExportingJson ? 'Exporting...' : 'Export JSON'}</span>
          </Button>
        </div>
      </Card>

      <Card className="rounded-3xl p-6 bg-card border-border shadow-xs gap-4">
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 stroke-[2.2]" />
            </span>
            <div>
              <h2 className="font-display font-bold text-base text-foreground">
                Diagnostics &amp; Cache
              </h2>
              <p className="text-xs text-muted-foreground">
                System health and local state troubleshooting
              </p>
            </div>
          </div>

          {healthStatus && (
            <Badge
              variant="outline"
              className={`text-[10px] font-bold ${
                healthStatus.status === 'healthy'
                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                  : 'bg-destructive/10 text-destructive border-destructive/30'
              }`}
            >
              {healthStatus.latencyMs}ms Ping
            </Badge>
          )}
        </div>

        <div className="space-y-3 pt-1">
          <div className="p-3.5 rounded-xl bg-surface-container-low border border-border/50 flex items-center justify-between text-xs">
            <div>
              <p className="font-bold text-foreground">API Server Latency</p>
              <p className="text-[11px] text-muted-foreground">Check connection responsiveness</p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={isCheckingPing}
              onClick={onCheckPing}
              className="min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer active:scale-95"
            >
              {isCheckingPing ? 'Pinging...' : 'Check Ping'}
            </Button>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-container-low border border-border/50 flex items-center justify-between text-xs">
            <div>
              <p className="font-bold text-foreground">Clear Local Cache</p>
              <p className="text-[11px] text-muted-foreground">
                Purge cached records &amp; reload fresh data
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={onClearCache}
              className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-destructive hover:bg-destructive/10 border-border cursor-pointer active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Purge &amp; Reload
            </Button>
          </div>
        </div>
      </Card>
    </>
  );
}
