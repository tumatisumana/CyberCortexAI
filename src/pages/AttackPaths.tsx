import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, GitBranch, HelpCircle, Sparkles } from 'lucide-react';
import type { SecurityEvent } from '@/types';
import { useAttackPath, useIncidents } from '@/hooks/useApi';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Form';
import { DemoNotice, KeyValue, PageHeader } from '@/components/ui/Misc';
import { Badge, MitreTag, SeverityBadge } from '@/components/ui/Badge';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { AttackPathFlow, type AttackPathSelection } from '@/components/graphs/AttackPathFlow';
import { EventDrawer } from '@/components/events/EventDrawer';
import { eventById } from '@/data/events';
import { CANONICAL_CHAIN } from '@/data/attackPaths';
import { getTechnique } from '@/data/mitre';
import { formatDateTime } from '@/utils/format';

export default function AttackPaths() {
  const [params] = useSearchParams();
  const incidents = useIncidents();
  const [incidentId, setIncidentId] = useState(params.get('incident') ?? 'INC-2417');
  const path = useAttackPath(incidentId);
  const [predict, setPredict] = useState(false);
  const [selected, setSelected] = useState<AttackPathSelection | null>(null);
  const [event, setEvent] = useState<SecurityEvent | null>(null);

  useEffect(() => {
    setPredict(false);
    setSelected(null);
  }, [incidentId]);
  useEffect(() => {
    if (path.data && !selected) setSelected({ type: 'stage', id: path.data.stages[0]?.id });
  }, [path.data, selected]);

  const p = path.data;
  const stage = selected?.type === 'stage' ? p?.stages.find((s) => s.id === selected.id) : undefined;
  const prediction = selected?.type === 'prediction' ? p?.predictions[Number(selected.id.replace('pred-', ''))] : undefined;
  const observed = p?.stages.filter((s) => s.observed).length ?? 0;

  return (
    <div>
      <PageHeader
        icon={GitBranch}
        title="Attack Path Analysis"
        description={`Progression of an incident across ATT&CK tactics. Canonical chain: ${CANONICAL_CHAIN.join(' → ')}.`}
        actions={
          <>
            <Select label="Incident" value={incidentId} onChange={(e) => setIncidentId(e.target.value)} className="w-64">
              {(incidents.data ?? []).map((i) => (
                <option key={i.id} value={i.id}>
                  {i.id} · {i.category}
                </option>
              ))}
            </Select>
            <Button variant={predict ? 'secondary' : 'primary'} icon={<Sparkles size={15} />} onClick={() => setPredict((v) => !v)} disabled={!p?.predictions.length}>
              {predict ? 'Hide predictions' : 'Predict Next Possible Stage'}
            </Button>
          </>
        }
      />
      <DemoNotice />

      <Card
        title={p ? p.title : 'Attack path'}
        subtitle={p && `${observed} observed stage(s) · ${p.stages.length - observed} hypothesised gap(s)`}
        action={
          <div className="flex flex-wrap gap-3 text-xs text-muted">
            <span className="flex items-center gap-1"><Eye size={12} className="text-orange-300" /> Observed</span>
            <span className="flex items-center gap-1"><HelpCircle size={12} /> Hypothesised (dashed)</span>
            <span className="flex items-center gap-1"><Sparkles size={12} className="text-violet-300" /> Hypothetical next</span>
          </div>
        }
      >
        {path.isLoading ? <Skeleton className="h-[380px]" /> : path.isError ? <ErrorState error={path.error} onRetry={() => path.refetch()} /> : p && <AttackPathFlow path={p} showPredictions={predict} selected={selected} onSelect={setSelected} height={440} />}
        {predict && (
          <p className="mt-3 rounded-lg border border-accent-2/40 bg-accent-2/10 px-3 py-2 text-xs text-violet-200">
            Next-stage hypotheses are predefined, scenario-based playbook expectations keyed to the furthest observed tactic. They are not predictions from a trained model.
          </p>
        )}
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Stages" bodyClassName="p-2 sm:p-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line text-left">
                  {['Tactic', 'Status', 'Techniques', 'First seen', 'Assets', 'Risk'].map((h) => (
                    <th key={h} className="label px-3 py-2">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {p?.stages.map((s) => (
                  <tr key={s.id} tabIndex={0} onClick={() => setSelected({ type: 'stage', id: s.id })} onKeyDown={(e) => e.key === 'Enter' && setSelected({ type: 'stage', id: s.id })} className={`cursor-pointer border-b border-line/60 hover:bg-card-2 ${stage?.id === s.id ? 'bg-accent/5' : ''}`}>
                    <td className="px-3 py-2.5 text-fg">{s.tactic}</td>
                    <td className="px-3 py-2.5">{s.observed ? <Badge tone="high">Observed</Badge> : <Badge tone="neutral">Hypothesised</Badge>}</td>
                    <td className="px-3 py-2.5">
                      <span className="flex flex-wrap gap-1">{s.mitre.length ? s.mitre.map((m) => <MitreTag key={m} id={m} />) : <span className="text-subtle">—</span>}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-muted">{s.timestamp ? formatDateTime(s.timestamp) : '—'}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-muted">{s.assets.join(', ')}</td>
                    <td className="px-3 py-2.5">{s.observed ? <SeverityBadge severity={s.risk} /> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title={prediction ? 'Hypothetical next stage' : 'Stage details'}>
          {prediction ? (
            <div className="space-y-3">
              <Badge tone="violet">Scenario-based hypothesis · {prediction.likelihood}</Badge>
              <p className="text-lg font-semibold">{prediction.tactic}</p>
              <p className="flex items-center gap-2 text-sm">
                <MitreTag id={prediction.technique} /> {getTechnique(prediction.technique).name}
              </p>
              <p className="text-sm text-muted">{prediction.rationale}</p>
              <div>
                <p className="label mb-1.5">Watch for</p>
                <ul className="list-inside list-disc space-y-1 text-sm text-muted">
                  {prediction.watchFor.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : stage ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {stage.observed ? <Badge tone="high">Observed</Badge> : <Badge tone="neutral">Hypothesised</Badge>}
                {stage.observed && <SeverityBadge severity={stage.risk} />}
              </div>
              <p className="text-lg font-semibold">{stage.tactic}</p>
              <p className="text-sm text-muted">{stage.description}</p>
              <KeyValue
                items={[
                  ['First seen', stage.timestamp ? formatDateTime(stage.timestamp) : 'No telemetry'],
                  ['Affected assets', stage.assets.join(', ') || '—'],
                ]}
              />
              {stage.mitre.map((m) => (
                <div key={m} className="rounded-lg border border-line p-2.5 text-xs">
                  <span className="flex items-center gap-2">
                    <MitreTag id={m} /> <span className="text-fg">{getTechnique(m).name}</span>
                  </span>
                </div>
              ))}
              <div>
                <p className="label mb-1.5">Evidence references</p>
                {stage.evidence.length === 0 ? (
                  <p className="text-xs text-subtle">None — this stage is a hypothesis to validate.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {stage.evidence.map((id) => (
                      <button key={id} onClick={() => setEvent(eventById.get(id) ?? null)} className="rounded border border-line px-1.5 py-0.5 font-mono text-[11px] text-accent hover:border-accent/50">
                        {id}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <Link to={`/incidents/${incidentId}`} className="inline-block text-xs text-accent hover:underline">
                Open {incidentId} →
              </Link>
            </div>
          ) : (
            <p className="text-sm text-subtle">Select a stage.</p>
          )}
        </Card>
      </div>
      <EventDrawer event={event} onClose={() => setEvent(null)} />
    </div>
  );
}
