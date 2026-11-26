import { useEffect, useRef, useState } from 'react';
import type { LogSource, SecurityEvent, Severity } from '@/types';
import { ASSETS, EXTERNAL_IPS, USERS } from '@/data/assets';
import { createRng } from '@/utils/random';
import { useAppStore } from '@/store/useAppStore';

const STREAM_TEMPLATES: { source: LogSource; type: string; desc: string; sev: [Severity, number][] }[] = [
  { source: 'Authentication', type: 'Successful login', desc: 'Interactive sign-in completed with MFA.', sev: [['Low', 1]] },
  { source: 'Authentication', type: 'Failed login', desc: 'Authentication failed: bad password.', sev: [['Low', 5], ['Medium', 1]] },
  { source: 'Authentication', type: 'MFA push denied', desc: 'User denied an unexpected MFA push.', sev: [['Medium', 3], ['High', 1]] },
  { source: 'Network', type: 'Firewall deny', desc: 'Inbound connection blocked by perimeter policy.', sev: [['Low', 4], ['Medium', 1]] },
  { source: 'Network', type: 'Port scan detected', desc: 'Sequential port probes from a single source.', sev: [['Medium', 3], ['High', 1]] },
  { source: 'Network', type: 'Unusual outbound volume', desc: 'Outbound volume above host baseline.', sev: [['Medium', 2], ['High', 1], ['Critical', 0.25]] },
  { source: 'Endpoint', type: 'Script execution', desc: 'Script interpreter launched by user process.', sev: [['Low', 3], ['Medium', 2], ['High', 0.5]] },
  { source: 'Endpoint', type: 'AV detection quarantined', desc: 'Malicious file quarantined by endpoint protection.', sev: [['Medium', 2], ['High', 1], ['Critical', 0.2]] },
  { source: 'Application', type: 'WAF rule match', desc: 'Request matched a web-application firewall rule.', sev: [['Low', 3], ['Medium', 1]] },
  { source: 'Application', type: 'API rate anomaly', desc: 'Request rate above per-client baseline.', sev: [['Low', 3], ['Medium', 1]] },
  { source: 'Database', type: 'Privileged query', desc: 'Query executed with elevated database role.', sev: [['Low', 2], ['Medium', 2], ['High', 0.3]] },
  { source: 'Database', type: 'Query executed', desc: 'Parameterized query executed by application account.', sev: [['Low', 1]] },
];

type Rng = ReturnType<typeof createRng>;

function makeEvent(r: Rng, id: number, at: number): SecurityEvent {
  const tpl = r.pick(STREAM_TEMPLATES);
  const severity = r.weighted(tpl.sev);
  const asset = r.pick(ASSETS);
  const external = tpl.source === 'Network' && r.next() > 0.4;
  return {
    id: `SIM-${id}`,
    timestamp: new Date(at).toISOString(),
    source: tpl.source,
    eventType: tpl.type,
    severity,
    status: severity === 'Low' ? 'Suppressed' : 'New',
    username: r.pick(USERS),
    sourceIp: external ? r.pick(EXTERNAL_IPS) : `10.40.${r.int(1, 9)}.${r.int(2, 250)}`,
    destinationIp: asset.ip,
    device: asset.hostname,
    description: tpl.desc,
    correlation: severity === 'Low' ? 'Uncorrelated' : 'Pending',
    simulated: true,
  };
}

/**
 * In-browser simulator that emits a synthetic event every ~1.5 s (scaled by simulation speed).
 * Events are flagged `simulated: true` so the UI labels them; nothing here is real telemetry.
 */
export function useLiveStream(opts: { running: boolean; max?: number; seed?: number }) {
  const speed = useAppStore((s) => s.settings.simulationSpeed);
  const notify = useAppStore((s) => s.settings.notifyCritical);
  const pushNotification = useAppStore((s) => s.pushNotification);
  const seq = useRef(900000);
  const rng = useRef(createRng(4242));
  const [events, setEvents] = useState<SecurityEvent[]>(() => {
    const n = opts.seed ?? 0;
    const now = Date.now();
    return Array.from({ length: n }, (_, i) => makeEvent(rng.current, ++seq.current, now - (n - i) * 4000)).reverse();
  });

  useEffect(() => {
    if (!opts.running) return;
    const t = setInterval(() => {
      const e = makeEvent(rng.current, ++seq.current, Date.now());
      setEvents((prev) => [e, ...prev].slice(0, opts.max ?? 300));
      if (e.severity === 'Critical' && notify) {
        pushNotification({ title: `Simulated critical event ${e.id}`, body: `${e.eventType} on ${e.device}`, severity: e.severity, link: '/monitoring' });
      }
    }, Math.max(250, 1500 / speed));
    return () => clearInterval(t);
  }, [opts.running, opts.max, speed, notify, pushNotification]);

  return { events, clear: () => setEvents([]) };
}
