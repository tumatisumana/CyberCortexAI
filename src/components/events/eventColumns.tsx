import { Link } from 'react-router-dom';
import type { Column } from '@/components/ui/DataTable';
import { Badge, SeverityBadge, StatusBadge } from '@/components/ui/Badge';
import type { SecurityEvent } from '@/types';
import { formatDateTime, formatTime } from '@/utils/format';

const mono = (v: string) => <span className="font-mono text-xs text-fg">{v}</span>;

export const liveColumns: Column<SecurityEvent>[] = [
  { key: 'timestamp', header: 'Time', render: (e) => <span className="font-mono text-xs">{formatTime(e.timestamp)}</span> },
  { key: 'id', header: 'Event ID', render: (e) => <span className="flex items-center gap-1.5">{mono(e.id)}{e.simulated && <Badge tone="warn">SIM</Badge>}</span> },
  { key: 'source', header: 'Source', hideBelow: 'md' },
  { key: 'sourceIp', header: 'Source IP', render: (e) => mono(e.sourceIp), hideBelow: 'lg' },
  { key: 'destinationIp', header: 'Destination IP', render: (e) => mono(e.destinationIp), hideBelow: 'xl' },
  { key: 'eventType', header: 'Event type', render: (e) => <span className="text-fg">{e.eventType}</span> },
  { key: 'severity', header: 'Severity', render: (e) => <SeverityBadge severity={e.severity} /> },
  { key: 'status', header: 'Status', render: (e) => <StatusBadge status={e.status} />, hideBelow: 'sm' },
];

export const logColumns: Column<SecurityEvent>[] = [
  { key: 'id', header: 'Event ID', render: (e) => mono(e.id) },
  { key: 'timestamp', header: 'Timestamp', render: (e) => <span className="whitespace-nowrap font-mono text-xs">{formatDateTime(e.timestamp)}</span> },
  { key: 'source', header: 'Source', hideBelow: 'md' },
  { key: 'username', header: 'Username', render: (e) => mono(e.username), hideBelow: 'lg' },
  { key: 'sourceIp', header: 'Source IP', render: (e) => mono(e.sourceIp), hideBelow: 'lg' },
  { key: 'destinationIp', header: 'Dest. IP', render: (e) => mono(e.destinationIp), hideBelow: 'xl' },
  { key: 'device', header: 'Device', hideBelow: 'xl' },
  { key: 'description', header: 'Description', sortable: false, render: (e) => <span className="line-clamp-1 max-w-xs text-fg" title={e.description}>{e.eventType} — {e.description}</span> },
  { key: 'severity', header: 'Severity', render: (e) => <SeverityBadge severity={e.severity} /> },
  {
    key: 'correlation',
    header: 'Correlation',
    render: (e) =>
      e.incidentId ? (
        <Link to={`/incidents/${e.incidentId}`} onClick={(ev) => ev.stopPropagation()} className="font-mono text-xs text-accent hover:underline">
          {e.incidentId}
        </Link>
      ) : (
        <StatusBadge status={e.correlation} />
      ),
  },
];
