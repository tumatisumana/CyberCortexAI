import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, BrainCircuit, CheckCircle2, LayoutDashboard, Server, ShieldAlert, Siren, Zap } from 'lucide-react';
import type { SecurityEvent, TimeRange } from '@/types';
import { useAgents, useEvents, useIncidents, useOverview } from '@/hooks/useApi';
import { useLiveStream } from '@/hooks/useLiveStream';
import { Card } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { DemoNotice, LiveIndicator, PageHeader, RiskMeter, StatCard } from '@/components/ui/Misc';
import { Segmented } from '@/components/ui/Tabs';
import { MitreTag, SeverityBadge, StatusBadge } from '@/components/ui/Badge';
import { ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States';
import { EventTimelineChart, RankedBarChart, SeverityDonut } from '@/components/charts/Charts';
import { liveColumns } from '@/components/events/eventColumns';
import { EventDrawer } from '@/components/events/EventDrawer';
import { AGENT_ICON } from '@/components/agents/agentMeta';
import { bucketEvents, inRange, severityCounts, windowTrend } from '@/utils/analytics';
import { getTechnique } from '@/data/mitre';
import { formatNumber, timeAgo } from '@/utils/format';
import { DEMO_NOW } from '@/data/assets';
import { useAppStore } from '@/store/useAppStore';

const RANGES: { id: TimeRange; label: string }[] = [
  { id: '24h', label: '24 hours' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
];

export default function Dashboard() {
  const overview = useOverview();
  const events = useEvents();
  const incidents = useIncidents();
  const agents = useAgents();
  const navigate = useNavigate();
  const [range, setRange] = useState<TimeRange>('24h');
  const [selected, setSelected] = useState<SecurityEvent | null>(null);
  const autostart = useAppStore((s) => s.settings.liveStreamAutostart);
  const live = useLiveStream({ running: autostart, max: 40 });

  const all = events.data ?? [];
  const ranged = useMemo(() => all.filter((e) => inRange(e.timestamp, range)), [all, range]);
  const buckets = useMemo(() => bucketEvents(all, range), [all, range]);
  const sev = useMemo(() => severityCounts(ranged), [ranged]);
  const trend = useMemo(() => windowTrend(all, 24), [all]);
  const techniques = useMemo(() => {
    const counts = new Map<string, number>();
    (incidents.data ?? []).forEach((i) => i.mitre.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
    all.forEach((e) => e.mitre && counts.set(e.mitre, (counts.get(e.mitre) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [all, incidents.data]);
  const liveRows = useMemo(() => [...live.events, ...all.slice(0, 20)].slice(0, 40), [live.events, all]);

  const o = overview.data;
  return (
    <div>
      <PageHeader
        icon={LayoutDashboard}
        title="Security Command Center"
        description={`Consolidated view of events, detections, incidents and agent activity. Dataset anchored at ${new Date(DEMO_NOW).toUTCString().replace('GMT', 'UTC')}.`}
        actions={<LiveIndicator label="Live demo stream" paused={!autostart} />}
      />
      <DemoNotice />

      {overview.isError ? (
        <Card><ErrorState error={overview.error} onRetry={() => overview.refetch()} /></Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <StatCard loading={!o} label="Total Security Events" value={o && formatNumber(o.totalEvents)} icon={Activity} trend={{ value: `${Math.abs(trend.pct).toFixed(1)}% vs prev 24h`, up: trend.pct >= 0, good: trend.pct < 0 }} />
          <StatCard loading={!o} label="Active Threats" value={o?.activeThreats} icon={ShieldAlert} tone="warn" status={<span className="text-subtle">detections open</span>} />
          <StatCard loading={!o} label="Critical Incidents" value={o?.criticalIncidents} icon={Siren} tone="crit" status={<span className="inline-flex items-center gap-1 text-red-300"><span className="live-dot" /> needs action</span>} />
          <StatCard loading={!o} label="Resolved Incidents" value={o?.resolvedIncidents} icon={CheckCircle2} tone="ok" status={<span className="text-subtle">resolved or closed</span>} />
          <StatCard loading={!o} label="Monitored Assets" value={o?.monitoredAssets} icon={Server} tone="violet" status={<span className="text-subtle">across 5 log sources</span>} />
          <StatCard loading={!o} label="AI Agents Online" value={o && `${o.agentsOnline}/${o.agentsTotal}`} icon={BrainCircuit} status={<span className="text-emerald-300">all healthy</span>} />
        </div>
      )}

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          title="Threat Activity Timeline"
          subtitle="Security events over time · demo dataset"
          action={<Segmented label="Time range" options={RANGES} value={range} onChange={setRange} />}
        >
          {events.isLoading ? <Skeleton className="h-[260px] w-full" /> : events.isError ? <ErrorState error={events.error} onRetry={() => events.refetch()} /> : <EventTimelineChart data={buckets} />}
        </Card>
        <Card title="Threat Severity Distribution" subtitle={`Events in the last ${RANGES.find((r) => r.id === range)!.label}`}>
          {events.isLoading ? <Skeleton className="h-[200px] w-full" /> : <SeverityDonut data={sev} />}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          title="Live Security Events"
          subtitle="Newest first · rows marked SIM come from the in-browser simulator"
          action={<Link to="/monitoring" className="text-xs text-accent hover:underline">Open live monitoring →</Link>}
          bodyClassName="p-2 sm:p-3"
        >
          {events.isLoading ? <LoadingBlock rows={6} /> : <DataTable rows={liveRows} columns={liveColumns} rowKey={(e) => e.id} onRowClick={setSelected} pageSize={8} />}
        </Card>
        <Card title="AI Agent Activity" subtitle="Status of the six specialised agents" action={<Link to="/agents" className="text-xs text-accent hover:underline">Agent center →</Link>}>
          {agents.isLoading ? (
            <LoadingBlock rows={6} />
          ) : (
            <ul className="space-y-3">
              {agents.data?.map((a) => {
                const Icon = AGENT_ICON[a.id];
                return (
                  <li key={a.id} className="flex items-start gap-3">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line bg-card-2 text-accent">
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium">{a.name}</p>
                        <StatusBadge status={a.status} />
                      </div>
                      <p className="truncate text-xs text-subtle">{a.currentTask}</p>
                      <p className="text-[11px] text-subtle">Last activity {timeAgo(a.lastExecution, DEMO_NOW)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Recent Incidents" action={<Link to="/incidents" className="text-xs text-accent hover:underline">All incidents →</Link>} bodyClassName="p-2 sm:p-3">
          {incidents.isLoading ? (
            <LoadingBlock rows={5} />
          ) : (
            <DataTable
              rows={incidents.data ?? []}
              rowKey={(i) => i.id}
              onRowClick={(i) => navigate(`/incidents/${i.id}`)}
              pageSize={6}
              columns={[
                { key: 'id', header: 'Incident', render: (i) => <span className="font-mono text-xs text-accent">{i.id}</span> },
                { key: 'category', header: 'Threat category', render: (i) => <span className="text-fg">{i.category}</span> },
                { key: 'primaryAsset', header: 'Affected asset', hideBelow: 'md', render: (i) => <span className="font-mono text-xs">{i.primaryAsset}</span> },
                { key: 'severity', header: 'Severity', render: (i) => <SeverityBadge severity={i.severity} />, hideBelow: 'sm' },
                { key: 'riskScore', header: 'Risk', render: (i) => <RiskMeter score={i.riskScore} /> },
                { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} /> },
              ]}
            />
          )}
        </Card>
        <Card title="Attack Technique Overview" subtitle="Top observed MITRE ATT&CK techniques (correlated events + incident mappings)" action={<Zap size={15} className="text-violet-300" />}>
          {events.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <>
              <RankedBarChart data={techniques.map(([id, n]) => ({ name: `${id} ${getTechnique(id).name.split(':')[0]}`.slice(0, 26), value: n }))} valueLabel="Observations" />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {techniques.slice(0, 6).map(([id]) => (
                  <MitreTag key={id} id={id} />
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      <EventDrawer event={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
