import type { Incident, IncidentPatch } from '@/types';
import { INCIDENTS, incidentById } from '@/data/incidents';
import { useAppStore } from '@/store/useAppStore';
import { http, resolve } from './api';

/** Overlay locally edited fields (in demo mode, PATCHes are kept in the app store). */
export function withPatches(incident: Incident): Incident {
  const patch = useAppStore.getState().incidentPatches[incident.id];
  return patch ? { ...incident, ...patch } : incident;
}

export const demoIncidents = () => INCIDENTS.map(withPatches);

export const incidentService = {
  list: () => resolve<Incident[]>(demoIncidents, async () => (await http.get('/api/incidents')).data),
  get: (id: string) =>
    resolve<Incident>(
      () => {
        const inc = incidentById.get(id);
        if (!inc) throw new Error(`Incident ${id} not found in demo dataset`);
        return withPatches(inc);
      },
      async () => (await http.get(`/api/incidents/${id}`)).data,
    ),
  patch: (id: string, patch: IncidentPatch) =>
    resolve<Incident>(
      () => {
        useAppStore.getState().patchIncident(id, patch);
        return withPatches(incidentById.get(id)!);
      },
      async () => (await http.patch(`/api/incidents/${id}`, patch)).data,
      120,
    ),
};
