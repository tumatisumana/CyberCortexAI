import type { Agent, AgentExecution, AgentId, LogSource } from '@/types';
import { INCIDENTS } from './incidents';

interface AgentDef {
  id: AgentId;
  name: string;
  role: string;
  description: string;
  capabilities: string[];
  dataSources: LogSource[];
  status: Agent['status'];
  currentTask: string;
  assignedIncident?: string;
}

export const AGENT_DEFS: AgentDef[] = [
  { id: 'triage', name: 'Triage Agent', role: 'Prioritisation', description: 'Evaluates incident priority, severity, and initial risk from correlated alerts and asset criticality.', capabilities: ['Severity scoring', 'Asset criticality lookup', 'Queue prioritisation'], dataSources: ['Authentication', 'Network', 'Endpoint', 'Application', 'Database'], status: 'Active', currentTask: 'Re-scoring queue after INC-2414 creation', assignedIncident: 'INC-2414' },
  { id: 'identity', name: 'Identity Agent', role: 'Authentication analysis', description: 'Analyses suspicious logins, authentication failures, MFA gaps and account behaviour baselines.', capabilities: ['Login anomaly analysis', 'MFA coverage checks', 'Privilege usage review'], dataSources: ['Authentication', 'Application'], status: 'Active', currentTask: 'Reviewing svc-reporting credential usage', assignedIncident: 'INC-2414' },
  { id: 'network', name: 'Network Agent', role: 'Traffic analysis', description: 'Investigates unusual connections, suspicious IP addresses, beaconing and egress volume patterns.', capabilities: ['Flow baseline comparison', 'Beacon detection', 'Egress volume analysis'], dataSources: ['Network'], status: 'Processing', currentTask: 'Measuring egress to files.storage-sync.example', assignedIncident: 'INC-2414' },
  { id: 'endpoint', name: 'Endpoint Agent', role: 'Host telemetry', description: 'Analyses process trees, persistence mechanisms and endpoint security events.', capabilities: ['Process-tree reconstruction', 'Persistence detection', 'File-activity analysis'], dataSources: ['Endpoint'], status: 'Active', currentTask: 'Reconstructing process tree on FIN-WS-112', assignedIncident: 'INC-2415' },
  { id: 'intel', name: 'Threat Intelligence Agent', role: 'Enrichment & ATT&CK mapping', description: 'Maps incident indicators to known threats and MITRE ATT&CK techniques using the configured (synthetic) feeds.', capabilities: ['IOC matching', 'ATT&CK mapping', 'Feed enrichment'], dataSources: ['Network', 'Endpoint'], status: 'Idle', currentTask: 'Waiting for new indicators' },
  { id: 'investigation', name: 'Investigation Agent', role: 'Evidence synthesis', description: 'Combines findings from the other agents and produces evidence-based incident summaries with cited events.', capabilities: ['Cross-agent correlation', 'Timeline synthesis', 'Report drafting'], dataSources: ['Authentication', 'Network', 'Endpoint', 'Application', 'Database'], status: 'Active', currentTask: 'Drafting summary for INC-2417', assignedIncident: 'INC-2417' },
];

/** Execution history is derived from incident findings so the two views always agree. */
function executionsFor(agentId: AgentId): AgentExecution[] {
  const out: AgentExecution[] = [];
  INCIDENTS.forEach((inc, i) => {
    inc.agentFindings
      .filter((f) => f.agentId === agentId)
      .forEach((f, j) => {
        const started = new Date(new Date(inc.detectedAt).getTime() + (j + 1) * 4 * 60_000 + i * 17_000);
        out.push({
          id: `EXE-${agentId.slice(0, 3).toUpperCase()}-${inc.id.slice(4)}`,
          incidentId: inc.id,
          startedAt: started.toISOString(),
          durationMs: 1800 + ((inc.riskScore * 37 + j * 113) % 4200),
          summary: f.finding,
          evidenceRefs: f.evidenceRefs,
          findings: [f.finding],
          outcome: f.confidence >= 80 ? 'Escalated' : f.confidence >= 65 ? 'Completed' : 'No Findings',
        });
      });
  });
  return out.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export const AGENTS: Agent[] = AGENT_DEFS.map((d) => {
  const executions = executionsFor(d.id);
  return {
    ...d,
    executions,
    findingsCount: executions.length,
    lastExecution: executions[0]?.startedAt ?? new Date(0).toISOString(),
  };
});
