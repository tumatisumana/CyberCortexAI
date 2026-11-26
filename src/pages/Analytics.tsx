import { useMemo, useState } from 'react';
import { BarChart3, Download, Link2, ShieldAlert, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { LogSource, Severity, TimeRange } from '@/types';
import { useAgents, useEvents, useIncidents } from '@/hooks/useApi';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ChipGroup, toggleIn } from '@/components/ui/Form';
import { DemoNotice, PageHeader, StatCard } from '@/components/ui/Misc';
import { Segmented } from '@/components/ui/Tabs';
import { Skeleton } from '@/components/ui/States';
import { CategoryBarChart, ChartTooltip, EventTimelineChart, RankedBarChart, SeverityDonut, SeverityStackChart } from '@/components/charts/Charts';
import { bucketEvents, inRange, severityCounts } from '@/utils/analytics';
import { CHART_COLORS, INCIDENT_STATUSES, SEVERITIES, chartTheme, severityColor, severityFromScore } from '@/utils/severity';
import { ASSETS, DEMO_NOW, HOUR } from '@/data/assets';
import { getTechnique } from '@/data/mitre';
import { downloadJson } from '@/utils/download';

const SOURCES: LogSource[] = ['Authentication', 'Network', 'Endpoint', 'Application', 'Database'];
const RANGES: { id: TimeRange; label: string }[] = [
  { id: '24h', label: '24h' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
];

export default function Analytics() {
  const events = useEvents();
  const incidents = useIncidents();
  const agents = useAgents();
  const [range, setRange] = useState<TimeRange>('7d');
  const [src, setSrc] = useState<LogSource[]>([]);
  const [sev, setSev] = useState<Severity[]>([]);

  const filtered = useMemo(
    () => (events.data ?? []).filter((e) => (!src.length || src.includes(e.source)) && (!sev.length || sev.includes(e.severity))),
    [events.data, src, sev],
  );
  const ranged = useMemo(() => filtered.filter((e) => inRange(e.timestamp, range)), [filtered, range]);
  const buckets = useMemo(() => bucketEvents(filtered, range), [filtered, range]);
  const incs = useMemo(() => (incidents.data ?? []).filter((i) => (!sev.length || sev.includes(i.severity)) && inRange(i.detectedAt, '30d')), [incidents.data, sev]);

  const bySource = SOURCES.map((s) => ({ name: s, value: ranged.filter((e) => e.source === s).length }));
  const statusData = INCIDENT_STATUSES.map((s) => ({ name: s, value: incs.filter((i) => i.status === s).length }));

  const techniqueFreq = useMemo(() => {
    const m = new Map<string, number>();
    ranged.forEach((e) => e.mitre && m.set(e.mitre, (m.get(e.mitre) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, n]) => ({ name: `${id} ${getTechnique(id).name.split(':')[0]}`.slice(0, 28), value: n }));
  }, [ranged]);

  // Incidents detected per week over the last 5 weeks, by severity.
  const incidentTrend = useMemo(
    () =>
      Array.from({ length: 5 }, (_, w) => {
        const end = DEMO_NOW - (4 - w) * 7 * 24 * HOUR;
        const start = end - 7 * 24 * HOUR;
        const inWeek = incs.filter((i) => {
          const t = new Date(i.detectedAt).getTime();
          return t > start && t <= end;
        });
        const row: Record<string, number | string> = { week: w === 4 ? 'This week' : `${4 - w}w ago` };
        SEVERITIES.forEach((s) => (row[s] = inWeek.filter((i) => i.severity === s).length));
        return row;
      }),
    [incs],
  );

  const agentMetrics = (agents.data ?? []).map((a) => ({ name: a.name.replace(' Agent', ''), value: a.executions.length }));

  const assetRisk = useMemo(() => {
    return ASSETS.map((a) => {
      const related = (incidents.data ?? []).filter((i) => i.affectedAssets.includes(a.hostname) && !['Resolved', 'Closed'].includes(i.status));
      const hiEvents = ranged.filter((e) => e.device === a.hostname && (e.severity === 'High' || e.severity === 'Critical')).length;
      const score = Math.min(100, Math.max(0, ...related.map((i) => i.riskScore)) + hiEvents * 2);
      return { name: a.hostname, value: score };
    })
      .filter((a) => a.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [incidents.data, ranged]);

  const correlated = ranged.filter((e) => e.correlation === 'Correlated').length;
  const hc = ranged.filter((e) => e.severity === 'High' || e.severity === 'Critical').length;
  const users = new Set(ranged.map((e) => e.username)).size;
  const loading = events.isLoading || incidents.isLoading;

  return (
    <div>
      <PageHeader
        icon={BarChart3}
        title="Security Analytics"
        description="Trends and distributions computed from the same dataset that powers every other page."
        actions={
          <Button icon={<Download size={15} />} onClick={() => downloadJson({ range, filters: { sources: src, severities: sev }, bySource, severity: severityCounts(ranged), statusData, techniqueFreq, assetRisk }, `cybercortex-analytics-${range}.json`)}>
            Export data
          </Button>
        }
      />
      <DemoNotice />

      <div className="card mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 p-3">
        <Segmented label="Time range" options={RANGES} value={range} onChange={setRange} />
        <ChipGroup label="Log source" options={SOURCES} selected={src} onToggle={(v) => setSrc((s) => toggleIn(s, v))} />
        <ChipGroup label="Severity" options={SEVERITIES} selected={sev} onToggle={(v) => setSev((s) => toggleIn(s, v))} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard loading={loading} label="Events in view" value={ranged.length.toLocaleString()} icon={BarChart3} />
        <StatCard loading={loading} label="High + Critical share" value={`${ranged.length ? Math.round((hc / ranged.length) * 100) : 0}%`} icon={ShieldAlert} tone="crit" />
        <StatCard loading={loading} label="Correlated to incidents" value={`${correlated} (${ranged.length ? ((correlated / ranged.length) * 100).toFixed(1) : 0}%)`} icon={Link2} tone="violet" />
        <StatCard loading={loading} label="Distinct accounts" value={users} icon={Users} tone="ok" />
      </div>

      {loading ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : (
        <>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Card title="Security events over time"><EventTimelineChart data={buckets} /></Card>
            <Card title="Events by severity over time"><SeverityStackChart data={buckets} /></Card>
          </div>
          <div className="mt-4 grid gap-4 xl:grid-cols-3">
            <Card title="Threat severity distribution"><SeverityDonut data={severityCounts(ranged)} /></Card>
            <Card title="Log source distribution"><CategoryBarChart data={bySource} height={220} /></Card>
            <Card title="Incident status breakdown" subtitle="Incidents detected in the last 30 days"><CategoryBarChart data={statusData} height={220} /></Card>
          </div>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Card title="Incident trends" subtitle="Incidents detected per week, by severity">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={incidentTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="week" stroke={chartTheme.axis} tick={{ fill: chartTheme.axis, fontSize: 11 }} tickLine={false} />
                  <YAxis stroke={chartTheme.axis} tick={{ fill: chartTheme.axis, fontSize: 11 }} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                  <Legend formatter={(v) => <span style={{ color: '#A3B3C9', fontSize: 12 }}>{v}</span>} />
                  {(['Low', 'Medium', 'High', 'Critical'] as Severity[]).map((s) => (
                    <Bar key={s} dataKey={s} stackId="a" fill={severityColor[s]} stroke="#111E32" isAnimationActive={false} maxBarSize={48} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Attack technique frequency" subtitle="Events mapped to ATT&CK in the selected range">
              {techniqueFreq.length ? <RankedBarChart data={techniqueFreq} color={CHART_COLORS[2]} valueLabel="Events" /> : <p className="py-16 text-center text-sm text-subtle">No ATT&CK-mapped events in this range.</p>}
            </Card>
          </div>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Card title="Agent activity metrics" subtitle="Executions recorded per agent (demo history)">
              <RankedBarChart data={agentMetrics} color={CHART_COLORS[0]} valueLabel="Executions" />
            </Card>
            <Card title="Asset risk distribution" subtitle="Top assets: open-incident risk + 2 pts per high/critical event in range">
              <RankedBarChart data={assetRisk} colorBy={(name) => severityColor[severityFromScore(assetRisk.find((a) => a.name === name)!.value)]} valueLabel="Risk" />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
