import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Database, Download, FilterX, Workflow } from 'lucide-react';
import type { CorrelationStatus, LogSource, SecurityEvent, Severity, TimeRange } from '@/types';
import { useEvents } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { ChipGroup, SearchInput, Select, toggleIn } from '@/components/ui/Form';
import { DemoNotice, PageHeader } from '@/components/ui/Misc';
import { ErrorState, LoadingBlock } from '@/components/ui/States';
import { Badge } from '@/components/ui/Badge';
import { logColumns } from '@/components/events/eventColumns';
import { EventDrawer, PIPELINE, pipelineProgress } from '@/components/events/EventDrawer';
import { SEVERITIES } from '@/utils/severity';
import { inRange } from '@/utils/analytics';
import { downloadCsv } from '@/utils/download';

const SOURCES: LogSource[] = ['Authentication', 'Network', 'Endpoint', 'Application', 'Database'];
const CORR: CorrelationStatus[] = ['Correlated', 'Pending', 'Uncorrelated'];

/**
 * Advanced search syntax: free text plus optional field:value tokens,
 * e.g. `user:m.ortiz ip:203.0.113 device:FS-CLAIMS lsass`.
 */
function matches(e: SecurityEvent, query: string) {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  return tokens.every((tok) => {
    const [field, ...rest] = tok.split(':');
    const val = rest.join(':');
    if (val) {
      switch (field) {
        case 'user':
          return e.username.toLowerCase().includes(val);
        case 'ip':
          return e.sourceIp.includes(val) || e.destinationIp.includes(val);
        case 'src':
          return e.sourceIp.includes(val);
        case 'dst':
          return e.destinationIp.includes(val);
        case 'device':
        case 'host':
          return e.device.toLowerCase().includes(val);
        case 'incident':
          return (e.incidentId ?? '').toLowerCase().includes(val);
        case 'mitre':
          return (e.mitre ?? '').toLowerCase().includes(val);
        case 'type':
          return e.eventType.toLowerCase().includes(val);
      }
    }
    return [e.id, e.eventType, e.description, e.username, e.sourceIp, e.destinationIp, e.device, e.incidentId ?? '', e.mitre ?? ''].some((f) =>
      f.toLowerCase().includes(tok),
    );
  });
}

export default function SecurityEvents() {
  const [params] = useSearchParams();
  const events = useEvents();
  const [q, setQ] = useState(params.get('q') ?? '');
  const query = useDebounce(q);
  const [sev, setSev] = useState<Severity[]>([]);
  const [src, setSrc] = useState<LogSource[]>([]);
  const [corr, setCorr] = useState<CorrelationStatus[]>([]);
  const [range, setRange] = useState<TimeRange | 'all'>('all');
  const [selected, setSelected] = useState<SecurityEvent | null>(null);

  const rows = useMemo(
    () =>
      (events.data ?? []).filter(
        (e) =>
          (!sev.length || sev.includes(e.severity)) &&
          (!src.length || src.includes(e.source)) &&
          (!corr.length || corr.includes(e.correlation)) &&
          (range === 'all' || inRange(e.timestamp, range)) &&
          (!query || matches(e, query)),
      ),
    [events.data, sev, src, corr, range, query],
  );

  const stageCounts = useMemo(() => PIPELINE.map((_, i) => rows.filter((e) => pipelineProgress(e) > i).length), [rows]);
  const filtersActive = !!(q || sev.length || src.length || corr.length || range !== 'all');

  const exportCsv = () =>
    downloadCsv(
      rows,
      [
        { key: 'id', label: 'event_id' },
        { key: 'timestamp', label: 'timestamp' },
        { key: 'source', label: 'source' },
        { key: 'eventType', label: 'event_type' },
        { key: 'username', label: 'username' },
        { key: 'sourceIp', label: 'source_ip' },
        { key: 'destinationIp', label: 'destination_ip' },
        { key: 'device', label: 'device' },
        { key: 'description', label: 'description' },
        { key: 'severity', label: 'severity' },
        { key: 'correlation', label: 'correlation' },
        { key: 'incidentId', label: 'incident_id' },
      ],
      `cybercortex-events-demo-${new Date().toISOString().slice(0, 10)}.csv`,
    );

  return (
    <div>
      <PageHeader
        icon={Database}
        title="Security Events & Log Management"
        description="Search, filter and inspect normalised events from all log sources."
        actions={
          <Button variant="primary" icon={<Download size={15} />} onClick={exportCsv} disabled={!rows.length}>
            Export CSV ({rows.length.toLocaleString()})
          </Button>
        }
      />
      <DemoNotice />

      <Card title="Event processing pipeline" subtitle="Events from the current filter that have completed each stage" action={<Workflow size={15} className="text-accent" />}>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {PIPELINE.map((stage, i) => (
            <li key={stage} className="relative rounded-xl border border-line bg-base p-3">
              <p className="label">
                {i + 1}. {stage}
              </p>
              <p className="mt-1 font-mono text-lg font-semibold">{stageCounts[i].toLocaleString()}</p>
              <p className="text-[11px] text-subtle">
                {stage === 'Correlation' ? 'linked to incidents' : stage === 'Enrichment' ? 'asset + intel context added' : 'events processed'}
              </p>
            </li>
          ))}
        </ol>
      </Card>

      <Card className="mt-4" bodyClassName="p-2 sm:p-3">
        <div className="mb-3 space-y-3 px-1">
          <div className="grid gap-3 md:grid-cols-[1fr_180px_auto]">
            <SearchInput value={q} onChange={setQ} placeholder="Search… supports user:  ip:  device:  incident:  mitre:  type:" label="Advanced event search" />
            <Select label="Time range" value={range} onChange={(e) => setRange(e.target.value as TimeRange | 'all')}>
              <option value="all">All time (30 days)</option>
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </Select>
            <Button
              variant="ghost"
              icon={<FilterX size={15} />}
              disabled={!filtersActive}
              onClick={() => {
                setQ('');
                setSev([]);
                setSrc([]);
                setCorr([]);
                setRange('all');
              }}
            >
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <ChipGroup label="Severity" options={SEVERITIES} selected={sev} onToggle={(v) => setSev((s) => toggleIn(s, v))} />
            <ChipGroup label="Source" options={SOURCES} selected={src} onToggle={(v) => setSrc((s) => toggleIn(s, v))} />
            <ChipGroup label="Correlation" options={CORR} selected={corr} onToggle={(v) => setCorr((s) => toggleIn(s, v))} />
          </div>
          <p className="text-xs text-subtle">
            <Badge tone="neutral">{rows.length.toLocaleString()}</Badge> of {(events.data?.length ?? 0).toLocaleString()} events match
          </p>
        </div>
        {events.isLoading ? (
          <LoadingBlock rows={10} />
        ) : events.isError ? (
          <ErrorState error={events.error} onRetry={() => events.refetch()} />
        ) : (
          <DataTable rows={rows} columns={logColumns} rowKey={(e) => e.id} onRowClick={setSelected} initialSort={{ key: 'timestamp', dir: 'desc' }} />
        )}
      </Card>
      <EventDrawer event={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
