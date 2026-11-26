import type { Severity, Threat } from '@/types';
import { EVENTS, eventById } from './events';

const ev = (id: string, summary?: string) => ({ eventId: id, summary: summary ?? eventById.get(id)!.description });

/** Pick deterministic background events (not tied to an incident) for detections still under triage. */
function backgroundEvidence(type: string, severities: Severity[], n: number) {
  return EVENTS.filter((e) => !e.incidentId && e.eventType === type && severities.includes(e.severity))
    .slice(0, n)
    .map((e) => ev(e.id));
}

const firstTs = (evidence: { eventId: string }[]) =>
  evidence.map((e) => eventById.get(e.eventId)!.timestamp).sort()[0] ?? new Date().toISOString();

type Seed = Omit<Threat, 'detectedAt'>;

const SEEDS: Seed[] = [
  { id: 'THR-1088', title: 'Ransomware-related file encryption behaviour', category: 'Ransomware-related behavior', severity: 'Critical', confidence: 94, riskScore: 97, affectedSystems: ['FS-CLAIMS-01'], mitre: ['T1490', 'T1486'], evidence: [ev('EVT-48109'), ev('EVT-48110')], status: 'Escalated', incidentId: 'INC-2417', description: 'Shadow-copy deletion followed by mass high-entropy file rewrites on a file server.', detector: 'CC-EP-RANSOM-01' },
  { id: 'THR-1087', title: 'LSASS credential dumping', category: 'Credential compromise', severity: 'Critical', confidence: 90, riskScore: 92, affectedSystems: ['CLM-APP-04'], mitre: ['T1003.001'], evidence: [ev('EVT-48104')], status: 'Escalated', incidentId: 'INC-2417', description: 'Unsigned process read LSASS memory on a claims server.', detector: 'CC-EP-CRED-03' },
  { id: 'THR-1086', title: 'SMB admin-share lateral movement', category: 'Lateral movement', severity: 'High', confidence: 87, riskScore: 85, affectedSystems: ['CLM-APP-04', 'FS-CLAIMS-01'], mitre: ['T1021.002', 'T1570'], evidence: [ev('EVT-48105'), ev('EVT-48106')], status: 'Escalated', incidentId: 'INC-2417', description: 'Privileged account fanned out to admin shares and launched a remote service.', detector: 'CC-NET-LAT-02' },
  { id: 'THR-1085', title: 'Remote portal access without MFA', category: 'Suspicious authentication', severity: 'High', confidence: 78, riskScore: 74, affectedSystems: ['REMOTE-GW-01'], mitre: ['T1133', 'T1078'], evidence: [ev('EVT-48101'), ev('EVT-48102')], status: 'Escalated', incidentId: 'INC-2417', description: 'Session without MFA from a first-seen ASN and unregistered device.', detector: 'CC-ID-MFA-01' },
  { id: 'THR-1084', title: 'Large outbound transfer to unknown host', category: 'Potential data exfiltration', severity: 'Critical', confidence: 85, riskScore: 90, affectedSystems: ['FS-CLAIMS-01', 'EDGE-FW-01'], mitre: ['T1041'], evidence: [ev('EVT-48108'), ev('EVT-48107')], status: 'Escalated', incidentId: 'INC-2417', description: '4.2 GB HTTPS egress after an off-schedule bulk database read.', detector: 'CC-NET-EXF-01' },
  { id: 'THR-1083', title: 'Personal cloud upload with PII match', category: 'Potential data exfiltration', severity: 'Critical', confidence: 83, riskScore: 88, affectedSystems: ['DB-HR-02'], mitre: ['T1567.002', 'T1560.001'], evidence: [ev('EVT-48203'), ev('EVT-48204'), ev('EVT-48202')], status: 'Escalated', incidentId: 'INC-2414', description: 'Archive upload to personal cloud storage with SSN DLP match.', detector: 'CC-DLP-EGRESS-02' },
  { id: 'THR-1082', title: 'UAC bypass via fodhelper', category: 'Privilege escalation', severity: 'High', confidence: 88, riskScore: 81, affectedSystems: ['FIN-WS-112'], mitre: ['T1548.002', 'T1059.001'], evidence: [ev('EVT-47903'), ev('EVT-47901')], status: 'Escalated', incidentId: 'INC-2415', description: 'Office-spawned PowerShell followed by a UAC bypass.', detector: 'CC-EP-PRIV-04' },
  { id: 'THR-1081', title: 'Suspicious scheduled-task persistence', category: 'Suspicious endpoint activity', severity: 'High', confidence: 80, riskScore: 70, affectedSystems: ['FIN-WS-112'], mitre: ['T1053.005'], evidence: [ev('EVT-47904')], status: 'Escalated', incidentId: 'INC-2415', description: 'Task created to run a script from %APPDATA% every 30 minutes.', detector: 'CC-EP-PERS-02' },
  { id: 'THR-1080', title: 'Periodic beaconing to newly registered domain', category: 'Unusual network connections', severity: 'Medium', confidence: 72, riskScore: 58, affectedSystems: ['WS-ENG-044'], mitre: ['T1071.001', 'T1568'], evidence: [ev('EVT-47802'), ev('EVT-47801')], status: 'Escalated', incidentId: 'INC-2413', description: '60-second HTTPS beacon to a 3-day-old domain.', detector: 'CC-NET-BEACON-01' },
  { id: 'THR-1079', title: 'Password spraying against VPN', category: 'Brute-force login attempts', severity: 'High', confidence: 92, riskScore: 74, affectedSystems: ['VPN-GW-01'], mitre: ['T1110.003'], evidence: [ev('EVT-47501'), ev('EVT-47503')], status: 'Mitigated', incidentId: 'INC-2416', description: 'Many accounts, few passwords, one success.', detector: 'CC-ID-SPRAY-01' },
  { id: 'THR-1078', title: 'Post-phishing mailbox sign-in', category: 'Credential compromise', severity: 'High', confidence: 87, riskScore: 69, affectedSystems: ['MAIL-GW-01'], mitre: ['T1566.002', 'T1078'], evidence: [ev('EVT-46402'), ev('EVT-46401')], status: 'Mitigated', incidentId: 'INC-2412', description: 'External sign-in 40 minutes after a phishing click.', detector: 'CC-ID-PHISH-02' },
  { id: 'THR-1077', title: 'Credential tool and SMB lateral movement', category: 'Lateral movement', severity: 'High', confidence: 85, riskScore: 77, affectedSystems: ['WS-HR-019', 'CLM-APP-05'], mitre: ['T1003.001', 'T1021.002'], evidence: [ev('EVT-45201'), ev('EVT-45203')], status: 'Mitigated', incidentId: 'INC-2410', description: 'Workstation credential dumping followed by admin-share access.', detector: 'CC-NET-LAT-02' },
  { id: 'THR-1076', title: 'SQL injection probes (blocked)', category: 'Suspicious endpoint activity', severity: 'Low', confidence: 80, riskScore: 32, affectedSystems: ['PORTAL-WEB-01'], mitre: ['T1190'], evidence: [ev('EVT-45801')], status: 'Mitigated', incidentId: 'INC-2411', description: 'Automated SQLi scanner blocked by WAF.', detector: 'CC-APP-WAF-01' },
  { id: 'THR-1075', title: 'Impossible travel (benign)', category: 'Suspicious authentication', severity: 'Low', confidence: 64, riskScore: 21, affectedSystems: ['VPN-GW-01'], mitre: ['T1078.004'], evidence: [ev('EVT-44001')], status: 'False Positive', incidentId: 'INC-2409', description: 'Confirmed business travel.', detector: 'CC-ID-TRAVEL-01' },
  // Detections still in triage — evidence drawn from uncorrelated background telemetry
  { id: 'THR-1089', title: 'Repeated account lockouts on domain controllers', category: 'Brute-force login attempts', severity: 'Medium', confidence: 61, riskScore: 47, affectedSystems: ['DC-01', 'DC-02'], mitre: ['T1110'], evidence: backgroundEvidence('Account lockout', ['High', 'Medium'], 3), status: 'Active', description: 'Lockouts across several users; may be stale cached credentials.', detector: 'CC-ID-LOCK-01' },
  { id: 'THR-1090', title: 'Internal port scanning', category: 'Unusual network connections', severity: 'Medium', confidence: 66, riskScore: 52, affectedSystems: ['EDGE-FW-01', 'K8S-NODE-07'], mitre: ['T1046'], evidence: backgroundEvidence('Port scan detected', ['High', 'Medium'], 3), status: 'Active', description: 'Sequential probes; could be authorised vulnerability scanning.', detector: 'CC-NET-SCAN-01' },
  { id: 'THR-1091', title: 'Unusual outbound volume from workstation', category: 'Potential data exfiltration', severity: 'High', confidence: 58, riskScore: 63, affectedSystems: ['EDGE-FW-01'], mitre: ['T1041'], evidence: backgroundEvidence('Unusual outbound volume', ['High', 'Critical'], 2), status: 'Active', description: 'Egress above host baseline; not yet linked to other activity.', detector: 'CC-NET-EXF-02' },
  { id: 'THR-1092', title: 'Script interpreter launched by user process', category: 'Suspicious endpoint activity', severity: 'Medium', confidence: 54, riskScore: 44, affectedSystems: ['WS-CLIN-207'], mitre: ['T1059.001'], evidence: backgroundEvidence('Script execution', ['High', 'Medium'], 2), status: 'Active', description: 'Script execution outside of a managed deployment window.', detector: 'CC-EP-SCRIPT-01' },
];

export const THREATS: Threat[] = SEEDS.map((t) => ({ ...t, detectedAt: firstTs(t.evidence) })).sort((a, b) =>
  b.detectedAt.localeCompare(a.detectedAt),
);

export const THREAT_CATEGORIES = [
  'Suspicious authentication',
  'Brute-force login attempts',
  'Credential compromise',
  'Privilege escalation',
  'Lateral movement',
  'Unusual network connections',
  'Suspicious endpoint activity',
  'Potential data exfiltration',
  'Ransomware-related behavior',
];
