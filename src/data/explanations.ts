import type { Explanation, Incident } from '@/types';
import { INCIDENTS } from './incidents';
import { getTechnique } from './mitre';

/**
 * Builds a human-readable explanation from the incident's evidence weights and risk factors.
 * Method "demo-weighted-evidence": weights are authored with the scenario. They are NOT
 * SHAP/LIME attributions and no ML model output is involved.
 */
export function buildExplanation(incident: Incident): Explanation {
  const total = incident.evidence.reduce((s, e) => s + e.weight, 0) || 1;
  const contributions = incident.evidence
    .map((e) => ({ factor: e.title, weight: Math.round((e.weight / total) * 1000) / 10, eventId: e.eventId, detail: e.detail }))
    .sort((a, b) => b.weight - a.weight);
  const top = contributions.slice(0, 2).map((c) => c.factor.toLowerCase());
  const summary =
    `${incident.id} was flagged as ${incident.severity.toLowerCase()} (risk ${incident.riskScore}/100) because ` +
    `${top.join(' and ')} together account for ${Math.round(contributions.slice(0, 2).reduce((s, c) => s + c.weight, 0))}% of the weighted evidence. ` +
    `The activity spans ${incident.affectedAssets.length} asset(s) and maps to ${incident.mitre.length} ATT&CK technique(s).`;
  return {
    incidentId: incident.id,
    summary,
    whyFlagged: incident.whyFlagged,
    contributions,
    riskFactors: incident.riskFactors,
    riskScore: incident.riskScore,
    confidence: incident.confidence,
    uncertainty: incident.uncertainty,
    techniques: incident.mitre.map(getTechnique),
    recommendations: incident.recommendations,
    method: 'demo-weighted-evidence',
  };
}

export const EXPLANATIONS: Explanation[] = INCIDENTS.map(buildExplanation);
