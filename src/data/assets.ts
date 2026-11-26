/**
 * Fictional organisation: "Northwind Health Services" (synthetic). All IP addresses use
 * RFC 1918 private ranges or RFC 5737 documentation ranges; domains use the reserved
 * .example TLD. None of these identifiers refer to real systems.
 */

/** Fixed anchor so every timestamp in the demo dataset is reproducible. */
export const DEMO_NOW = new Date('2026-10-22T14:30:00Z').getTime();
export const HOUR = 3_600_000;
export const isoAgo = (hours: number) => new Date(DEMO_NOW - hours * HOUR).toISOString();

export type AssetCriticality = 'Tier 0' | 'Tier 1' | 'Tier 2' | 'Tier 3';

export interface Asset {
  hostname: string;
  ip: string;
  kind: 'Domain Controller' | 'Server' | 'Database' | 'Workstation' | 'Gateway' | 'Web App';
  criticality: AssetCriticality;
  service: string;
  owner: string;
}

export const ASSETS: Asset[] = [
  { hostname: 'DC-01', ip: '10.10.1.10', kind: 'Domain Controller', criticality: 'Tier 0', service: 'Active Directory', owner: 'Identity Ops' },
  { hostname: 'DC-02', ip: '10.10.1.11', kind: 'Domain Controller', criticality: 'Tier 0', service: 'Active Directory', owner: 'Identity Ops' },
  { hostname: 'REMOTE-GW-01', ip: '10.10.0.5', kind: 'Gateway', criticality: 'Tier 1', service: 'Remote Access Portal', owner: 'Network Ops' },
  { hostname: 'VPN-GW-01', ip: '10.10.0.6', kind: 'Gateway', criticality: 'Tier 1', service: 'Corporate VPN', owner: 'Network Ops' },
  { hostname: 'EDGE-FW-01', ip: '10.10.0.1', kind: 'Gateway', criticality: 'Tier 1', service: 'Perimeter Firewall', owner: 'Network Ops' },
  { hostname: 'MAIL-GW-01', ip: '10.10.0.25', kind: 'Gateway', criticality: 'Tier 1', service: 'Email Gateway', owner: 'Messaging' },
  { hostname: 'CLM-APP-04', ip: '10.20.4.14', kind: 'Server', criticality: 'Tier 1', service: 'Claims Processing', owner: 'Revenue Cycle IT' },
  { hostname: 'CLM-APP-05', ip: '10.20.4.15', kind: 'Server', criticality: 'Tier 1', service: 'Claims Processing', owner: 'Revenue Cycle IT' },
  { hostname: 'FS-CLAIMS-01', ip: '10.20.5.21', kind: 'Server', criticality: 'Tier 1', service: 'Claims File Store', owner: 'Revenue Cycle IT' },
  { hostname: 'DB-CLAIMS-01', ip: '10.20.6.31', kind: 'Database', criticality: 'Tier 0', service: 'Claims Database', owner: 'Data Platform' },
  { hostname: 'DB-HR-02', ip: '10.20.6.42', kind: 'Database', criticality: 'Tier 1', service: 'HR Records', owner: 'Data Platform' },
  { hostname: 'EHR-APP-02', ip: '10.20.7.12', kind: 'Server', criticality: 'Tier 0', service: 'Electronic Health Records', owner: 'Clinical IT' },
  { hostname: 'PHARM-API-01', ip: '10.20.7.33', kind: 'Web App', criticality: 'Tier 1', service: 'Pharmacy Eligibility API', owner: 'Clinical IT' },
  { hostname: 'PORTAL-WEB-01', ip: '10.30.1.20', kind: 'Web App', criticality: 'Tier 2', service: 'Patient Portal', owner: 'Digital' },
  { hostname: 'BKP-SRV-01', ip: '10.20.9.10', kind: 'Server', criticality: 'Tier 1', service: 'Backup Vault', owner: 'Infrastructure' },
  { hostname: 'FIN-WS-112', ip: '10.40.2.112', kind: 'Workstation', criticality: 'Tier 2', service: 'Finance Workstation', owner: 'Finance' },
  { hostname: 'WS-ENG-044', ip: '10.40.3.44', kind: 'Workstation', criticality: 'Tier 3', service: 'Engineering Workstation', owner: 'Engineering' },
  { hostname: 'WS-HR-019', ip: '10.40.4.19', kind: 'Workstation', criticality: 'Tier 3', service: 'HR Workstation', owner: 'Human Resources' },
  { hostname: 'WS-SOC-003', ip: '10.40.9.3', kind: 'Workstation', criticality: 'Tier 2', service: 'SOC Analyst Workstation', owner: 'Security' },
  { hostname: 'WS-CLIN-207', ip: '10.40.5.207', kind: 'Workstation', criticality: 'Tier 3', service: 'Clinical Workstation', owner: 'Clinical IT' },
  { hostname: 'WS-CLIN-208', ip: '10.40.5.208', kind: 'Workstation', criticality: 'Tier 3', service: 'Clinical Workstation', owner: 'Clinical IT' },
  { hostname: 'WS-BILL-031', ip: '10.40.6.31', kind: 'Workstation', criticality: 'Tier 3', service: 'Billing Workstation', owner: 'Revenue Cycle IT' },
  { hostname: 'K8S-NODE-07', ip: '10.50.0.17', kind: 'Server', criticality: 'Tier 2', service: 'Container Platform', owner: 'Platform Eng' },
  { hostname: 'SIEM-COL-01', ip: '10.10.9.50', kind: 'Server', criticality: 'Tier 1', service: 'Log Collector', owner: 'Security' },
];

export const assetByHost = new Map(ASSETS.map((a) => [a.hostname, a]));

export const USERS = [
  'm.ortiz',
  'svc-claims-etl',
  'r.patel',
  't.nguyen',
  'a.kowalski',
  'svc-reporting',
  'j.mensah',
  'l.fischer',
  'k.osei',
  'admin.helpdesk',
  'svc-backup',
  'd.silva',
  'p.yamada',
  'e.brennan',
];

/** External addresses from documentation ranges, used as "suspicious" sources. */
export const EXTERNAL_IPS = ['203.0.113.77', '203.0.113.140', '203.0.113.9', '198.51.100.23', '198.51.100.88', '192.0.2.44', '192.0.2.61', '198.51.100.150'];
