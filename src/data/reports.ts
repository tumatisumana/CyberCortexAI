import type { ReportMeta } from '@/types';
import { isoAgo } from './assets';
import { incidentById } from './incidents';

const seed = (id: string, incidentId: string, hoursAgo: number, author: string, status: ReportMeta['status']): ReportMeta => {
  const inc = incidentById.get(incidentId)!;
  return { id, incidentId, title: `Investigation report — ${inc.title}`, generatedAt: isoAgo(hoursAgo), author, status, severity: inc.severity };
};

/** Previously generated reports (synthetic history). */
export const REPORTS: ReportMeta[] = [
  seed('RPT-0318', 'INC-2417', 2.3, 'Investigation Agent (simulated) · A. Rivera', 'Draft'),
  seed('RPT-0317', 'INC-2416', 49.5, 'S. Chen', 'Final'),
  seed('RPT-0316', 'INC-2412', 109, 'J. Okafor', 'Final'),
  seed('RPT-0315', 'INC-2411', 169, 'S. Chen', 'Final'),
  seed('RPT-0314', 'INC-2410', 259, 'A. Rivera', 'Final'),
  seed('RPT-0313', 'INC-2409', 469, 'J. Okafor', 'Final'),
];
