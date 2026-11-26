import { useState } from 'react';
import { RotateCcw, Settings as SettingsIcon, ShieldCheck, Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAppStore, type AccentName, type ThemeName } from '@/store/useAppStore';
import { useAgents } from '@/hooks/useApi';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, Select, Toggle } from '@/components/ui/Form';
import { PageHeader } from '@/components/ui/Misc';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Segmented } from '@/components/ui/Tabs';
import { API_BASE_URL, DEMO_MODE, ENDPOINTS } from '@/services/api';
import { cn } from '@/utils/cn';

const THEMES: { id: ThemeName; label: string; swatch: string[] }[] = [
  { id: 'midnight', label: 'Midnight Navy', swatch: ['#080F1E', '#0D1729', '#111E32'] },
  { id: 'obsidian', label: 'Obsidian', swatch: ['#07090D', '#0C0F15', '#11151D'] },
  { id: 'contrast', label: 'High Contrast', swatch: ['#000000', '#05080F', '#3A4D70'] },
];
const ACCENTS: { id: AccentName; color: string }[] = [
  { id: 'cyan', color: '#00D9FF' },
  { id: 'violet', color: '#A78BFA' },
  { id: 'emerald', color: '#34D399' },
];

/** Demo agent thresholds (display only — real values would come from the backend). */
const AGENT_CONFIG: Record<string, { threshold: string; timeout: string }> = {
  triage: { threshold: 'P1 ≥ risk 85', timeout: '30 s' },
  identity: { threshold: 'Anomaly ≥ 0.7', timeout: '45 s' },
  network: { threshold: 'Egress ≥ 10× baseline', timeout: '60 s' },
  endpoint: { threshold: 'Process score ≥ 0.75', timeout: '60 s' },
  intel: { threshold: 'IOC confidence ≥ 60%', timeout: '20 s' },
  investigation: { threshold: '≥ 2 agent findings', timeout: '90 s' },
};

export default function Settings() {
  const settings = useAppStore((s) => s.settings);
  const update = useAppStore((s) => s.updateSettings);
  const resetSettings = useAppStore((s) => s.resetSettings);
  const resetDemo = useAppStore((s) => s.resetDemoState);
  const agents = useAgents();
  const qc = useQueryClient();
  const [cleared, setCleared] = useState(false);

  return (
    <div>
      <PageHeader icon={SettingsIcon} title="Settings" description="Preferences are saved in this browser only." actions={<Button variant="ghost" icon={<RotateCcw size={15} />} onClick={resetSettings}>Restore defaults</Button>} />

      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Profile preferences">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Display name">
              <input className="input" value={settings.analystName} onChange={(e) => update({ analystName: e.target.value })} />
            </Field>
            <Field label="Role">
              <input className="input" value={settings.analystRole} onChange={(e) => update({ analystRole: e.target.value })} />
            </Field>
            <Field label="Email" hint="Used only for display in this demo.">
              <input className="input" type="email" value={settings.analystEmail} onChange={(e) => update({ analystEmail: e.target.value })} />
            </Field>
          </div>
        </Card>

        <Card title="Theme">
          <p className="label mb-2">Surface theme</p>
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
            {THEMES.map((t) => (
              <button key={t.id} role="radio" aria-checked={settings.theme === t.id} onClick={() => update({ theme: t.id })} className={cn('rounded-xl border p-3 text-left transition', settings.theme === t.id ? 'border-accent/70 bg-accent/10' : 'border-line hover:border-line-strong')}>
                <span className="flex gap-1">
                  {t.swatch.map((c) => (
                    <span key={c} className="h-6 w-6 rounded-md border border-line" style={{ background: c }} />
                  ))}
                </span>
                <span className="mt-2 block text-sm">{t.label}</span>
              </button>
            ))}
          </div>
          <p className="label mb-2 mt-4">Accent colour</p>
          <div className="flex gap-2" role="radiogroup" aria-label="Accent colour">
            {ACCENTS.map((a) => (
              <button key={a.id} role="radio" aria-checked={settings.accent === a.id} aria-label={a.id} onClick={() => update({ accent: a.id })} className={cn('h-9 w-9 rounded-full border-2 transition', settings.accent === a.id ? 'border-white' : 'border-transparent')} style={{ background: a.color }} />
            ))}
          </div>
        </Card>

        <Card title="Notification preferences">
          <div className="divide-y divide-line">
            <Toggle label="Critical events & incidents" description="Notify when the live simulator emits a critical event" checked={settings.notifyCritical} onChange={(v) => update({ notifyCritical: v })} />
            <Toggle label="High-severity incidents" checked={settings.notifyHigh} onChange={(v) => update({ notifyHigh: v })} />
            <Toggle label="Agent investigation completed" checked={settings.notifyAgents} onChange={(v) => update({ notifyAgents: v })} />
          </div>
        </Card>

        <Card title="Log display settings">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Rows per page">
              <Select label="Rows per page" value={settings.rowsPerPage} onChange={(e) => update({ rowsPerPage: Number(e.target.value) })}>
                {[10, 15, 25, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Timestamp format">
              <Select label="Timestamp format" value={settings.timestampFormat} onChange={(e) => update({ timestampFormat: e.target.value as 'local' | 'utc' })}>
                <option value="local">Local time</option>
                <option value="utc">UTC</option>
              </Select>
            </Field>
            <Field label="Table density">
              <Segmented label="Table density" options={[{ id: 'comfortable', label: 'Comfortable' }, { id: 'compact', label: 'Compact' }]} value={settings.density} onChange={(v) => update({ density: v })} />
            </Field>
          </div>
        </Card>

        <Card title="Demo simulation">
          <Field label="Simulation speed" hint="Applies to the live event stream, agent playback and case study.">
            <Segmented label="Simulation speed" options={[{ id: '0.5', label: '0.5×' }, { id: '1', label: '1×' }, { id: '2', label: '2×' }, { id: '4', label: '4×' }]} value={String(settings.simulationSpeed)} onChange={(v) => update({ simulationSpeed: Number(v) })} />
          </Field>
          <div className="mt-2 divide-y divide-line">
            <Toggle label="Start live stream automatically" checked={settings.liveStreamAutostart} onChange={(v) => update({ liveStreamAutostart: v })} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              variant="danger"
              icon={<Trash2 size={15} />}
              onClick={() => {
                resetDemo();
                qc.invalidateQueries();
                setCleared(true);
                setTimeout(() => setCleared(false), 2500);
              }}
            >
              Reset demo state
            </Button>
            <span className="text-xs text-subtle">{cleared ? 'Incident edits, notes, feedback and generated reports cleared.' : 'Clears incident edits, notes, feedback and generated reports.'}</span>
          </div>
        </Card>

        <Card title="API configuration" subtitle="Read from build-time environment variables">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-subtle">VITE_API_BASE_URL</dt><dd className="font-mono text-xs text-fg">{API_BASE_URL}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-subtle">VITE_DEMO_MODE</dt><dd>{DEMO_MODE ? <Badge tone="warn">true · synthetic data</Badge> : <Badge tone="ok">false · live API</Badge>}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-subtle">Authentication</dt><dd className="text-xs text-muted">Not configured in frontend</dd></div>
          </dl>
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-line bg-base p-2.5 text-xs text-muted">
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-emerald-300" /> No API keys or secrets are stored in the frontend. Credentials for external services belong on the FastAPI backend.
          </p>
          <p className="label mb-1.5 mt-4">Proposed endpoints</p>
          <ul className="max-h-56 space-y-1 overflow-y-auto font-mono text-[11px]">
            {ENDPOINTS.map((e) => (
              <li key={e.method + e.path} className="flex items-center gap-2">
                <span className={cn('w-12 shrink-0 rounded px-1 text-center', e.method === 'GET' ? 'bg-accent/10 text-accent' : e.method === 'POST' ? 'bg-ok/10 text-emerald-300' : 'bg-warn/10 text-amber-300')}>{e.method}</span>
                <span className="text-muted">{e.path}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-4" title="Agent configuration overview" subtitle="Read-only demo configuration" bodyClassName="p-2 sm:p-3">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                {['Agent', 'Status', 'Data sources', 'Trigger threshold', 'Timeout'].map((h) => (
                  <th key={h} className="label px-3 py-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(agents.data ?? []).map((a) => (
                <tr key={a.id} className="border-b border-line/60">
                  <td className="px-3 py-2.5 text-fg">{a.name}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={a.status} /></td>
                  <td className="px-3 py-2.5 text-xs text-muted">{a.dataSources.join(', ')}</td>
                  <td className="px-3 py-2.5 font-mono text-xs text-muted">{AGENT_CONFIG[a.id].threshold}</td>
                  <td className="px-3 py-2.5 font-mono text-xs text-muted">{AGENT_CONFIG[a.id].timeout}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
