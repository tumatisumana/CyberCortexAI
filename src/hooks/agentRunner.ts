import type { Agent, AgentId } from '@/types';
import { incidentById } from '@/data/incidents';
import { AGENT_ORDER } from '@/components/agents/agentMeta';
import { agentService } from '@/services/agentService';
import { useAppStore, type AgentRun } from '@/store/useAppStore';

let timers: ReturnType<typeof setTimeout>[] = [];

/**
 * Plays back a predefined multi-agent workflow for an incident. Findings come from the
 * incident's authored agentFindings, so playback is deterministic. Runs outside React so it
 * keeps going if the user navigates to another page.
 */
export async function startDemoInvestigation(incidentId: string) {
  stopDemoInvestigation();
  const store = useAppStore.getState();
  const incident = incidentById.get(incidentId);
  if (!incident) return;

  store.setAgentRun({ status: 'running', incidentId, step: -1, log: [] });
  const res = await agentService.investigate({ incident_id: incidentId });
  if (res.mode === 'backend') {
    store.appendAgentLog({ agentId: 'triage', text: `Backend investigation requested (run ${res.run_id}). Results will appear when the API returns them.`, at: new Date().toISOString(), evidenceRefs: [] });
    store.setAgentRun({ status: 'completed' });
    return;
  }

  const stepMs = () => 1800 / useAppStore.getState().settings.simulationSpeed;
  let t = 0;
  AGENT_ORDER.forEach((agentId, i) => {
    timers.push(
      setTimeout(() => {
        useAppStore.getState().setAgentRun({ step: i });
      }, t),
    );
    t += stepMs();
    timers.push(
      setTimeout(() => {
        const f = incident.agentFindings.find((x) => x.agentId === agentId);
        useAppStore.getState().appendAgentLog({
          agentId,
          text: f ? f.finding : 'No relevant telemetry for this agent in the incident scope; context passed on unchanged.',
          at: new Date().toISOString(),
          evidenceRefs: f?.evidenceRefs ?? [],
        });
      }, t - 120),
    );
  });
  timers.push(
    setTimeout(() => {
      const s = useAppStore.getState();
      s.setAgentRun({ status: 'completed', step: AGENT_ORDER.length });
      if (s.settings.notifyAgents) {
        s.pushNotification({ title: `Demo investigation complete · ${incidentId}`, body: 'Investigation Agent produced an evidence summary (simulated playback).', severity: incident.severity, link: '/agents' });
      }
    }, t),
  );
}

export function stopDemoInvestigation() {
  timers.forEach(clearTimeout);
  timers = [];
  const s = useAppStore.getState();
  if (s.agentRun.status === 'running') s.setAgentRun({ status: 'idle', step: -1 });
}

/** Overlay the run state onto the static agent roster for display. */
export function agentView(agent: Agent, run: AgentRun): Agent {
  if (run.status === 'idle') return agent;
  const idx = AGENT_ORDER.indexOf(agent.id as AgentId);
  if (run.status === 'completed') return { ...agent, status: 'Active', assignedIncident: run.incidentId, currentTask: `Findings delivered for ${run.incidentId}` };
  if (idx === run.step) return { ...agent, status: 'Processing', assignedIncident: run.incidentId, currentTask: `Analysing ${run.incidentId}…` };
  if (idx < run.step) return { ...agent, status: 'Active', assignedIncident: run.incidentId, currentTask: `Completed analysis of ${run.incidentId}` };
  return { ...agent, status: 'Idle', assignedIncident: run.incidentId, currentTask: 'Queued — waiting for shared context' };
}
