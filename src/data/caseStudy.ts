import type { AgentId } from '@/types';

export interface CaseStudyStep {
  id: number;
  title: string;
  phase: 'Detection' | 'Correlation' | 'Investigation' | 'Reporting';
  description: string;
  eventIds: string[];
  agent?: AgentId;
  agentOutput?: string;
  /** cumulative incident risk after this step */
  risk: number;
}

/**
 * Deterministic replay of INC-2417. Synthetic telemetry inspired by the general context of the
 * 2024 Change Healthcare ransomware incident; these events are NOT historical records.
 */
export const CASE_STUDY_INCIDENT = 'INC-2417';

export const CASE_STUDY_STEPS: CaseStudyStep[] = [
  { id: 1, phase: 'Detection', title: 'Suspicious authentication', description: 'Remote-access portal sign-in with no MFA challenge from a first-seen network.', eventIds: ['EVT-48101'], agent: 'identity', agentOutput: 'Session for m.ortiz lacks MFA; ASN never seen for this user in 90 days.', risk: 34 },
  { id: 2, phase: 'Detection', title: 'Potential credential compromise', description: 'Same session continues from an unregistered device fingerprint.', eventIds: ['EVT-48102'], agent: 'identity', agentOutput: 'Device fingerprint mismatch raises compromise likelihood for m.ortiz.', risk: 45 },
  { id: 3, phase: 'Detection', title: 'Unusual account activity', description: 'Burst LDAP enumeration of 214 directory objects from a claims server session.', eventIds: ['EVT-48103'], agent: 'triage', agentOutput: 'Discovery behaviour from a non-admin account — priority raised to P2.', risk: 58 },
  { id: 4, phase: 'Detection', title: 'Suspicious access to internal assets', description: 'Unsigned process reads LSASS memory on CLM-APP-04.', eventIds: ['EVT-48104'], agent: 'endpoint', agentOutput: 'svchelper.exe is unsigned and first seen fleet-wide; LSASS read indicates credential dumping.', risk: 72 },
  { id: 5, phase: 'Detection', title: 'Possible lateral movement', description: 'Helpdesk admin account fans out to ADMIN$ shares and launches a remote service.', eventIds: ['EVT-48105', 'EVT-48106'], agent: 'network', agentOutput: '6 hosts reached over SMB in 9 minutes from CLM-APP-04.', risk: 81 },
  { id: 6, phase: 'Detection', title: 'Ransomware-related indicators', description: 'Bulk data read, 4.2 GB egress, shadow-copy deletion and mass file encryption.', eventIds: ['EVT-48107', 'EVT-48108', 'EVT-48109', 'EVT-48110'], agent: 'endpoint', agentOutput: 'vssadmin deletion followed by 3,800 high-entropy rewrites — ransomware pattern.', risk: 96 },
  { id: 7, phase: 'Correlation', title: 'Incident correlation', description: 'Correlation engine links 10 events across 4 log sources and 5 assets into INC-2417.', eventIds: [], agent: 'triage', agentOutput: 'Priority P1. Tier-0 and Tier-1 assets affected.', risk: 96 },
  { id: 8, phase: 'Investigation', title: 'Multi-agent investigation', description: 'Threat Intelligence Agent maps 10 techniques; Investigation Agent assembles the evidence chain.', eventIds: [], agent: 'intel', agentOutput: '198.51.100.23 matches synthetic-feed indicator IOC-0003 ("ransomware staging").', risk: 96 },
  { id: 9, phase: 'Investigation', title: 'Attack-path visualisation', description: 'Observed stages from Initial Access to Impact are placed on the attack path.', eventIds: [], agent: 'investigation', agentOutput: 'Continuous chain across 7 observed tactics; no unexplained gaps between stages.', risk: 96 },
  { id: 10, phase: 'Reporting', title: 'Evidence-based incident report', description: 'Report drafted with cited events, ATT&CK mapping and recommended actions.', eventIds: [], agent: 'investigation', agentOutput: 'Report RPT-0318 drafted for analyst review.', risk: 96 },
];
