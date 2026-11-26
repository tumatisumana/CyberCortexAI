import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, MessageSquare, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react';
import type { SecurityEvent } from '@/types';
import { useAttackPath, useExplanation, useIncident, useIncidents } from '@/hooks/useApi';
import { useAppStore, type Feedback } from '@/store/useAppStore';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Form';
import { PageHeader, ProgressBar } from '@/components/ui/Misc';
import { Badge, MitreTag, SeverityBadge } from '@/components/ui/Badge';
import { ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States';
import { RankedBarChart } from '@/components/charts/Charts';
import { IncidentTimeline } from '@/components/incidents/IncidentTimeline';
import { EventDrawer } from '@/components/events/EventDrawer';
import { eventById } from '@/data/events';
import { CHART_COLORS } from '@/utils/severity';
import { timeAgo } from '@/utils/format';
import { cn } from '@/utils/cn';

const RATINGS: { id: Feedback['rating']; label: string; icon: typeof ThumbsUp }[] = [
  { id: 'accurate', label: 'Explanation is accurate', icon: ThumbsUp },
  { id: 'partial', label: 'Partially accurate', icon: MessageSquare },
  { id: 'inaccurate', label: 'Inaccurate / misleading', icon: ThumbsDown },
];

export default function ExplainableAI() {
  const [params] = useSearchParams();
  const incidents = useIncidents();
  const [id, setId] = useState(params.get('incident') ?? 'INC-2417');
  const exp = useExplanation(id);
  const incident = useIncident(id);
  const path = useAttackPath(id);
  const feedback = useAppStore((s) => s.feedback[id]);
  const setFeedback = useAppStore((s) => s.setFeedback);
  const [rating, setRating] = useState<Feedback['rating'] | null>(null);
  const [comment, setComment] = useState('');
  const [event, setEvent] = useState<SecurityEvent | null>(null);

  useEffect(() => {
    setRating(feedback?.rating ?? null);
    setComment(feedback?.comment ?? '');
  }, [id, feedback]);

  const e = exp.data;
  const uncertaintyPct = e ? 100 - e.confidence : 0;

  return (
    <div>
      <PageHeader
        icon={Sparkles}
        title="Explainable AI"
        description="Why an incident was flagged, which evidence drove the decision, and how confident the assessment is."
        actions={
          <Select label="Incident" value={id} onChange={(ev) => setId(ev.target.value)} className="w-64">
            {(incidents.data ?? []).map((i) => (
              <option key={i.id} value={i.id}>
                {i.id} · {i.category}
              </option>
            ))}
          </Select>
        }
      />
      <div className="mb-4 flex items-start gap-2 rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-xs text-amber-200">
        <AlertCircle size={14} className="mt-0.5 shrink-0" />
        <span>
          <strong>Demo explanation</strong> (method: <span className="font-mono">demo-weighted-evidence</span>). Contribution weights and risk factors are authored with the synthetic scenario. They are not SHAP or LIME attributions and no trained model output is shown.
        </span>
      </div>

      {exp.isLoading ? (
        <LoadingBlock rows={10} />
      ) : exp.isError || !e ? (
        <Card><ErrorState error={exp.error} onRetry={() => exp.refetch()} /></Card>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-3">
            <Card className="xl:col-span-2" title="Explanation summary" glow>
              <p className="text-sm leading-relaxed text-fg">{e.summary}</p>
              <p className="label mb-2 mt-5">Why this incident was flagged</p>
              <ul className="space-y-2">
                {e.whyFlagged.map((w) => (
                  <li key={w} className="flex gap-2 text-sm text-muted">
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-accent" /> {w}
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Risk, confidence & uncertainty">
              <div className="flex items-end justify-between">
                <div>
                  <p className="label">Risk score</p>
                  <p className="font-mono text-3xl font-semibold">{e.riskScore}</p>
                </div>
                {incident.data && <SeverityBadge severity={incident.data.severity} />}
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <div>
                  <div className="mb-1 flex justify-between"><span className="text-muted">Confidence</span><span className="font-mono">{e.confidence}%</span></div>
                  <ProgressBar value={e.confidence} color={CHART_COLORS[0]} label="Confidence" />
                </div>
                <div>
                  <div className="mb-1 flex justify-between"><span className="text-muted">Residual uncertainty</span><span className="font-mono">{uncertaintyPct}%</span></div>
                  <ProgressBar value={uncertaintyPct} color={CHART_COLORS[1]} label="Uncertainty" />
                </div>
              </div>
              <p className="label mb-2 mt-5">Known uncertainties</p>
              <ul className="list-inside list-disc space-y-1 text-xs text-muted">
                {e.uncertainty.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Card title="Evidence contribution" subtitle="Share of weighted evidence per item (sums to 100%)">
              <RankedBarChart data={e.contributions.map((c) => ({ name: c.factor.length > 24 ? `${c.factor.slice(0, 23)}…` : c.factor, value: c.weight }))} color={CHART_COLORS[0]} valueLabel="Contribution %" />
              <ul className="mt-3 space-y-1.5">
                {e.contributions.map((c) => (
                  <li key={c.factor} className="flex items-start justify-between gap-3 text-xs">
                    <span className="text-muted">
                      <span className="text-fg">{c.factor}</span> — {c.detail}
                    </span>
                    {c.eventId && (
                      <button onClick={() => setEvent(eventById.get(c.eventId!) ?? null)} className="shrink-0 font-mono text-accent hover:underline">
                        {c.eventId}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Risk factors" subtitle="Each factor scored 0–10 and combined into the risk score">
              <RankedBarChart data={e.riskFactors.map((f) => ({ name: f.name, value: f.score }))} color={CHART_COLORS[2]} valueLabel="Score (0–10)" />
              <ul className="mt-3 space-y-1.5 text-xs">
                {e.riskFactors.map((f) => (
                  <li key={f.name} className="flex justify-between gap-3">
                    <span className="text-muted">
                      <span className="text-fg">{f.name}</span> — {f.detail}
                    </span>
                    <span className="font-mono text-fg">{f.score.toFixed(1)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-3">
            <Card title="Related attack techniques">
              <ul className="space-y-2">
                {e.techniques.map((t) => (
                  <li key={t.id} className="rounded-lg border border-line p-2.5">
                    <p className="flex items-center gap-2 text-sm"><MitreTag id={t.id} /> <span className="truncate">{t.name}</span></p>
                    <p className="mt-0.5 text-[11px] text-subtle">{t.tactic}</p>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Attack progression" action={<Link to={`/attack-paths?incident=${id}`} className="text-xs text-accent hover:underline">Attack path →</Link>}>
              {path.data ? (
                <ol className="space-y-2">
                  {path.data.stages.map((s, i) => (
                    <li key={s.id} className="flex items-center gap-3 text-sm">
                      <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-[11px]', s.observed ? 'border-high/50 bg-high/10 text-orange-300' : 'border-dashed border-line-strong text-subtle')}>{i + 1}</span>
                      <span className={s.observed ? 'text-fg' : 'text-subtle'}>{s.tactic}</span>
                      {!s.observed && <Badge tone="neutral">hypothesised</Badge>}
                    </li>
                  ))}
                </ol>
              ) : (
                <Skeleton className="h-40" />
              )}
            </Card>
            <Card title="Recommended security actions">
              <ol className="space-y-2.5">
                {e.recommendations.map((r) => (
                  <li key={r.action} className="text-sm">
                    <Badge tone={r.priority === 'Immediate' ? 'crit' : r.priority === 'Short-term' ? 'warn' : 'neutral'}>{r.priority}</Badge>
                    <p className="mt-1 text-fg">{r.action}</p>
                    <p className="text-xs text-subtle">{r.rationale}</p>
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-3">
            <Card className="xl:col-span-2" title="Incident timeline">
              {incident.data && <IncidentTimeline entries={incident.data.timeline} onEvent={(eid) => setEvent(eventById.get(eid) ?? null)} />}
            </Card>
            <Card title="Analyst feedback" subtitle="Helps calibrate explanations · stored locally">
              <div className="space-y-2" role="radiogroup" aria-label="Explanation quality">
                {RATINGS.map((r) => (
                  <button key={r.id} role="radio" aria-checked={rating === r.id} onClick={() => setRating(r.id)} className={cn('flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition', rating === r.id ? 'border-accent/60 bg-accent/10 text-fg' : 'border-line text-muted hover:border-line-strong')}>
                    <r.icon size={15} /> {r.label}
                  </button>
                ))}
              </div>
              <label htmlFor="fb" className="sr-only">Feedback comment</label>
              <textarea id="fb" className="input mt-3 min-h-20" placeholder="What was missing or wrong?" value={comment} onChange={(ev) => setComment(ev.target.value)} />
              <Button className="mt-2" variant="primary" size="sm" disabled={!rating} onClick={() => rating && setFeedback(id, { rating, comment })}>
                Save feedback
              </Button>
              {feedback && <p className="mt-2 text-xs text-emerald-300">Feedback saved to local demo state {timeAgo(feedback.at)}.</p>}
            </Card>
          </div>
        </>
      )}
      <EventDrawer event={event} onClose={() => setEvent(null)} />
    </div>
  );
}
