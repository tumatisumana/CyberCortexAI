import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { AgentId, AnalystNote, IncidentPatch, Notification, ReportMeta, Severity } from '@/types';
import { INCIDENTS } from '@/data/incidents';

export type ThemeName = 'midnight' | 'obsidian' | 'contrast';
export type AccentName = 'cyan' | 'violet' | 'emerald';

export interface Settings {
  analystName: string;
  analystEmail: string;
  analystRole: string;
  theme: ThemeName;
  accent: AccentName;
  notifyCritical: boolean;
  notifyHigh: boolean;
  notifyAgents: boolean;
  rowsPerPage: number;
  timestampFormat: 'local' | 'utc';
  density: 'comfortable' | 'compact';
  simulationSpeed: number; // multiplier
  liveStreamAutostart: boolean;
}

export interface AgentRunLog {
  agentId: AgentId;
  text: string;
  at: string;
  evidenceRefs: string[];
}

export interface AgentRun {
  status: 'idle' | 'running' | 'completed';
  incidentId: string;
  step: number; // index of agent currently executing
  log: AgentRunLog[];
}

export interface Feedback {
  rating: 'accurate' | 'partial' | 'inaccurate';
  comment: string;
  at: string;
}

interface AppState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  settings: Settings;
  incidentPatches: Record<string, IncidentPatch & { updatedAt: string }>;
  notes: AnalystNote[];
  notifications: Notification[];
  feedback: Record<string, Feedback>;
  generatedReports: ReportMeta[];
  agentRun: AgentRun;

  toggleSidebar: () => void;
  setMobileNav: (open: boolean) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
  patchIncident: (id: string, patch: IncidentPatch) => void;
  addNote: (incidentId: string, text: string) => void;
  pushNotification: (n: { title: string; body: string; severity: Severity; link?: string }) => void;
  markNotificationRead: (id: string) => void;
  markAllRead: () => void;
  clearNotifications: () => void;
  setFeedback: (incidentId: string, fb: Omit<Feedback, 'at'>) => void;
  addReport: (r: ReportMeta) => void;
  setAgentRun: (run: Partial<AgentRun>) => void;
  appendAgentLog: (entry: AgentRunLog) => void;
  resetDemoState: () => void;
}

export const DEFAULT_SETTINGS: Settings = {
  analystName: 'A. Rivera',
  analystEmail: 'a.rivera@northwind-health.example',
  analystRole: 'Tier-2 SOC Analyst',
  theme: 'midnight',
  accent: 'cyan',
  notifyCritical: true,
  notifyHigh: true,
  notifyAgents: true,
  rowsPerPage: 15,
  timestampFormat: 'local',
  density: 'comfortable',
  simulationSpeed: 1,
  liveStreamAutostart: true,
};

const initialNotifications = (): Notification[] =>
  INCIDENTS.filter((i) => i.status === 'New' || i.status === 'Investigating')
    .slice(0, 4)
    .map((i) => ({
      id: `NTF-${i.id}`,
      title: `${i.severity} incident ${i.id}`,
      body: i.title,
      severity: i.severity,
      createdAt: i.updatedAt,
      read: false,
      link: `/incidents/${i.id}`,
    }));

const IDLE_RUN: AgentRun = { status: 'idle', incidentId: 'INC-2417', step: -1, log: [] };

/** localStorage can throw in private windows or when storage is blocked; fall back to memory. */
const memory = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return memory.get(k) ?? null;
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      memory.set(k, v);
    }
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      memory.delete(k);
    }
  },
};

let seq = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileNavOpen: false,
      settings: DEFAULT_SETTINGS,
      incidentPatches: {},
      notes: [],
      notifications: initialNotifications(),
      feedback: {},
      generatedReports: [],
      agentRun: IDLE_RUN,

      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileNav: (open) => set({ mobileNavOpen: open }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
      patchIncident: (id, patch) =>
        set((s) => ({ incidentPatches: { ...s.incidentPatches, [id]: { ...s.incidentPatches[id], ...patch, updatedAt: new Date().toISOString() } } })),
      addNote: (incidentId, text) =>
        set((s) => ({
          notes: [{ id: uid('NOTE'), incidentId, text, author: s.settings.analystName, createdAt: new Date().toISOString() }, ...s.notes],
        })),
      pushNotification: (n) =>
        set((s) => ({ notifications: [{ ...n, id: uid('NTF'), createdAt: new Date().toISOString(), read: false }, ...s.notifications].slice(0, 50) })),
      markNotificationRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      clearNotifications: () => set({ notifications: [] }),
      setFeedback: (incidentId, fb) => set((s) => ({ feedback: { ...s.feedback, [incidentId]: { ...fb, at: new Date().toISOString() } } })),
      addReport: (r) => set((s) => ({ generatedReports: [r, ...s.generatedReports] })),
      setAgentRun: (run) => set((s) => ({ agentRun: { ...s.agentRun, ...run } })),
      appendAgentLog: (entry) => set((s) => ({ agentRun: { ...s.agentRun, log: [...s.agentRun.log, entry] } })),
      resetDemoState: () =>
        set({ incidentPatches: {}, notes: [], feedback: {}, generatedReports: [], notifications: initialNotifications(), agentRun: IDLE_RUN }),
    }),
    {
      name: 'cybercortex-demo-state',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({
        sidebarCollapsed: s.sidebarCollapsed,
        settings: s.settings,
        incidentPatches: s.incidentPatches,
        notes: s.notes,
        notifications: s.notifications,
        feedback: s.feedback,
        generatedReports: s.generatedReports,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        return { ...current, ...p, settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) } };
      },
    },
  ),
);
