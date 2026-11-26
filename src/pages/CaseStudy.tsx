import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, FileText, FlaskConical, GitBranch, Network, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CASE_STUDY_INCIDENT, CASE_STUDY_STEPS } from '@/data/caseStudy';
import { eventById } from '@/data/events';
import { incidentById } from '@/data/incidents';
import { buildAttackPath } from '@/data/attackPaths';
import { useAppStore } from '@/store/useAppStore';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PageHeader, ProgressBar } from '@/components/ui/Misc';
import { Badge, MitreTag, SeverityBadge } from '@/components/ui/Badge';
import { ChartTooltip } from '@/components/charts/Charts';
import { AttackPathFlow } from '@/components/graphs/AttackPathFlow';
import { AGENT_ICON } from '@/components/agents/agentMeta';
import { AGENTS } from '@/data/agents';
import { chartTheme, severityColor, severityFromScore } from '@/utils/severity';
import { formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';

const incident = incidentById.get(CASE_STUDY_INCIDENT)!;
const fullPath = buildAttackPath(incident);

export default function CaseStudy() {
  const speed = useAppStore((s) => s.settings.simulationSpeed);
  const [step, setStep] = useState(0); // number of completed steps
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const total = CASE_STUDY_STEPS.length;
  const done = step >= total;

  useEffect(() => {
    if (!running || done) {
      if (done) setRunning(false);
      return;
    }
    timer.current = setTimeout(() => setStep((s) => s + 1), 2200 / speed);
    return () => clearTimeout(timer.current);
  }, [running, step, done, speed]);

  const completed = CASE_STUDY_STEPS.slice(0, step);
  const current = CASE_STUDY_STEPS[step - 1];
  const risk = current?.risk ?? 0;
  const revealed = useMemo(() => completed.flatMap((s) => s.eventIds).map((id) => eventById.get(id)!), [completed]);
  const riskSeries = [{ step: 'Start', Risk: 0 }, ...completed.map((s) => ({ step: `S${s.id}`, Risk: s.risk }))];
  const visiblePath = useMemo(() => {
    const seen = new Set(revealed.map((e) => e.id));
    return { ...fullPath, stages: fullPath.stages.filter((s) => s.evidence.some((id) => seen.has(id))), predictions: [] };
  }, [revealed]);

  const reset = () => {
    clearTimeout(timer.current);
    setRunning(false);
    setStep(0);
  };

  return (
    <div>
      <PageHeader
        icon={FlaskConical}
        title="Case Study: Healthcare Ransomware Scenario"
        description="Step-by-step replay of detection and investigation for a ransomware intrusion against a healthcare claims environment."
        actions={
          <>
            {step === 0 && !running ? (
              <Button variant="primary" icon={<Play size={15} />} onClick={() => setRunning(true)}>
                Start Case Study Simulation
              </Button>
            ) : done ? (
              <Button variant="primary" icon={<RotateCcw size={15} />} onClick={() => (reset(), setTimeout(() => setRunning(true), 0))}>
                Replay
              </Button>
            ) : (
              <Button variant={running ? 'secondary' : 'primary'} icon={running ? <Pause size={15} /> : <Play size={15} />} onClick={() => setRunning((r) => !r)}>
                {running ? 'Pause' : 'Resume'}
              </Button>
            )}
            <Button variant="ghost" icon={<SkipForward size={15} />} disabled={done} onClick={() => setStep((s) => Math.min(total, s + 1))}>
              Step
            </Button>
            <Button variant="ghost" icon={<RotateCcw size={15} />} disabled={step === 0} onClick={reset}>
              Reset
            </Button>
          </>
        }
      />

      <div className="mb-4 rounded-lg border border-warn/30 bg-warn/5 px-3 py-2.5 text-xs leading-relaxed text-amber-200">
        <strong>Important:</strong> this scenario is <em>inspired by the general context</em> of the 2024 Change Healthcare ransomware incident (remote-access compromise without MFA, followed by lateral movement, data theft and encryption). All hosts, accounts, addresses, timestamps and events are <strong>synthetic</strong> and must not be read as verified historical facts about that incident. Playback is deterministic and reproducible.
      </div>

      <Card title="Simulation progress" subtitle={`${step} of ${total} steps · ${speed}× speed`}>
        <ProgressBar value={step} max={total} label="Case study progress" />
        <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {CASE_STUDY_STEPS.map((s, i) => {
            const state = i < step ? 'done' : i === step && running ? 'active' : 'todo';
            return (
              <li key={s.id} className={cn('rounded-lg border p-2.5 text-xs transition', state === 'done' ? 'border-ok/40 bg-ok/5' : state === 'active' ? 'border-accent/60 bg-accent/10' : 'border-line')}>
                <span className="flex items-center gap-1.5">
                  <span className={cn('grid h-5 w-5 place-items-center rounded-full font-mono text-[10px]', state === 'done' ? 'bg-ok text-black' : state === 'active' ? 'bg-accent text-black' : 'bg-card-2 text-subtle')}>
                    {state === 'done' ? <Check size={11} /> : s.id}
                  </span>
                  <span className="text-[10px] uppercase tracking-wide text-subtle">{s.phase}</span>
                </span>
                <p className={cn('mt-1 font-medium', state === 'todo' ? 'text-subtle' : 'text-fg')}>{s.title}</p>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Event timeline" subtitle="Telemetry revealed as the simulation progresses">
          {revealed.length === 0 ? (
            <p className="py-10 text-center text-sm text-subtle">{step === 0 ? 'Press “Start Case Study Simulation” to begin.' : 'This step adds no new telemetry — correlation and analysis only.'}</p>
          ) : (
            <ol className="relative space-y-3 border-l border-line pl-5">
              <AnimatePresence initial={false}>
                {revealed.map((e) => (
                  <motion.li key={e.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="relative">
                    <span className="absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-base" style={{ background: severityColor[e.severity] }} />
                    <div className="flex flex-wrap items-center gap-2 text-xs text-subtle">
                      <span className="font-mono">{formatDateTime(e.timestamp)}</span>
                      <span className="font-mono text-accent">{e.id}</span>
                      <SeverityBadge severity={e.severity} />
                      {e.mitre && <MitreTag id={e.mitre} />}
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-fg">
                      {e.eventType} <span className="font-normal text-subtle">· {e.device}</span>
                    </p>
                    <p className="text-xs text-muted">{e.description}</p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
          )}
        </Card>
        <div className="space-y-4">
          <Card title="Incident risk assessment">
            <div className="flex items-end justify-between">
              <div>
                <p className="label">Risk score</p>
                <motion.p key={risk} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="font-mono text-4xl font-semibold" style={{ color: risk ? severityColor[severityFromScore(risk)] : undefined }}>
                  {risk}
                </motion.p>
              </div>
              {risk > 0 && <SeverityBadge severity={severityFromScore(risk)} />}
            </div>
            <ResponsiveContainer width="100%" height={130}>
              <AreaChart data={riskSeries} margin={{ top: 10, right: 4, left: -28, bottom: 0 }}>
                <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="step" stroke={chartTheme.axis} tick={{ fill: chartTheme.axis, fontSize: 10 }} tickLine={false} />
                <YAxis domain={[0, 100]} stroke={chartTheme.axis} tick={{ fill: chartTheme.axis, fontSize: 10 }} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="stepAfter" dataKey="Risk" stroke="#EF4444" fill="#EF4444" fillOpacity={0.15} strokeWidth={2} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
          <Card title="Agent activity" action={<Badge tone="warn">Simulated</Badge>}>
            {completed.filter((s) => s.agent).length === 0 ? (
              <p className="text-sm text-subtle">Agents are idle.</p>
            ) : (
              <ol className="max-h-72 space-y-3 overflow-y-auto">
                {[...completed].reverse().map((s) => {
                  if (!s.agent) return null;
                  const Icon = AGENT_ICON[s.agent];
                  return (
                    <li key={s.id} className="flex gap-2">
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-card-2 text-accent">
                        <Icon size={14} />
                      </span>
                      <div>
                        <p className="text-xs font-medium text-fg">
                          {AGENTS.find((a) => a.id === s.agent)?.name} <span className="text-subtle">· step {s.id}</span>
                        </p>
                        <p className="text-xs text-muted">{s.agentOutput}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>
      </div>

      {step >= 9 && (
        <Card className="mt-4" title="Attack-path visualisation" subtitle="Observed stages reconstructed from revealed telemetry">
          <AttackPathFlow path={visiblePath} height={300} />
        </Card>
      )}

      <AnimatePresence>
        {done && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
            <Card title="Evidence-based incident report" subtitle={`${incident.id} · draft generated by simulated Investigation Agent`} glow>
              <p className="text-sm leading-relaxed text-fg">{incident.description}</p>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div>
                  <p className="label mb-1.5">Key evidence</p>
                  <ul className="space-y-1 text-xs text-muted">
                    {incident.evidence.slice(0, 5).map((e) => (
                      <li key={e.id}>
                        <span className="font-mono text-accent">{e.eventId}</span> — {e.title}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="label mb-1.5">ATT&CK techniques</p>
                  <div className="flex flex-wrap gap-1.5">
                    {incident.mitre.map((m) => (
                      <MitreTag key={m} id={m} />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="label mb-1.5">Immediate actions</p>
                  <ul className="list-inside list-disc space-y-1 text-xs text-muted">
                    {incident.recommendations
                      .filter((r) => r.priority === 'Immediate')
                      .map((r) => (
                        <li key={r.action}>{r.action}</li>
                      ))}
                  </ul>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/reports?incident=${incident.id}`}><Button variant="primary" icon={<FileText size={15} />}>Open full report</Button></Link>
                <Link to={`/attack-paths?incident=${incident.id}`}><Button icon={<GitBranch size={15} />}>Attack path</Button></Link>
                <Link to={`/knowledge-graph?incident=${incident.id}`}><Button icon={<Network size={15} />}>Knowledge graph</Button></Link>
                <Link to={`/incidents/${incident.id}`}><Button variant="ghost">Incident {incident.id}</Button></Link>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
