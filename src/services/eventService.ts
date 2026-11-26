import type { LogSource, SecurityEvent, Severity, TimeRange } from '@/types';
import { EVENTS, eventById } from '@/data/events';
import { http, resolve } from './api';

export interface EventQuery {
  search?: string;
  severity?: Severity[];
  source?: LogSource[];
  range?: TimeRange;
}

export const eventService = {
  list: (params?: EventQuery) => resolve<SecurityEvent[]>(() => EVENTS, async () => (await http.get('/api/events', { params })).data),
  get: (id: string) =>
    resolve<SecurityEvent>(
      () => {
        const e = eventById.get(id);
        if (!e) throw new Error(`Event ${id} not found in demo dataset`);
        return e;
      },
      async () => (await http.get(`/api/events/${id}`)).data,
    ),
};
