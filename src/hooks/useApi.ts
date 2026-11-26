import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { IncidentPatch } from '@/types';
import { incidentService } from '@/services/incidentService';
import { eventService } from '@/services/eventService';
import { threatService } from '@/services/threatService';
import { agentService } from '@/services/agentService';
import { analysisService } from '@/services/analysisService';
import { reportService } from '@/services/reportService';

export const qk = {
  overview: ['overview'] as const,
  events: ['events'] as const,
  event: (id: string) => ['event', id] as const,
  threats: ['threats'] as const,
  intel: ['intel'] as const,
  incidents: ['incidents'] as const,
  incident: (id: string) => ['incident', id] as const,
  agents: ['agents'] as const,
  graph: ['graph'] as const,
  attackPath: (id: string) => ['attack-path', id] as const,
  explanation: (id: string) => ['explanation', id] as const,
  reports: ['reports'] as const,
};

export const useOverview = () => useQuery({ queryKey: qk.overview, queryFn: analysisService.overview });
export const useEvents = () => useQuery({ queryKey: qk.events, queryFn: () => eventService.list() });
export const useThreats = () => useQuery({ queryKey: qk.threats, queryFn: threatService.list });
export const useIntel = () => useQuery({ queryKey: qk.intel, queryFn: threatService.intelligence });
export const useIncidents = () => useQuery({ queryKey: qk.incidents, queryFn: incidentService.list });
export const useIncident = (id: string | undefined) =>
  useQuery({ queryKey: qk.incident(id ?? ''), queryFn: () => incidentService.get(id!), enabled: !!id });
export const useAgents = () => useQuery({ queryKey: qk.agents, queryFn: agentService.list });
export const useKnowledgeGraph = () => useQuery({ queryKey: qk.graph, queryFn: analysisService.knowledgeGraph });
export const useAttackPath = (id: string) => useQuery({ queryKey: qk.attackPath(id), queryFn: () => analysisService.attackPath(id), enabled: !!id });
export const useExplanation = (id: string) => useQuery({ queryKey: qk.explanation(id), queryFn: () => analysisService.explanation(id), enabled: !!id });
export const useReports = () => useQuery({ queryKey: qk.reports, queryFn: reportService.list });

export function usePatchIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: IncidentPatch }) => incidentService.patch(id, patch),
    onSuccess: (incident) => {
      qc.setQueryData(qk.incident(incident.id), incident);
      qc.invalidateQueries({ queryKey: qk.incidents });
      qc.invalidateQueries({ queryKey: qk.overview });
    },
  });
}

export function useGenerateReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (incidentId: string) => reportService.generate(incidentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.reports }),
  });
}
