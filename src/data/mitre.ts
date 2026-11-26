import type { MitreTechnique } from '@/types';

/** Subset of MITRE ATT&CK Enterprise techniques referenced by the demo dataset. */
export const MITRE_TECHNIQUES: MitreTechnique[] = [
  { id: 'T1133', name: 'External Remote Services', tactic: 'Initial Access', description: 'Adversaries leverage external-facing remote services such as VPN or remote-desktop gateways to gain initial access.' },
  { id: 'T1078', name: 'Valid Accounts', tactic: 'Initial Access', description: 'Use of legitimate credentials to gain access, persist, or escalate while blending in with normal activity.' },
  { id: 'T1078.004', name: 'Valid Accounts: Cloud Accounts', tactic: 'Initial Access', description: 'Abuse of valid cloud identity credentials, frequently observed as impossible-travel or new-location sign-ins.' },
  { id: 'T1566.002', name: 'Phishing: Spearphishing Link', tactic: 'Initial Access', description: 'Targeted emails containing links to credential-harvesting or malware-hosting pages.' },
  { id: 'T1190', name: 'Exploit Public-Facing Application', tactic: 'Initial Access', description: 'Exploitation of weaknesses in internet-facing applications such as injection flaws.' },
  { id: 'T1059.001', name: 'Command and Scripting Interpreter: PowerShell', tactic: 'Execution', description: 'Abuse of PowerShell to execute commands, download payloads, or run in-memory scripts.' },
  { id: 'T1053.005', name: 'Scheduled Task/Job: Scheduled Task', tactic: 'Persistence', description: 'Creation of scheduled tasks to execute code at startup or on a recurring basis.' },
  { id: 'T1548.002', name: 'Abuse Elevation Control Mechanism: Bypass UAC', tactic: 'Privilege Escalation', description: 'Bypassing User Account Control to elevate process privileges without prompting the user.' },
  { id: 'T1068', name: 'Exploitation for Privilege Escalation', tactic: 'Privilege Escalation', description: 'Exploiting software vulnerabilities to obtain elevated privileges.' },
  { id: 'T1110', name: 'Brute Force', tactic: 'Credential Access', description: 'Systematic guessing of credentials to obtain account access.' },
  { id: 'T1110.003', name: 'Brute Force: Password Spraying', tactic: 'Credential Access', description: 'Trying a small number of common passwords against many accounts to avoid lockouts.' },
  { id: 'T1003.001', name: 'OS Credential Dumping: LSASS Memory', tactic: 'Credential Access', description: 'Accessing LSASS process memory to extract credential material.' },
  { id: 'T1087.002', name: 'Account Discovery: Domain Account', tactic: 'Discovery', description: 'Enumerating domain accounts and groups to identify privileged targets.' },
  { id: 'T1046', name: 'Network Service Discovery', tactic: 'Discovery', description: 'Scanning for services running on remote hosts.' },
  { id: 'T1021.001', name: 'Remote Services: Remote Desktop Protocol', tactic: 'Lateral Movement', description: 'Using RDP with valid accounts to move between hosts.' },
  { id: 'T1021.002', name: 'Remote Services: SMB/Windows Admin Shares', tactic: 'Lateral Movement', description: 'Using admin shares such as C$ or ADMIN$ to move laterally and transfer tools.' },
  { id: 'T1570', name: 'Lateral Tool Transfer', tactic: 'Lateral Movement', description: 'Copying tools or payloads between systems inside the environment.' },
  { id: 'T1005', name: 'Data from Local System', tactic: 'Collection', description: 'Searching local file systems and databases for data of interest.' },
  { id: 'T1560.001', name: 'Archive Collected Data: Archive via Utility', tactic: 'Collection', description: 'Compressing or encrypting collected data with utilities before exfiltration.' },
  { id: 'T1071.001', name: 'Application Layer Protocol: Web Protocols', tactic: 'Command and Control', description: 'Command-and-control traffic over HTTP/S to blend in with normal web traffic.' },
  { id: 'T1568', name: 'Dynamic Resolution', tactic: 'Command and Control', description: 'Dynamically computed or rapidly changing domains used for C2 resiliency.' },
  { id: 'T1090', name: 'Proxy', tactic: 'Command and Control', description: 'Routing traffic through intermediary systems or anonymising networks to obscure its origin.' },
  { id: 'T1041', name: 'Exfiltration Over C2 Channel', tactic: 'Exfiltration', description: 'Stealing data over the existing command-and-control channel.' },
  { id: 'T1567.002', name: 'Exfiltration to Cloud Storage', tactic: 'Exfiltration', description: 'Uploading stolen data to cloud storage services.' },
  { id: 'T1490', name: 'Inhibit System Recovery', tactic: 'Impact', description: 'Deleting shadow copies or backups to prevent recovery.' },
  { id: 'T1486', name: 'Data Encrypted for Impact', tactic: 'Impact', description: 'Encrypting data on target systems to interrupt availability (ransomware).' },
];

export const TACTIC_ORDER = [
  'Initial Access',
  'Execution',
  'Persistence',
  'Privilege Escalation',
  'Credential Access',
  'Discovery',
  'Lateral Movement',
  'Collection',
  'Command and Control',
  'Exfiltration',
  'Impact',
];

const byId = new Map(MITRE_TECHNIQUES.map((t) => [t.id, t]));

export const getTechnique = (id: string): MitreTechnique =>
  byId.get(id) ?? { id, name: 'Unknown technique', tactic: 'Unknown', description: 'Technique not present in the bundled demo catalog.' };
