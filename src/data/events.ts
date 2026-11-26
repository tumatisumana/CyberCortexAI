import type { LogSource, SecurityEvent, Severity } from '@/types';
import { createRng } from '@/utils/random';
import { ASSETS, DEMO_NOW, EXTERNAL_IPS, HOUR, USERS, isoAgo } from './assets';

type Curated = Omit<SecurityEvent, 'timestamp' | 'status' | 'correlation'> & { hoursAgo: number };

/**
 * Hand-authored events that make up each synthetic incident. Every one of these is
 * referenced by an incident, threat, graph edge and attack-path stage.
 */
const CURATED: Curated[] = [
  // INC-2417 — healthcare ransomware-inspired scenario (synthetic telemetry)
  { id: 'EVT-48101', hoursAgo: 28.2, source: 'Authentication', eventType: 'Remote portal sign-in without MFA', severity: 'High', username: 'm.ortiz', sourceIp: '203.0.113.77', destinationIp: '10.10.0.5', device: 'REMOTE-GW-01', description: 'Successful sign-in to the remote access portal with no MFA challenge, from an ASN never seen for this account.', incidentId: 'INC-2417', mitre: 'T1133' },
  { id: 'EVT-48102', hoursAgo: 27.9, source: 'Authentication', eventType: 'New device fingerprint', severity: 'Medium', username: 'm.ortiz', sourceIp: '203.0.113.77', destinationIp: '10.10.0.5', device: 'REMOTE-GW-01', description: 'Session established from an unregistered device fingerprint and unusual locale settings.', incidentId: 'INC-2417', mitre: 'T1078' },
  { id: 'EVT-48103', hoursAgo: 26.1, source: 'Application', eventType: 'Directory enumeration', severity: 'High', username: 'm.ortiz', sourceIp: '10.20.4.14', destinationIp: '10.10.1.11', device: 'DC-02', description: '214 directory objects (users, groups, admins) queried over LDAP within 4 minutes from a claims server session.', incidentId: 'INC-2417', mitre: 'T1087.002' },
  { id: 'EVT-48104', hoursAgo: 20.4, source: 'Endpoint', eventType: 'LSASS memory access', severity: 'Critical', username: 'm.ortiz', sourceIp: '10.20.4.14', destinationIp: '10.20.4.14', device: 'CLM-APP-04', description: 'Unsigned process "svchelper.exe" opened lsass.exe with PROCESS_VM_READ rights.', incidentId: 'INC-2417', mitre: 'T1003.001' },
  { id: 'EVT-48105', hoursAgo: 14.2, source: 'Network', eventType: 'SMB admin share fan-out', severity: 'High', username: 'admin.helpdesk', sourceIp: '10.20.4.14', destinationIp: '10.20.5.21', device: 'CLM-APP-04', description: 'ADMIN$ / C$ connections from CLM-APP-04 to 6 internal hosts in 9 minutes using a helpdesk admin account.', incidentId: 'INC-2417', mitre: 'T1021.002' },
  { id: 'EVT-48106', hoursAgo: 13.6, source: 'Endpoint', eventType: 'Remote tool transfer', severity: 'High', username: 'admin.helpdesk', sourceIp: '10.20.4.14', destinationIp: '10.20.5.21', device: 'FS-CLAIMS-01', description: 'Executable written to ADMIN$ share and launched as a service on FS-CLAIMS-01.', incidentId: 'INC-2417', mitre: 'T1570' },
  { id: 'EVT-48107', hoursAgo: 9.1, source: 'Database', eventType: 'Bulk table read', severity: 'High', username: 'svc-claims-etl', sourceIp: '10.20.5.21', destinationIp: '10.20.6.31', device: 'DB-CLAIMS-01', description: '1.9M rows read from claims tables by an ETL service account outside its scheduled window.', incidentId: 'INC-2417', mitre: 'T1005' },
  { id: 'EVT-48108', hoursAgo: 2.9, source: 'Network', eventType: 'Large outbound transfer', severity: 'Critical', username: 'svc-claims-etl', sourceIp: '10.20.5.21', destinationIp: '198.51.100.23', device: 'EDGE-FW-01', description: '4.2 GB sent over HTTPS to an external address with no prior history in 30 days.', incidentId: 'INC-2417', mitre: 'T1041' },
  { id: 'EVT-48109', hoursAgo: 2.7, source: 'Endpoint', eventType: 'Shadow copy deletion', severity: 'Critical', username: 'admin.helpdesk', sourceIp: '10.20.5.21', destinationIp: '10.20.5.21', device: 'FS-CLAIMS-01', description: 'Command line "vssadmin delete shadows /all /quiet" executed by a service process.', incidentId: 'INC-2417', mitre: 'T1490' },
  { id: 'EVT-48110', hoursAgo: 2.5, source: 'Endpoint', eventType: 'Mass file encryption pattern', severity: 'Critical', username: 'admin.helpdesk', sourceIp: '10.20.5.21', destinationIp: '10.20.5.21', device: 'FS-CLAIMS-01', description: '3,800 files renamed with a new extension and high-entropy writes in 90 seconds.', incidentId: 'INC-2417', mitre: 'T1486' },

  // INC-2416 — password spraying against VPN
  { id: 'EVT-47501', hoursAgo: 51.0, source: 'Authentication', eventType: 'Failed login burst', severity: 'Medium', username: 'multiple (38)', sourceIp: '192.0.2.44', destinationIp: '10.10.0.6', device: 'VPN-GW-01', description: '412 failed VPN logins across 38 distinct accounts in 12 minutes using 3 common passwords.', incidentId: 'INC-2416', mitre: 'T1110.003' },
  { id: 'EVT-47502', hoursAgo: 50.7, source: 'Network', eventType: 'Firewall deny spike', severity: 'Low', username: 'unknown', sourceIp: '192.0.2.44', destinationIp: '10.10.0.6', device: 'EDGE-FW-01', description: 'Rate-limit threshold triggered for a single external source.', incidentId: 'INC-2416', mitre: 'T1110.003' },
  { id: 'EVT-47503', hoursAgo: 50.5, source: 'Authentication', eventType: 'Successful login after failures', severity: 'High', username: 't.nguyen', sourceIp: '192.0.2.44', destinationIp: '10.10.0.6', device: 'VPN-GW-01', description: 'Account t.nguyen authenticated successfully from the spraying source after 11 failures.', incidentId: 'INC-2416', mitre: 'T1110.003' },
  { id: 'EVT-47504', hoursAgo: 50.2, source: 'Authentication', eventType: 'Account disabled', severity: 'Low', username: 't.nguyen', sourceIp: '10.40.9.3', destinationIp: '10.10.1.10', device: 'DC-01', description: 'Account disabled and sessions revoked by SOC analyst.', incidentId: 'INC-2416' },

  // INC-2415 — PowerShell + UAC bypass on finance workstation
  { id: 'EVT-47901', hoursAgo: 6.4, source: 'Endpoint', eventType: 'Encoded PowerShell', severity: 'High', username: 'r.patel', sourceIp: '10.40.2.112', destinationIp: '10.40.2.112', device: 'FIN-WS-112', description: 'powershell.exe launched with -EncodedCommand by winword.exe (Office macro parent).', incidentId: 'INC-2415', mitre: 'T1059.001' },
  { id: 'EVT-47902', hoursAgo: 6.3, source: 'Network', eventType: 'Script download', severity: 'Medium', username: 'r.patel', sourceIp: '10.40.2.112', destinationIp: '203.0.113.140', device: 'FIN-WS-112', description: 'HTTP GET for a .ps1 payload from an external host with low reputation.', incidentId: 'INC-2415', mitre: 'T1071.001' },
  { id: 'EVT-47903', hoursAgo: 6.1, source: 'Endpoint', eventType: 'UAC bypass attempt', severity: 'Critical', username: 'r.patel', sourceIp: '10.40.2.112', destinationIp: '10.40.2.112', device: 'FIN-WS-112', description: 'Registry modification of ms-settings shell handler followed by fodhelper.exe spawning a high-integrity shell.', incidentId: 'INC-2415', mitre: 'T1548.002' },
  { id: 'EVT-47904', hoursAgo: 6.0, source: 'Endpoint', eventType: 'Scheduled task created', severity: 'High', username: 'SYSTEM', sourceIp: '10.40.2.112', destinationIp: '10.40.2.112', device: 'FIN-WS-112', description: 'Scheduled task "OneDriveSyncCheck" created to run a script from %APPDATA% every 30 minutes.', incidentId: 'INC-2415', mitre: 'T1053.005' },

  // INC-2414 — HR database exfiltration
  { id: 'EVT-48201', hoursAgo: 1.4, source: 'Database', eventType: 'Privileged bulk export', severity: 'High', username: 'svc-reporting', sourceIp: '10.20.6.42', destinationIp: '10.20.6.42', device: 'DB-HR-02', description: 'SELECT * on employee_records (412k rows) by reporting account outside normal report schedule.', incidentId: 'INC-2414', mitre: 'T1005' },
  { id: 'EVT-48202', hoursAgo: 1.2, source: 'Endpoint', eventType: 'Archive creation', severity: 'High', username: 'svc-reporting', sourceIp: '10.20.6.42', destinationIp: '10.20.6.42', device: 'DB-HR-02', description: 'Password-protected 7z archive (1.1 GB) created in a temp directory.', incidentId: 'INC-2414', mitre: 'T1560.001' },
  { id: 'EVT-48203', hoursAgo: 0.9, source: 'Network', eventType: 'Cloud storage upload', severity: 'Critical', username: 'svc-reporting', sourceIp: '10.20.6.42', destinationIp: '198.51.100.88', device: 'EDGE-FW-01', description: '1.1 GB HTTPS upload to files.storage-sync.example, a personal cloud storage domain.', incidentId: 'INC-2414', mitre: 'T1567.002' },
  { id: 'EVT-48204', hoursAgo: 0.8, source: 'Application', eventType: 'DLP policy match', severity: 'High', username: 'svc-reporting', sourceIp: '10.20.6.42', destinationIp: '198.51.100.88', device: 'SIEM-COL-01', description: 'DLP rule "PII - Employee SSN pattern" matched on outbound session sample.', incidentId: 'INC-2414', mitre: 'T1567.002' },

  // INC-2413 — beaconing to newly registered domain
  { id: 'EVT-47801', hoursAgo: 18.5, source: 'Network', eventType: 'DNS query to new domain', severity: 'Medium', username: 'p.yamada', sourceIp: '10.40.3.44', destinationIp: '10.10.1.10', device: 'WS-ENG-044', description: 'DNS resolution of cdn-update.badhost.example, registered 3 days ago.', incidentId: 'INC-2413', mitre: 'T1568' },
  { id: 'EVT-47802', hoursAgo: 18.2, source: 'Network', eventType: 'Periodic HTTPS beacon', severity: 'High', username: 'p.yamada', sourceIp: '10.40.3.44', destinationIp: '192.0.2.61', device: 'WS-ENG-044', description: 'HTTPS connections every 60s ±2s with 312-byte payloads for 5 hours.', incidentId: 'INC-2413', mitre: 'T1071.001' },
  { id: 'EVT-47803', hoursAgo: 17.9, source: 'Endpoint', eventType: 'Unsigned binary execution', severity: 'Medium', username: 'p.yamada', sourceIp: '10.40.3.44', destinationIp: '10.40.3.44', device: 'WS-ENG-044', description: 'Unsigned binary "updater_x64.exe" executed from the Downloads folder.', incidentId: 'INC-2413', mitre: 'T1071.001' },

  // INC-2412 — phishing credential harvest (resolved)
  { id: 'EVT-46401', hoursAgo: 122, source: 'Application', eventType: 'Phishing link click', severity: 'Medium', username: 'j.mensah', sourceIp: '10.40.5.207', destinationIp: '10.10.0.25', device: 'MAIL-GW-01', description: 'User clicked a rewritten link to login-portal-verify.example from a reported phishing email.', incidentId: 'INC-2412', mitre: 'T1566.002' },
  { id: 'EVT-46402', hoursAgo: 121.5, source: 'Authentication', eventType: 'Sign-in from new location', severity: 'High', username: 'j.mensah', sourceIp: '203.0.113.9', destinationIp: '10.10.0.25', device: 'MAIL-GW-01', description: 'Mailbox sign-in from an external address 40 minutes after the click.', incidentId: 'INC-2412', mitre: 'T1078' },
  { id: 'EVT-46403', hoursAgo: 121.2, source: 'Application', eventType: 'Inbox rule created', severity: 'Medium', username: 'j.mensah', sourceIp: '203.0.113.9', destinationIp: '10.10.0.25', device: 'MAIL-GW-01', description: 'Rule created to move messages containing "invoice" to RSS Feeds folder.', incidentId: 'INC-2412', mitre: 'T1078' },

  // INC-2411 — SQL injection probe (closed)
  { id: 'EVT-45801', hoursAgo: 190, source: 'Application', eventType: 'WAF SQLi signature', severity: 'Medium', username: 'anonymous', sourceIp: '198.51.100.150', destinationIp: '10.30.1.20', device: 'PORTAL-WEB-01', description: '57 requests matching SQL injection signatures against /appointments/search.', incidentId: 'INC-2411', mitre: 'T1190' },
  { id: 'EVT-45802', hoursAgo: 189.8, source: 'Application', eventType: 'HTTP 500 burst', severity: 'Low', username: 'anonymous', sourceIp: '198.51.100.150', destinationIp: '10.30.1.20', device: 'PORTAL-WEB-01', description: 'Error responses returned for malformed parameters; no data returned.', incidentId: 'INC-2411', mitre: 'T1190' },

  // INC-2410 — lateral movement from HR workstation (resolved)
  { id: 'EVT-45201', hoursAgo: 290, source: 'Endpoint', eventType: 'Credential tool signature', severity: 'High', username: 'k.osei', sourceIp: '10.40.4.19', destinationIp: '10.40.4.19', device: 'WS-HR-019', description: 'EDR detected a credential-dumping tool signature in memory.', incidentId: 'INC-2410', mitre: 'T1003.001' },
  { id: 'EVT-45202', hoursAgo: 289.6, source: 'Network', eventType: 'Internal service scan', severity: 'Medium', username: 'k.osei', sourceIp: '10.40.4.19', destinationIp: '10.20.0.0/16', device: 'WS-HR-019', description: 'TCP 445/3389 probes to 118 internal addresses.', incidentId: 'INC-2410', mitre: 'T1046' },
  { id: 'EVT-45203', hoursAgo: 289.1, source: 'Network', eventType: 'SMB lateral connection', severity: 'High', username: 'admin.helpdesk', sourceIp: '10.40.4.19', destinationIp: '10.20.4.15', device: 'CLM-APP-05', description: 'Admin share access to CLM-APP-05 using helpdesk credentials from a workstation.', incidentId: 'INC-2410', mitre: 'T1021.002' },

  // INC-2409 — impossible travel (closed, benign)
  { id: 'EVT-44001', hoursAgo: 480, source: 'Authentication', eventType: 'Impossible travel', severity: 'Medium', username: 'l.fischer', sourceIp: '203.0.113.200', destinationIp: '10.10.0.6', device: 'VPN-GW-01', description: 'Sign-ins 6,100 km apart within 50 minutes.', incidentId: 'INC-2409', mitre: 'T1078.004' },
  { id: 'EVT-44002', hoursAgo: 479.5, source: 'Authentication', eventType: 'MFA challenge passed', severity: 'Low', username: 'l.fischer', sourceIp: '203.0.113.200', destinationIp: '10.10.0.6', device: 'VPN-GW-01', description: 'Hardware-key MFA satisfied; corporate travel VPN egress confirmed.', incidentId: 'INC-2409', mitre: 'T1078.004' },
];

const TEMPLATES: Record<LogSource, { type: string; sev: [Severity, number][]; desc: string }[]> = {
  Authentication: [
    { type: 'Successful login', sev: [['Low', 1]], desc: 'Interactive sign-in completed with MFA.' },
    { type: 'Failed login', sev: [['Low', 6], ['Medium', 1]], desc: 'Authentication failed: bad password.' },
    { type: 'Account lockout', sev: [['Medium', 3], ['High', 1]], desc: 'Account locked after repeated failures.' },
    { type: 'Kerberos ticket request', sev: [['Low', 1]], desc: 'TGS request for a service principal.' },
    { type: 'Password reset', sev: [['Low', 3], ['Medium', 1]], desc: 'Self-service password reset completed.' },
  ],
  Network: [
    { type: 'Firewall deny', sev: [['Low', 5], ['Medium', 1]], desc: 'Inbound connection blocked by perimeter policy.' },
    { type: 'DNS query', sev: [['Low', 1]], desc: 'DNS lookup resolved by internal resolver.' },
    { type: 'Port scan detected', sev: [['Medium', 3], ['High', 1]], desc: 'Sequential port probes from a single source.' },
    { type: 'TLS session', sev: [['Low', 1]], desc: 'Outbound TLS session to a categorised domain.' },
    { type: 'Unusual outbound volume', sev: [['Medium', 3], ['High', 1], ['Critical', 0.2]], desc: 'Outbound volume above the host baseline.' },
  ],
  Endpoint: [
    { type: 'Process start', sev: [['Low', 1]], desc: 'Signed process started by an interactive user.' },
    { type: 'Script execution', sev: [['Low', 3], ['Medium', 2], ['High', 0.4]], desc: 'Script interpreter launched by a user process.' },
    { type: 'USB device connected', sev: [['Low', 3], ['Medium', 1]], desc: 'Removable storage device mounted.' },
    { type: 'Service installed', sev: [['Medium', 2], ['High', 0.5]], desc: 'New Windows service registered.' },
    { type: 'AV detection quarantined', sev: [['Medium', 2], ['High', 1], ['Critical', 0.2]], desc: 'Malicious file quarantined by endpoint protection.' },
  ],
  Application: [
    { type: 'API rate anomaly', sev: [['Low', 3], ['Medium', 1]], desc: 'Request rate above the per-client baseline.' },
    { type: 'WAF rule match', sev: [['Low', 3], ['Medium', 2]], desc: 'Request matched a web-application firewall rule.' },
    { type: 'Config change', sev: [['Low', 2], ['Medium', 1]], desc: 'Application configuration modified by an administrator.' },
    { type: 'HTTP 403 burst', sev: [['Low', 3], ['Medium', 1]], desc: 'Repeated forbidden responses to a single client.' },
  ],
  Database: [
    { type: 'Query executed', sev: [['Low', 1]], desc: 'Parameterized query executed by application account.' },
    { type: 'Privileged query', sev: [['Low', 2], ['Medium', 2], ['High', 0.3]], desc: 'Query executed with elevated database role.' },
    { type: 'Backup completed', sev: [['Low', 1]], desc: 'Scheduled database backup completed.' },
    { type: 'Schema read', sev: [['Low', 3], ['Medium', 1]], desc: 'Schema metadata enumerated by a user session.' },
  ],
};

const SOURCES: [LogSource, number][] = [
  ['Authentication', 28],
  ['Network', 32],
  ['Endpoint', 22],
  ['Application', 10],
  ['Database', 8],
];

const DEVICE_BY_SOURCE: Record<LogSource, string[]> = {
  Authentication: ['DC-01', 'DC-02', 'VPN-GW-01', 'REMOTE-GW-01'],
  Network: ['EDGE-FW-01', 'K8S-NODE-07', 'SIEM-COL-01'],
  Endpoint: ['WS-CLIN-207', 'WS-CLIN-208', 'WS-BILL-031', 'WS-ENG-044', 'FIN-WS-112', 'WS-HR-019', 'WS-SOC-003', 'CLM-APP-05'],
  Application: ['PORTAL-WEB-01', 'PHARM-API-01', 'EHR-APP-02'],
  Database: ['DB-CLAIMS-01', 'DB-HR-02', 'BKP-SRV-01'],
};

const ipOf = (host: string) => ASSETS.find((a) => a.hostname === host)?.ip ?? '10.0.0.1';

function generateBackground(): SecurityEvent[] {
  const rng = createRng(20261022);
  const out: SecurityEvent[] = [];
  let seq = 30000;
  // Walk backwards hour by hour over 30 days; diurnal volume with a weekday bump.
  for (let h = 30 * 24; h >= 0; h--) {
    const ts = DEMO_NOW - h * HOUR;
    const hourOfDay = new Date(ts).getUTCHours();
    const day = new Date(ts).getUTCDay();
    const diurnal = 0.45 + 0.55 * Math.sin(((hourOfDay - 6) / 24) * Math.PI * 2) ** 2;
    const weekday = day === 0 || day === 6 ? 0.6 : 1;
    const count = Math.round((0.6 + rng.next() * 1.4) * diurnal * weekday * 6);
    for (let i = 0; i < count; i++) {
      const source = rng.weighted(SOURCES);
      const tpl = rng.pick(TEMPLATES[source]);
      const severity = rng.weighted(tpl.sev);
      const device = rng.pick(DEVICE_BY_SOURCE[source]);
      const external = (tpl.type.includes('Firewall') || tpl.type.includes('scan') || tpl.type.includes('WAF')) && rng.next() > 0.3;
      const timestamp = new Date(ts - rng.int(0, 3_599_000)).toISOString();
      const correlation = severity === 'Low' ? 'Uncorrelated' : rng.next() > 0.55 ? 'Pending' : 'Uncorrelated';
      out.push({
        id: `EVT-${++seq}`,
        timestamp,
        source,
        eventType: tpl.type,
        severity,
        status: severity === 'Low' ? 'Suppressed' : rng.next() > 0.4 ? 'Triaged' : 'New',
        username: rng.pick(USERS),
        sourceIp: external ? rng.pick(EXTERNAL_IPS) : `10.40.${rng.int(1, 9)}.${rng.int(2, 250)}`,
        destinationIp: ipOf(device),
        device,
        description: tpl.desc,
        correlation,
      });
    }
  }
  return out;
}

const curatedEvents: SecurityEvent[] = CURATED.map(({ hoursAgo, ...e }) => ({
  ...e,
  timestamp: isoAgo(hoursAgo),
  status: 'Escalated',
  correlation: 'Correlated',
}));

/** Full demo event dataset, newest first. */
export const EVENTS: SecurityEvent[] = [...curatedEvents, ...generateBackground()].sort((a, b) =>
  b.timestamp.localeCompare(a.timestamp),
);

export const eventById = new Map(EVENTS.map((e) => [e.id, e]));

/** Builds a vendor-style raw record for the raw JSON viewer (deterministic from the event). */
export function toRawEvent(e: SecurityEvent): Record<string, unknown> {
  const base = {
    '@timestamp': e.timestamp,
    observer: { hostname: 'SIEM-COL-01', type: 'collector', vendor: 'demo' },
    event: { original_id: e.id.replace('EVT-', 'raw-'), dataset: e.source.toLowerCase(), action: e.eventType.toLowerCase().replace(/\s+/g, '_') },
    host: { name: e.device },
    user: { name: e.username },
    message: e.description,
  };
  switch (e.source) {
    case 'Network':
      return { ...base, source: { ip: e.sourceIp, port: 49152 + (parseInt(e.id.slice(-3), 10) % 10000) }, destination: { ip: e.destinationIp, port: 443 }, network: { transport: 'tcp' } };
    case 'Authentication':
      return { ...base, source: { ip: e.sourceIp }, authentication: { method: 'password', result: e.eventType.toLowerCase().includes('fail') ? 'failure' : 'success' } };
    case 'Endpoint':
      return { ...base, process: { name: e.eventType.includes('PowerShell') ? 'powershell.exe' : 'svchost.exe', pid: 1000 + (parseInt(e.id.slice(-4), 10) % 9000) } };
    case 'Database':
      return { ...base, db: { instance: e.device, statement_type: 'SELECT' }, client: { ip: e.sourceIp } };
    default:
      return { ...base, http: { request: { method: 'GET' }, response: { status_code: 200 } }, client: { ip: e.sourceIp } };
  }
}
