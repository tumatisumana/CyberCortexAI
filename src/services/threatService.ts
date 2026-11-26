import type { Threat, ThreatIndicator } from '@/types';
import { THREATS } from '@/data/threats';
import { INDICATORS } from '@/data/intel';
import { http, resolve } from './api';

export const threatService = {
  list: () => resolve<Threat[]>(() => THREATS, async () => (await http.get('/api/threats')).data),
  /** Prepared for future external TI integrations proxied by the backend (e.g. STIX/TAXII feeds). */
  intelligence: () => resolve<ThreatIndicator[]>(() => INDICATORS, async () => (await http.get('/api/threat-intelligence')).data),
};
