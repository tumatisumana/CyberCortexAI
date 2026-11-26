import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, GitBranch, MessageSquarePlus, Sparkles } from 'lucide-react';
import type { IncidentStatus, SecurityEvent } from '@/types';
import { useAttackPath, useIncident, usePatchIncident } from '@/hooks/useApi';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Form';
import { DemoNotice, KeyValue, ProgressBar, RiskMeter } from '@/components/ui/Misc';
import { Badge, MitreTag, SeverityBadge, StatusBadge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { IncidentTimeline } from '@/components/incidents/IncidentTimeline';
import { EventDrawer } from '@/components/events/EventDrawer';
import { AttackPathFlow } from '@/components/graphs/AttackPathFlow';
import { AGENT_ICON } from '@/components/agents/agentMeta';
import { AGENTS } from '@/data/agents';
import { eventById } from '@/data/events';
import { getTechnique } from '@/data/mitre';
import { useAppStore } from '@/store/useAppStore';
import { INCIDENT_STATUSES } from '@/utils/severity';
import { formatDateTime, timeAgo } from '@/utils/format';

type Tab = 'overview' | 'timeline' | 'evidence' | 'entities' | 'agents' | 'path' | 'recs';
const ANALYSTS = ['Unassigned', 'A. Rivera', 'S. Chen', 'J. Okafor', 'M. Haddad'];

export default function IncidentDetail() {
  const { id } = useParams();
  const incident = useIncident(id);
  const path = useAttackPath(id ?? '');
  const patch = usePatchIncident();
  const notes = useAppStore((s) => s.notes);
  const addNote = useAppStore((s) => s.addNote);
  const [tab, setTab] = useState<Tab>('overview');
  const [draft, setDraft] = useState('');
  const [event, setEvent] = useState<SecurityEvent | null>(null);
  const [savedMsg, setSavedMsg] = useState('');

  const myNotes = useMemo(() => notes.filter((n) => n.incidentId === id), [notes, id]);
  const openEvent = (eid: string) => setEvent(eventById.get(eid) ?? null);

  if (incident.isLoading)
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <LoadingBlock rows={8} />
      </div>
    );
  if (incident.isError || !incident.data)
    return (
      <Card>
        <ErrorState error={incident.error ?? new Error('Incident not found')} onRetry={() => incident.refetch()} />
        <div className="text-center">
          <Link to="/incidents" className="text-sm text-accent hover:underline">
            ← Back to incidents
          </Link>
        </div>
      </Card>
    );

  const inc = incident.data;
  const update = (p: { status?: IncidentStatus; assignee?: string }) =>
    patch.mutate(
      { id: inc.id, patch: p },
      {
        onSuccess: () => {
          setSavedMsg('Saved to local demo state');
          setTimeout(() => setSavedMsg(''), 2500);
        },
      },
    );

  return (
    <div>
      <Link to="/incidents" className="mb-3 inline-flex items-center gap-1 text-xs text-subtle hover:text-fg">
        <ArrowLeft size={14} /> Incidents
      </Link>
      <div className="card mb-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm text-accent">{inc.id}</span>
              <SeverityBadge severity={inc.severity} />
              <StatusBadge status={inc.status} />
              <Badge tone="neutral">{inc.category}</Badge>
            </div>
            <h1 className="mt-2 text-xl font-semibold tracking-tight">{inc.title}</h1>
            <p className="mt-1 text-xs text-subtle">
              Detected {formatDateTime(inc.detectedAt)} · Updated {formatDateTime(inc.updatedAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="label mb-1 block">Status</span>
              <Select label="Incident status" value={inc.status} onChange={(e) => update({ status: e.target.value as IncidentStatus })} className="w-40">
                {INCIDENT_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </label>
            <label className="block">
              <span className="label mb-1 block">Assigned analyst</span>
              <Select label="Assigned analyst" value={inc.assignee} onChange={(e) => update({ assignee: e.target.value })} className="w-40">
                {ANALYSTS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </Select>
            </label>
            <Link to={`/reports?incident=${inc.id}`}>
              <Button icon={<FileText size={15} />}>Report</Button>
            </Link>
            <Link to={`/explainable-ai?incident=${inc.id}`}>
              <Button icon={<Sparkles size={15} />}>Explain</Button>
            </Link>
          </div>
        </div>
        {(savedMsg || patch.isPending) && <p className="mt-2 text-xs text-emerald-300" role="status">{patch.isPending ? 'Saving…' : savedMsg}</p>}
      </div>
      <DemoNotice />

      <Tabs
        className="mb-4"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'timeline', label: 'Timeline', count: inc.timeline.length },
          { id: 'evidence', label: 'Evidence', count: inc.evidence.length },
          { id: 'entities', label: 'Related Entities', count: inc.entities.length },
          { id: 'agents', label: 'AI Agent Findings', count: inc.agentFindings.length },
          { id: 'path', label: 'Attack Path' },
          { id: 'recs', label: 'Recommendations', count: inc.recommendations.length },
        ]}
      />

      {tab === 'overview' && (
        <div className="grid gap-4 xl:grid-cols-3">
          <Card className="xl:col-span-2" title="Summary">
            <p className="text-sm leading-relaxed text-muted">{inc.description}</p>
            <div className="mt-5">
              <KeyValue
                items={[
                  ['Risk score', <RiskMeter score={inc.riskScore} />],
                  ['Detection confidence', `${inc.confidence}%`],
                  ['Primary asset', <span className="font-mono">{inc.primaryAsset}</span>],
                  ['Affected assets', inc.affectedAssets.join(', ')],
                  ['Correlated events', inc.eventIds.length],
                  ['Assigned analyst', inc.assignee],
                ]}
              />
            </div>
            <p className="label mb-2 mt-5">MITRE ATT&CK techniques</p>
            <div className="flex flex-wrap gap-1.5">
              {inc.mitre.map((m) => (
                <span key={m} className="flex items-center gap-1.5 rounded-lg border border-line px-2 py-1 text-xs">
                  <MitreTag id={m} /> {getTechnique(m).name}
                </span>
              ))}
            </div>
          </Card>
          <Card title="Investigation notes" subtitle="Stored in local demo state (this browser only)">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                addNote(inc.id, draft.trim());
                setDraft('');
              }}
            >
              <label className="sr-only" htmlFor="note">
                Add investigation note
              </label>
              <textarea id="note" className="input min-h-24 resize-y" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add an investigation note…" />
              <Button type="submit" variant="primary" size="sm" className="mt-2" icon={<MessageSquarePlus size={14} />} disabled={!draft.trim()}>
                Add note
              </Button>
            </form>
            <ul className="mt-4 space-y-3">
              {myNotes.length === 0 && <li className="text-xs text-subtle">No notes yet.</li>}
              {myNotes.map((n) => (
                <li key={n.id} className="rounded-lg border border-line bg-base p-3">
                  <p className="whitespace-pre-wrap text-sm text-fg">{n.text}</p>
                  <p className="mt-1 text-[11px] text-subtle">
                    {n.author} · {timeAgo(n.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === 'timeline' && (
        <Card title="Incident timeline" subtitle="Events, detections, agent runs and analyst actions in chronological order">
          <IncidentTimeline entries={inc.timeline} onEvent={openEvent} />
        </Card>
      )}

      {tab === 'evidence' && (
        <Card title="Evidence" subtitle="Weights are scenario-authored demo values used by the explainability view">
          <ul className="grid gap-3 md:grid-cols-2">
            {inc.evidence.map((ev) => (
              <li key={ev.id} className="rounded-xl border border-line bg-base p-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">{ev.type}</Badge>
                  {ev.eventId && (
                    <button onClick={() => openEvent(ev.eventId!)} className="font-mono text-xs text-accent hover:underline">
                      {ev.eventId}
                    </button>
                  )}
                </div>
                <p className="mt-2 text-sm font-medium text-fg">{ev.title}</p>
                <p className="text-xs text-muted">{ev.detail}</p>
                <div className="mt-3 flex items-center gap-2 text-xs text-subtle">
                  <span>Weight</span>
                  <ProgressBar value={ev.weight} max={0.5} label="Evidence weight" />
                  <span className="font-mono text-fg">{Math.round(ev.weight * 100)}%</span>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === 'entities' && (
        <Card title="Related entities" action={<Link to={`/knowledge-graph?incident=${inc.id}`} className="text-xs text-accent hover:underline">Open in knowledge graph →</Link>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="label px-3 py-2">Type</th>
                  <th className="label px-3 py-2">Value</th>
                  <th className="label px-3 py-2">Role in incident</th>
                </tr>
              </thead>
              <tbody>
                {inc.entities.map((e) => (
                  <tr key={e.value} className="border-b border-line/60">
                    <td className="px-3 py-2.5"><Badge tone="neutral">{e.type}</Badge></td>
                    <td className="px-3 py-2.5 font-mono text-xs text-fg">{e.value}</td>
                    <td className="px-3 py-2.5 text-muted">{e.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'agents' && (
        <div className="grid gap-3 md:grid-cols-2">
          {inc.agentFindings.map((f) => {
            const agent = AGENTS.find((a) => a.id === f.agentId)!;
            const Icon = AGENT_ICON[f.agentId];
            return (
              <Card key={f.agentId} title={<span className="flex items-center gap-2"><Icon size={15} className="text-accent" /> {agent.name}</span>} action={<Badge tone="warn">Simulated output</Badge>}>
                <p className="text-sm text-fg">{f.finding}</p>
                <div className="mt-3 flex items-center gap-2 text-xs text-subtle">
                  Confidence <ProgressBar value={f.confidence} label="Finding confidence" /> <span className="font-mono text-fg">{f.confidence}%</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {f.evidenceRefs.map((r) =>
                    r.startsWith('EVT') ? (
                      <button key={r} onClick={() => openEvent(r)} className="rounded border border-line px-1.5 py-0.5 font-mono text-[11px] text-accent hover:border-accent/50">
                        {r}
                      </button>
                    ) : (
                      <Link key={r} to={`/threat-intel?q=${r}`} className="rounded border border-line px-1.5 py-0.5 font-mono text-[11px] text-violet-300 hover:border-accent-2/50">
                        {r}
                      </Link>
                    ),
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'path' && (
        <Card title="Attack path" subtitle="Observed stages (solid) and hypothesised gaps (dashed)" action={<Link to={`/attack-paths?incident=${inc.id}`}><Button size="sm" icon={<GitBranch size={14} />}>Full analysis</Button></Link>}>
          {path.data ? <AttackPathFlow path={path.data} height={320} /> : path.isError ? <ErrorState error={path.error} /> : <Skeleton className="h-80" />}
        </Card>
      )}

      {tab === 'recs' && (
        <Card title="Recommended actions">
          {inc.recommendations.length === 0 ? (
            <EmptyState title="No recommendations" />
          ) : (
            <ol className="space-y-3">
              {inc.recommendations.map((r, i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-line bg-base p-4">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-card-2 font-mono text-xs">{i + 1}</span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-fg">{r.action}</p>
                      <Badge tone={r.priority === 'Immediate' ? 'crit' : r.priority === 'Short-term' ? 'warn' : 'neutral'}>{r.priority}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">{r.rationale}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-4 text-xs text-subtle">Recommendations are advisory. The frontend does not execute containment actions.</p>
        </Card>
      )}

      <EventDrawer event={event} onClose={() => setEvent(null)} />
    </div>
  );
}
