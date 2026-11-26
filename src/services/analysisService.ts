import type { AttackPath, DashboardOverview, Explanation, KnowledgeGraph } from '@/types';
import { KNOWLEDGE_GRAPH } from '@/data/graph';
import { buildAttackPath } from '@/data/attackPaths';
import { buildExplanation } from '@/data/explanations';
import { incidentById } from '@/data/incidents';
import { EVENTS } from '@/data/events';
import { THREATS } from '@/data/threats';
import { ASSETS } from '@/data/assets';
import { AGENTS } from '@/data/agents';
import { demoIncidents, withPatches } from './incidentService';
import { http, resolve } from './api';

const requireIncident = (id: string) => {
  const inc = incidentById.get(id);
  if (!inc) throw new Error(`Incident ${id} not found in demo dataset`);
  return withPatches(inc);
};

export const analysisService = {
  overview: () =>
    resolve<DashboardOverview>(
      () => {
        const incidents = demoIncidents();
        return {
          totalEvents: EVENTS.length,
          activeThreats: THREATS.filter((t) => t.status === 'Active' || t.status === 'Escalated').length,
          criticalIncidents: incidents.filter((i) => i.severity === 'Critical' && !['Resolved', 'Closed'].includes(i.status)).length,
          resolvedIncidents: incidents.filter((i) => ['Resolved', 'Closed'].includes(i.status)).length,
          monitoredAssets: ASSETS.length,
          agentsOnline: AGENTS.filter((a) => a.status !== 'Offline').length,
          agentsTotal: AGENTS.length,
        };
      },
      async () => (await http.get('/api/dashboard/overview')).data,
    ),
  knowledgeGraph: () => resolve<KnowledgeGraph>(() => KNOWLEDGE_GRAPH, async () => (await http.get('/api/knowledge-graph')).data),
  attackPath: (incidentId: string) =>
    resolve<AttackPath>(() => buildAttackPath(requireIncident(incidentId)), async () => (await http.get(`/api/attack-paths/${incidentId}`)).data),
  explanation: (incidentId: string) =>
    resolve<Explanation>(() => buildExplanation(requireIncident(incidentId)), async () => (await http.get(`/api/explanations/${incidentId}`)).data),
};
