import type { Agent } from '@/types';
import { AGENTS } from '@/data/agents';
import { http, resolve } from './api';

export interface InvestigateRequest {
  incident_id: string;
  agents?: string[];
}

export interface InvestigateResponse {
  run_id: string;
  incident_id: string;
  mode: 'demo-playback' | 'backend';
}

export const agentService = {
  list: () => resolve<Agent[]>(() => AGENTS, async () => (await http.get('/api/agents')).data),
  investigate: (req: InvestigateRequest) =>
    resolve<InvestigateResponse>(
      () => ({ run_id: `RUN-${Date.now().toString(36)}`, incident_id: req.incident_id, mode: 'demo-playback' }),
      async () => ({ ...(await http.post('/api/agents/investigate', req)).data, mode: 'backend' }),
      100,
    ),
};
