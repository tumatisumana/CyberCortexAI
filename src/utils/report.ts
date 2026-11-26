import type { AnalystNote, Incident, ReportMeta } from '@/types';
import { buildAttackPath } from '@/data/attackPaths';
import { buildExplanation } from '@/data/explanations';
import { eventById } from '@/data/events';
import { getTechnique } from '@/data/mitre';
import { AGENTS } from '@/data/agents';

export interface InvestigationReport {
  reportId: string;
  generatedAt: string;
  author: string;
  status: ReportMeta['status'];
  dataClassification: 'SYNTHETIC DEMO DATA';
  incidentId: string;
  title: string;
  executiveSummary: string;
  severity: Incident['severity'];
  riskScore: number;
  detectionTime: string;
  affectedAssets: string[];
  correlatedEvents: { id: string; timestamp: string; source: string; type: string; severity: string; device: string }[];
  timeline: { time: string; title: string; detail: string }[];
  agentFindings: { agent: string; finding: string; confidence: number }[];
  mitre: { id: string; name: string; tactic: string }[];
  attackPath: { tactic: string; observed: boolean; techniques: string[] }[];
  evidence: { title: string; detail: string; eventId?: string; weight: number }[];
  riskAssessment: { factor: string; score: number; detail: string }[];
  recommendations: { priority: string; action: string; rationale: string }[];
  analystNotes: { author: string; text: string; createdAt: string }[];
}

export function buildReport(meta: ReportMeta, incident: Incident, notes: AnalystNote[]): InvestigationReport {
  const exp = buildExplanation(incident);
  const path = buildAttackPath(incident);
  return {
    reportId: meta.id,
    generatedAt: meta.generatedAt,
    author: meta.author,
    status: meta.status,
    dataClassification: 'SYNTHETIC DEMO DATA',
    incidentId: incident.id,
    title: incident.title,
    executiveSummary: `${incident.description} ${exp.summary} Current status: ${incident.status}. Assigned analyst: ${incident.assignee}.`,
    severity: incident.severity,
    riskScore: incident.riskScore,
    detectionTime: incident.detectedAt,
    affectedAssets: incident.affectedAssets,
    correlatedEvents: incident.eventIds.map((id) => {
      const e = eventById.get(id)!;
      return { id, timestamp: e.timestamp, source: e.source, type: e.eventType, severity: e.severity, device: e.device };
    }),
    timeline: incident.timeline.map((t) => ({ time: t.time, title: t.title, detail: t.detail })),
    agentFindings: incident.agentFindings.map((f) => ({ agent: AGENTS.find((a) => a.id === f.agentId)?.name ?? f.agentId, finding: f.finding, confidence: f.confidence })),
    mitre: incident.mitre.map((id) => {
      const t = getTechnique(id);
      return { id, name: t.name, tactic: t.tactic };
    }),
    attackPath: path.stages.map((s) => ({ tactic: s.tactic, observed: s.observed, techniques: s.mitre })),
    evidence: incident.evidence.map((e) => ({ title: e.title, detail: e.detail, eventId: e.eventId, weight: e.weight })),
    riskAssessment: incident.riskFactors.map((f) => ({ factor: f.name, score: f.score, detail: f.detail })),
    recommendations: incident.recommendations,
    analystNotes: notes.filter((n) => n.incidentId === incident.id).map((n) => ({ author: n.author, text: n.text, createdAt: n.createdAt })),
  };
}
