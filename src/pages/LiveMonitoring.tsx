import { useEffect, useMemo, useState } from 'react';
import { Eraser, Pause, Play, Radio } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { LogSource, SecurityEvent, Severity } from '@/types';
import { useLiveStream } from '@/hooks/useLiveStream';
import { useDebounce } from '@/hooks/useDebounce';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { ChipGroup, SearchInput, Select, toggleIn } from '@/components/ui/Form';
import { DemoNotice, LiveIndicator, PageHeader } from '@/components/ui/Misc';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/States';
import { CategoryBarChart, ChartTooltip, SeverityDonut } from '@/components/charts/Charts';
import { liveColumns } from '@/components/events/eventColumns';
import { EventDrawer } from '@/components/events/EventDrawer';
import { CHART_COLORS, SEVERITIES, chartTheme } from '@/utils/severity';
import { severityCounts } from '@/utils/analytics';
import { useAppStore } from '@/store/useAppStore';

const SOURCES: LogSource[] = ['Authentication', 'Network', 'Endpoint', 'Application', 'Database'];
const WINDOWS = [
  { id: '5', label: 'Last 5 minutes' },
  { id: '15', label: 'Last 15 minutes' },
  { id: '60', label: 'Last 60 minutes' },
  { id: 'all', label: 'Entire session' },
];

export default function LiveMonitoring() {
  const autostart = useAppStore((s) => s.settings.liveStreamAutostart);
  const speed = useAppStore((s) => s.settings.simulationSpeed);
  const [running, setRunning] = useState(autostart);
  const stream = useLiveStream({ running, max: 500, seed: 18 });
  const [q, setQ] = useState('');
  const query = useDebounce(q);
  const [sev, setSev] = useState<Severity[]>([]);
  const [src, setSrc] = useState<LogSource[]>([]);
  const [win, setWin] = useState('15');
  const [selected, setSelected] = useState<SecurityEvent | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);

  const filtered = useMemo(() => {
    const s = query.trim().toLowerCase();
    return stream.events.filter(
      (e) =>
        (!sev.length || sev.includes(e.severity)) &&
        (!src.length || src.includes(e.source)) &&
        (win === 'all' || now - new Date(e.timestamp).getTime() <= Number(win) * 60_000) &&
        (!s || [e.id, e.eventType, e.username, e.sourceIp, e.destinationIp, e.device].some((f) => f.toLowerCase().includes(s))),
    );
  }, [stream.events, sev, src, win, query, now]);

  // Rolling event rate in 10-second bins over the last 3 minutes.
  const rate = useMemo(() => {
    const bins = 18;
    const size = 10_000;
    const start = now - bins * size;
    const rows = Array.from({ length: bins }, (_, i) => ({ t: `-${(bins - i) * 10}s`, Events: 0, 'High + Critical': 0 }));
    filtered.forEach((e) => {
      const ts = new Date(e.timestamp).getTime();
      if (ts < start) return;
      const i = Math.min(bins - 1, Math.floor((ts - start) / size));
      rows[i].Events++;
      if (e.severity === 'High' || e.severity === 'Critical') rows[i]['High + Critical']++;
    });
    return rows;
  }, [filtered, now]);

  const bySource = useMemo(() => SOURCES.map((s) => ({ name: s, value: filtered.filter((e) => e.source === s).length })), [filtered]);

  return (
    <div>
      <PageHeader
        icon={Radio}
        title="Live Security Monitoring"
        description="Streaming-style SOC view across authentication, network, endpoint, application and database logs."
        actions={
          <>
            <LiveIndicator label={`Streaming · ${speed}× speed`} paused={!running} />
            <Button variant={running ? 'secondary' : 'primary'} icon={running ? <Pause size={15} /> : <Play size={15} />} onClick={() => setRunning((r) => !r)}>
              {running ? 'Pause' : 'Resume'}
            </Button>
            <Button variant="ghost" icon={<Eraser size={15} />} onClick={stream.clear}>
              Clear
            </Button>
          </>
        }
      />
      <DemoNotice>Simulated stream: events are generated in your browser by a deterministic simulator and labelled “SIM”. They are not collected from real systems.</DemoNotice>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Event rate" subtitle="Events per 10 seconds, last 3 minutes (respects filters)">
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={rate} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
              <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="t" stroke={chartTheme.axis} tick={{ fill: chartTheme.axis, fontSize: 11 }} tickLine={false} interval={2} />
              <YAxis stroke={chartTheme.axis} tick={{ fill: chartTheme.axis, fontSize: 11 }} tickLine={false} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="Events" stroke={CHART_COLORS[0]} fill={CHART_COLORS[0]} fillOpacity={0.15} strokeWidth={2} isAnimationActive={false} />
              <Area type="monotone" dataKey="High + Critical" stroke="#EF4444" fill="#EF4444" fillOpacity={0.12} strokeWidth={2} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Severity in view">
          <SeverityDonut data={severityCounts(filtered)} height={160} />
        </Card>
      </div>

      <Card className="mt-4" title="Events by log source" subtitle="Current filtered view">
        <CategoryBarChart data={bySource} height={180} />
      </Card>

      <Card
        className="mt-4"
        title={
          <span className="flex items-center gap-2">
            Event stream <Badge tone="neutral">{filtered.length} shown</Badge>
          </span>
        }
        bodyClassName="p-2 sm:p-3"
      >
        <div className="mb-3 grid gap-3 px-1 lg:grid-cols-[1fr_auto]">
          <SearchInput value={q} onChange={setQ} placeholder="Search event ID, user, IP, device…" />
          <Select label="Time range" value={win} onChange={(e) => setWin(e.target.value)} className="lg:w-48">
            {WINDOWS.map((w) => (
              <option key={w.id} value={w.id}>
                {w.label}
              </option>
            ))}
          </Select>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 lg:col-span-2">
            <ChipGroup label="Severity filter" options={SEVERITIES} selected={sev} onToggle={(v) => setSev((s) => toggleIn(s, v))} />
            <ChipGroup label="Event source filter" options={SOURCES} selected={src} onToggle={(v) => setSrc((s) => toggleIn(s, v))} />
          </div>
        </div>
        <DataTable
          rows={filtered}
          columns={liveColumns}
          rowKey={(e) => e.id}
          onRowClick={setSelected}
          empty={<EmptyState title={running ? 'Waiting for matching events…' : 'Stream paused'} hint="Adjust filters or resume the simulation." />}
        />
      </Card>
      <EventDrawer event={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
