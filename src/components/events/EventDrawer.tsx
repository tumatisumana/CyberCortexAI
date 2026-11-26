import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import type { SecurityEvent } from '@/types';
import { Drawer } from '@/components/ui/Drawer';
import { Badge, MitreTag, SeverityBadge, StatusBadge } from '@/components/ui/Badge';
import { JsonViewer, KeyValue } from '@/components/ui/Misc';
import { Tabs } from '@/components/ui/Tabs';
import { toRawEvent } from '@/data/events';
import { incidentById } from '@/data/incidents';
import { assetByHost } from '@/data/assets';
import { getTechnique } from '@/data/mitre';
import { formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';

export const PIPELINE = ['Collection', 'Parsing', 'Normalization', 'Validation', 'Enrichment', 'Correlation'] as const;

/** How far an event has progressed through the processing pipeline. */
export function pipelineProgress(e: SecurityEvent) {
  if (e.correlation === 'Correlated') return 6;
  if (e.correlation === 'Pending') return 5;
  return e.severity === 'Low' ? 4 : 5;
}

export function PipelineStages({ event }: { event?: SecurityEvent }) {
  const done = event ? pipelineProgress(event) : 6;
  return (
    <ol className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="Event processing pipeline">
      {PIPELINE.map((stage, i) => {
        const complete = i < done;
        return (
          <li key={stage} className="flex items-center gap-1.5">
            <span className={cn('inline-flex items-center gap-1 rounded-md border px-2 py-1', complete ? 'border-accent/40 bg-accent/10 text-fg' : 'border-line text-subtle')}>
              {complete ? <CheckCircle2 size={12} className="text-accent" /> : <Circle size={12} />}
              {stage}
            </span>
            {i < PIPELINE.length - 1 && <ArrowRight size={12} className="text-subtle" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

function normalized(e: SecurityEvent) {
  const asset = assetByHost.get(e.device);
  return {
    event_id: e.id,
    timestamp_utc: e.timestamp,
    log_source: e.source.toLowerCase(),
    event_type: e.eventType,
    severity: e.severity.toLowerCase(),
    user: e.username,
    src_ip: e.sourceIp,
    dst_ip: e.destinationIp,
    host: e.device,
    enrichment: {
      asset_criticality: asset?.criticality ?? 'unknown',
      business_service: asset?.service ?? 'unknown',
      src_scope: e.sourceIp.startsWith('10.') ? 'internal' : 'external',
      mitre_technique: e.mitre ?? null,
    },
    correlation: { status: e.correlation.toLowerCase(), incident_id: e.incidentId ?? null },
    simulated: e.simulated ?? false,
  };
}

type Tab = 'details' | 'normalized' | 'raw' | 'related';

export function EventDrawer({ event, onClose }: { event: SecurityEvent | null; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('details');
  const incident = event?.incidentId ? incidentById.get(event.incidentId) : undefined;
  return (
    <Drawer
      open={!!event}
      onClose={() => {
        setTab('details');
        onClose();
      }}
      title={event ? `${event.id} · ${event.eventType}` : ''}
      subtitle={
        event && (
          <span className="flex flex-wrap items-center gap-2">
            {formatDateTime(event.timestamp)} <SeverityBadge severity={event.severity} />
            {event.simulated ? <Badge tone="warn">Simulated stream</Badge> : <Badge tone="warn">Demo dataset</Badge>}
          </span>
        )
      }
    >
      {event && (
        <div className="space-y-5">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'details', label: 'Details' },
              { id: 'normalized', label: 'Normalized' },
              { id: 'raw', label: 'Raw JSON' },
              { id: 'related', label: 'Related incidents', count: incident ? 1 : 0 },
            ]}
          />
          {tab === 'details' && (
            <>
              <p className="text-sm text-muted">{event.description}</p>
              <KeyValue
                items={[
                  ['Event source', event.source],
                  ['Username', <span className="font-mono">{event.username}</span>],
                  ['Source IP', <span className="font-mono">{event.sourceIp}</span>],
                  ['Destination IP', <span className="font-mono">{event.destinationIp}</span>],
                  ['Device', event.device],
                  ['Status', <StatusBadge status={event.status} />],
                  ['Correlation', <StatusBadge status={event.correlation} />],
                  ['MITRE ATT&CK', event.mitre ? <span className="flex items-center gap-2"><MitreTag id={event.mitre} /> <span className="text-xs text-subtle">{getTechnique(event.mitre).name}</span></span> : '—'],
                ]}
              />
              <div>
                <p className="label mb-2">Processing pipeline</p>
                <PipelineStages event={event} />
              </div>
            </>
          )}
          {tab === 'normalized' && <JsonViewer data={normalized(event)} />}
          {tab === 'raw' && <JsonViewer data={toRawEvent(event)} />}
          {tab === 'related' &&
            (incident ? (
              <Link to={`/incidents/${incident.id}`} className="block rounded-xl border border-line p-4 hover:border-accent/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm text-accent">{incident.id}</span>
                  <SeverityBadge severity={incident.severity} />
                </div>
                <p className="mt-1 text-sm text-fg">{incident.title}</p>
                <p className="mt-1 text-xs text-subtle">
                  {incident.eventIds.length} correlated events · risk {incident.riskScore}
                </p>
              </Link>
            ) : (
              <p className="text-sm text-subtle">This event has not been correlated with an incident.</p>
            ))}
        </div>
      )}
    </Drawer>
  );
}
