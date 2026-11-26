import type { GraphEdge, GraphNode, GraphNodeType, KnowledgeGraph } from '@/types';
import { assetByHost } from './assets';
import { EVENTS } from './events';
import { INCIDENTS } from './incidents';
import { getTechnique } from './mitre';
import { THREATS } from './threats';

const NON_PERSON = new Set(['multiple (38)', 'unknown', 'anonymous', 'SYSTEM']);
const isExternal = (ip: string) => !ip.startsWith('10.');

/**
 * Builds the knowledge graph from the incident dataset so every relationship is
 * derived from an actual record (User → Event → Device → Alert → Incident → Technique).
 */
export function buildKnowledgeGraph(): KnowledgeGraph {
  const nodes = new Map<string, GraphNode>();
  const edges = new Map<string, GraphEdge>();

  const node = (id: string, label: string, type: GraphNodeType, incidentId: string, meta: Record<string, string> = {}) => {
    const existing = nodes.get(id);
    if (existing) {
      if (!existing.incidentIds.includes(incidentId)) existing.incidentIds.push(incidentId);
      return id;
    }
    nodes.set(id, { id, label, type, incidentIds: [incidentId], meta });
    return id;
  };
  const edge = (source: string, target: string, label: string) => {
    const id = `${source}->${target}`;
    if (!edges.has(id)) edges.set(id, { id, source, target, label });
  };

  INCIDENTS.forEach((inc) => {
    const incNode = node(`inc:${inc.id}`, inc.id, 'Incident', inc.id, { Title: inc.title, Severity: inc.severity, Status: inc.status, 'Risk score': String(inc.riskScore) });

    inc.mitre.forEach((tid) => {
      const t = getTechnique(tid);
      edge(incNode, node(`tech:${tid}`, tid, 'Technique', inc.id, { Name: t.name, Tactic: t.tactic }), 'maps to');
    });

    EVENTS.filter((e) => e.incidentId === inc.id).forEach((e) => {
      const evNode = node(`evt:${e.id}`, e.eventType, 'Event', inc.id, { 'Event ID': e.id, Source: e.source, Severity: e.severity, Time: e.timestamp });
      if (!NON_PERSON.has(e.username)) edge(node(`user:${e.username}`, e.username, 'User', inc.id, { Account: e.username }), evNode, 'performed');
      const asset = assetByHost.get(e.device);
      const devNode = node(`dev:${e.device}`, e.device, 'Device', inc.id, { Hostname: e.device, Kind: asset?.kind ?? 'Unknown', Criticality: asset?.criticality ?? '—', IP: asset?.ip ?? '—' });
      edge(evNode, devNode, 'observed on');
      if (asset) edge(devNode, node(`asset:${asset.service}`, asset.service, 'Asset', inc.id, { Service: asset.service, Owner: asset.owner, Criticality: asset.criticality }), 'hosts');
      if (isExternal(e.sourceIp)) edge(node(`ip:${e.sourceIp}`, e.sourceIp, 'IP', inc.id, { Address: e.sourceIp, Scope: 'External' }), evNode, 'source of');
      if (isExternal(e.destinationIp)) edge(evNode, node(`ip:${e.destinationIp}`, e.destinationIp, 'IP', inc.id, { Address: e.destinationIp, Scope: 'External' }), 'connected to');
    });

    THREATS.filter((t) => t.incidentId === inc.id).forEach((t) => {
      const alertNode = node(`alert:${t.id}`, t.title, 'Alert', inc.id, { 'Alert ID': t.id, Category: t.category, Confidence: `${t.confidence}%`, Detector: t.detector });
      t.evidence.forEach((ev) => nodes.has(`evt:${ev.eventId}`) && edge(`evt:${ev.eventId}`, alertNode, 'triggered'));
      edge(alertNode, incNode, 'escalated to');
    });
  });

  return { nodes: [...nodes.values()], edges: [...edges.values()] };
}

export const KNOWLEDGE_GRAPH = buildKnowledgeGraph();
