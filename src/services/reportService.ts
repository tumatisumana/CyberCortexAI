import type { ReportMeta } from '@/types';
import { REPORTS } from '@/data/reports';
import { incidentById } from '@/data/incidents';
import { useAppStore } from '@/store/useAppStore';
import { http, resolve } from './api';

export const reportService = {
  list: () =>
    resolve<ReportMeta[]>(() => [...useAppStore.getState().generatedReports, ...REPORTS], async () => (await http.get('/api/reports')).data),
  generate: (incidentId: string) =>
    resolve<ReportMeta>(
      () => {
        const inc = incidentById.get(incidentId);
        if (!inc) throw new Error(`Incident ${incidentId} not found in demo dataset`);
        const state = useAppStore.getState();
        const report: ReportMeta = {
          id: `RPT-${String(319 + state.generatedReports.length).padStart(4, '0')}`,
          incidentId,
          title: `Investigation report — ${inc.title}`,
          generatedAt: new Date().toISOString(),
          author: state.settings.analystName,
          status: 'Draft',
          severity: inc.severity,
        };
        state.addReport(report);
        return report;
      },
      async () => (await http.post('/api/reports/generate', { incident_id: incidentId })).data,
      400,
    ),
};
