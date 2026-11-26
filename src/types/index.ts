export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';
export type LogSource = 'Authentication' | 'Network' | 'Endpoint' | 'Application' | 'Database';
export type CorrelationStatus = 'Correlated' | 'Pending' | 'Uncorrelated';
export type EventStatus = 'New' | 'Triaged' | 'Escalated' | 'Suppressed';
export type IncidentStatus = 'New' | 'Investigating' | 'Contained' | 'Resolved' | 'Closed';
export type TimeRange = '24h' | '7d' | '30d';

export interface MitreTechnique {
  id: string;
  name: string;
  tactic: string;
  description: string;
}

export interface SecurityEvent {
  id: string;
  timestamp: string; // ISO-8601
  source: LogSource;
  eventType: string;
  severity: Severity;
  status: EventStatus;
  username: string;
  sourceIp: string;
  destinationIp: string;
  device: string;
  description: string;
  correlation: CorrelationStatus;
  incidentId?: string;
  mitre?: string;
  /** true for events produced by the in-browser live stream simulator */
  simulated?: boolean;
}

export interface Threat {
  id: string;
  title: string;
  category: string;
  severity: Severity;
  confidence: number; // 0-100
  riskScore: number; // 0-100
  affectedSystems: string[];
  detectedAt: string;
  mitre: string[];
  evidence: { eventId: string; summary: string }[];
  status: 'Active' | 'Escalated' | 'Mitigated' | 'False Positive';
  incidentId?: string;
  description: string;
  detector: string;
}

export interface TimelineEntry {
  time: string;
  title: string;
  detail: string;
  kind: 'event' | 'detection' | 'agent' | 'analyst' | 'response';
  eventId?: string;
}

export interface Evidence {
  id: string;
  title: string;
  detail: string;
  eventId?: string;
  type: 'Log' | 'Process' | 'Network Flow' | 'Authentication' | 'File' | 'Intel Match';
  /** relative contribution to the detection, 0-1 (demo weighting, not a model output) */
  weight: number;
}

export interface RelatedEntity {
  type: 'User' | 'Device' | 'IP' | 'Asset' | 'Domain' | 'File Hash';
  value: string;
  role: string;
}

export type AgentId = 'triage' | 'identity' | 'network' | 'endpoint' | 'intel' | 'investigation';

export interface AgentFinding {
  agentId: AgentId;
  finding: string;
  confidence: number;
  evidenceRefs: string[];
}

export interface Recommendation {
  priority: 'Immediate' | 'Short-term' | 'Long-term';
  action: string;
  rationale: string;
}

export interface RiskFactor {
  name: string;
  score: number; // 0-10
  detail: string;
}

export interface Incident {
  id: string;
  title: string;
  category: string;
  severity: Severity;
  status: IncidentStatus;
  riskScore: number;
  primaryAsset: string;
  affectedAssets: string[];
  assignee: string;
  detectedAt: string;
  updatedAt: string;
  description: string;
  eventIds: string[];
  mitre: string[];
  timeline: TimelineEntry[];
  evidence: Evidence[];
  entities: RelatedEntity[];
  agentFindings: AgentFinding[];
  recommendations: Recommendation[];
  riskFactors: RiskFactor[];
  whyFlagged: string[];
  uncertainty: string[];
  confidence: number;
}

export interface IncidentPatch {
  status?: IncidentStatus;
  assignee?: string;
}

export interface AnalystNote {
  id: string;
  incidentId: string;
  author: string;
  text: string;
  createdAt: string;
}

export type AgentStatus = 'Active' | 'Processing' | 'Idle' | 'Offline';

export interface AgentExecution {
  id: string;
  incidentId: string;
  startedAt: string;
  durationMs: number;
  summary: string;
  evidenceRefs: string[];
  findings: string[];
  outcome: 'Completed' | 'Escalated' | 'No Findings';
}

export interface Agent {
  id: AgentId;
  name: string;
  role: string;
  description: string;
  status: AgentStatus;
  assignedIncident?: string;
  currentTask: string;
  lastExecution: string;
  findingsCount: number;
  capabilities: string[];
  dataSources: LogSource[];
  executions: AgentExecution[];
}

export type GraphNodeType = 'User' | 'Device' | 'IP' | 'Event' | 'Alert' | 'Incident' | 'Asset' | 'Technique';

export interface GraphNode {
  id: string;
  label: string;
  type: GraphNodeType;
  incidentIds: string[];
  meta: Record<string, string>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}

export interface KnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface AttackStage {
  id: string;
  tactic: string;
  label: string;
  mitre: string[];
  timestamp?: string;
  assets: string[];
  risk: Severity;
  evidence: string[];
  observed: boolean;
  description: string;
}

export interface StagePrediction {
  tactic: string;
  technique: string;
  likelihood: 'Likely' | 'Possible' | 'Less likely';
  rationale: string;
  watchFor: string[];
}

export interface AttackPath {
  incidentId: string;
  title: string;
  stages: AttackStage[];
  predictions: StagePrediction[];
}

export type IndicatorType = 'IP' | 'Domain' | 'File Hash' | 'URL' | 'Email';

export interface ThreatIndicator {
  id: string;
  type: IndicatorType;
  value: string;
  confidence: number;
  severity: Severity;
  source: string;
  firstSeen: string;
  lastSeen: string;
  tags: string[];
  mitre: string[];
  relatedIncidents: string[];
  description: string;
}

export interface Explanation {
  incidentId: string;
  summary: string;
  whyFlagged: string[];
  contributions: { factor: string; weight: number; eventId?: string; detail: string }[];
  riskFactors: RiskFactor[];
  riskScore: number;
  confidence: number;
  uncertainty: string[];
  techniques: MitreTechnique[];
  recommendations: Recommendation[];
  method: 'demo-weighted-evidence';
}

export interface ReportMeta {
  id: string;
  incidentId: string;
  title: string;
  generatedAt: string;
  author: string;
  status: 'Draft' | 'Final';
  severity: Severity;
}

export interface DashboardOverview {
  totalEvents: number;
  activeThreats: number;
  criticalIncidents: number;
  resolvedIncidents: number;
  monitoredAssets: number;
  agentsOnline: number;
  agentsTotal: number;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  severity: Severity;
  createdAt: string;
  read: boolean;
  link?: string;
}
