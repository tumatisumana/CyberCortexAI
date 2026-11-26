import type { AttackPath, AttackStage, Incident, Severity, StagePrediction } from '@/types';
import { severityRank } from '@/utils/severity';
import { EVENTS } from './events';
import { INCIDENTS } from './incidents';
import { TACTIC_ORDER, getTechnique } from './mitre';

/** Canonical progression used to place hypothesised (unobserved) stages. */
export const CANONICAL_CHAIN = ['Initial Access', 'Credential Access', 'Privilege Escalation', 'Lateral Movement', 'Collection', 'Exfiltration'];

/**
 * Scenario-based "next stage" hypotheses keyed by the furthest observed tactic.
 * These are predefined playbook expectations, not model predictions.
 */
const NEXT_STAGE: Record<string, StagePrediction[]> = {
  'Initial Access': [
    { tactic: 'Discovery', technique: 'T1087.002', likelihood: 'Likely', rationale: 'After gaining a foothold, actors typically enumerate accounts and groups.', watchFor: ['LDAP query bursts', 'net group "Domain Admins" commands'] },
    { tactic: 'Credential Access', technique: 'T1003.001', likelihood: 'Possible', rationale: 'Credential theft enables privilege escalation.', watchFor: ['LSASS handle requests', 'New unsigned binaries on servers'] },
  ],
  'Execution': [
    { tactic: 'Persistence', technique: 'T1053.005', likelihood: 'Likely', rationale: 'Loaders commonly establish scheduled-task persistence.', watchFor: ['New scheduled tasks', 'Run-key modifications'] },
  ],
  'Persistence': [
    { tactic: 'Credential Access', technique: 'T1003.001', likelihood: 'Likely', rationale: 'With elevated persistence, credential dumping is a common next step.', watchFor: ['LSASS access', 'SAM hive reads'] },
    { tactic: 'Lateral Movement', technique: 'T1021.001', likelihood: 'Possible', rationale: 'Harvested credentials allow RDP to adjacent hosts.', watchFor: ['RDP from workstation to servers', 'New logon type 10'] },
  ],
  'Privilege Escalation': [
    { tactic: 'Credential Access', technique: 'T1003.001', likelihood: 'Likely', rationale: 'High-integrity access permits LSASS memory reads.', watchFor: ['LSASS access', 'procdump-like command lines'] },
    { tactic: 'Discovery', technique: 'T1087.002', likelihood: 'Possible', rationale: 'Domain reconnaissance to locate privileged targets.', watchFor: ['LDAP enumeration'] },
  ],
  'Credential Access': [
    { tactic: 'Lateral Movement', technique: 'T1021.002', likelihood: 'Likely', rationale: 'Compromised credentials are typically used to reach admin shares.', watchFor: ['ADMIN$ / C$ access', 'Remote service creation'] },
    { tactic: 'Discovery', technique: 'T1046', likelihood: 'Possible', rationale: 'Service scanning to choose lateral targets.', watchFor: ['TCP 445/3389 sweeps'] },
  ],
  'Discovery': [
    { tactic: 'Lateral Movement', technique: 'T1021.002', likelihood: 'Likely', rationale: 'Discovered hosts become lateral targets.', watchFor: ['Admin-share connections'] },
  ],
  'Lateral Movement': [
    { tactic: 'Collection', technique: 'T1005', likelihood: 'Likely', rationale: 'Access to file and database servers enables bulk collection.', watchFor: ['Off-schedule bulk reads', 'Archive creation'] },
    { tactic: 'Impact', technique: 'T1486', likelihood: 'Possible', rationale: 'Wide admin access is a ransomware precondition.', watchFor: ['vssadmin / wbadmin deletions', 'Mass rename events'] },
  ],
  'Collection': [
    { tactic: 'Exfiltration', technique: 'T1041', likelihood: 'Likely', rationale: 'Collected data is usually staged then transferred out.', watchFor: ['Large outbound transfers', 'Cloud-storage uploads'] },
  ],
  'Command and Control': [
    { tactic: 'Discovery', technique: 'T1087.002', likelihood: 'Possible', rationale: 'An established C2 channel is often followed by hands-on reconnaissance.', watchFor: ['Directory queries from the beaconing host'] },
    { tactic: 'Credential Access', technique: 'T1003.001', likelihood: 'Less likely', rationale: 'Credential theft may follow if the host has privileged sessions.', watchFor: ['LSASS access on WS-ENG-044'] },
  ],
  'Exfiltration': [
    { tactic: 'Impact', technique: 'T1486', likelihood: 'Possible', rationale: 'Double-extortion playbooks encrypt after exfiltration.', watchFor: ['Shadow-copy deletion', 'High-entropy file writes'] },
    { tactic: 'Exfiltration', technique: 'T1567.002', likelihood: 'Possible', rationale: 'Further uploads from additional data stores.', watchFor: ['Uploads from other service accounts'] },
  ],
  'Impact': [
    { tactic: 'Impact', technique: 'T1486', likelihood: 'Likely', rationale: 'Encryption commonly spreads to other servers reachable with the same privileged account.', watchFor: ['Mass rename on CLM-APP-05, BKP-SRV-01', 'New services via ADMIN$'] },
    { tactic: 'Impact', technique: 'T1490', likelihood: 'Likely', rationale: 'Backup infrastructure is a frequent follow-on target.', watchFor: ['Access to BKP-SRV-01', 'Backup job deletions'] },
    { tactic: 'Exfiltration', technique: 'T1041', likelihood: 'Possible', rationale: 'Extortion leak preparation may continue.', watchFor: ['Additional egress to 198.51.100.0/24'] },
  ],
};

function maxSeverity(list: Severity[]): Severity {
  return list.reduce<Severity>((m, s) => (severityRank[s] > severityRank[m] ? s : m), 'Low');
}

export function buildAttackPath(incident: Incident): AttackPath {
  const events = EVENTS.filter((e) => e.incidentId === incident.id);
  const byTactic = new Map<string, string[]>();
  incident.mitre.forEach((tid) => {
    const tactic = getTechnique(tid).tactic;
    byTactic.set(tactic, [...(byTactic.get(tactic) ?? []), tid]);
  });

  const observed: AttackStage[] = [...byTactic.entries()].map(([tactic, techniques]) => {
    const evs = events.filter((e) => e.mitre && techniques.includes(e.mitre));
    return {
      id: `${incident.id}-${tactic.replace(/\s+/g, '-').toLowerCase()}`,
      tactic,
      label: getTechnique(techniques[0]).name.split(':')[0],
      mitre: techniques,
      timestamp: evs.map((e) => e.timestamp).sort()[0],
      assets: [...new Set(evs.map((e) => e.device))],
      risk: evs.length ? maxSeverity(evs.map((e) => e.severity)) : incident.severity,
      evidence: evs.map((e) => e.id),
      observed: true,
      description: evs.map((e) => e.description).join(' ') || `Mapped from incident technique ${techniques.join(', ')}.`,
    };
  });

  const observedTactics = new Set(observed.map((s) => s.tactic));
  const lastCanonical = Math.max(...observed.map((s) => CANONICAL_CHAIN.indexOf(s.tactic)));
  const hypothesised: AttackStage[] = CANONICAL_CHAIN.slice(0, Math.max(lastCanonical, 0))
    .filter((t) => !observedTactics.has(t) && lastCanonical > 0)
    .map((tactic) => ({
      id: `${incident.id}-hyp-${tactic.replace(/\s+/g, '-').toLowerCase()}`,
      tactic,
      label: 'Hypothesised stage',
      mitre: [],
      assets: [incident.primaryAsset],
      risk: 'Medium',
      evidence: [],
      observed: false,
      description: `No telemetry observed for ${tactic}. Placed to complete the canonical progression; analysts should look for supporting evidence.`,
    }));

  const stages = [...observed, ...hypothesised].sort((a, b) => TACTIC_ORDER.indexOf(a.tactic) - TACTIC_ORDER.indexOf(b.tactic));
  const furthest = [...observed].sort((a, b) => TACTIC_ORDER.indexOf(b.tactic) - TACTIC_ORDER.indexOf(a.tactic))[0];

  return {
    incidentId: incident.id,
    title: incident.title,
    stages,
    predictions: furthest ? NEXT_STAGE[furthest.tactic] ?? [] : [],
  };
}

export const ATTACK_PATHS: AttackPath[] = INCIDENTS.map(buildAttackPath);
