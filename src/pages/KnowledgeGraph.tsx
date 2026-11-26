import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Maximize2, Network, RefreshCw, ZoomIn, ZoomOut } from 'lucide-react';
import type { GraphNodeType } from '@/types';
import { useKnowledgeGraph } from '@/hooks/useApi';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ChipGroup, SearchInput, Select, Toggle, toggleIn } from '@/components/ui/Form';
import { DemoNotice, PageHeader } from '@/components/ui/Misc';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { CytoscapeGraph, NODE_STYLE, type GraphHandle } from '@/components/graphs/CytoscapeGraph';
import { INCIDENTS } from '@/data/incidents';

const TYPES = Object.keys(NODE_STYLE) as GraphNodeType[];

export default function KnowledgeGraph() {
  const graph = useKnowledgeGraph();
  const [params] = useSearchParams();
  const [incident, setIncident] = useState(params.get('incident') ?? 'INC-2417');
  const [types, setTypes] = useState<GraphNodeType[]>(TYPES);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [neighbors, setNeighbors] = useState(true);
  const [labels, setLabels] = useState(false);
  const ref = useRef<GraphHandle>(null);

  const { nodes, edges } = useMemo(() => {
    const g = graph.data;
    if (!g) return { nodes: [], edges: [] };
    const ns = g.nodes.filter((n) => types.includes(n.type) && (incident === 'all' || n.incidentIds.includes(incident)));
    const ids = new Set(ns.map((n) => n.id));
    return { nodes: ns, edges: g.edges.filter((e) => ids.has(e.source) && ids.has(e.target)) };
  }, [graph.data, types, incident]);

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return nodes.filter((n) => n.label.toLowerCase().includes(s) || Object.values(n.meta).some((v) => v.toLowerCase().includes(s))).slice(0, 8);
  }, [q, nodes]);

  const sel = nodes.find((n) => n.id === selected);
  const related = useMemo(() => {
    if (!sel) return [];
    return edges
      .filter((e) => e.source === sel.id || e.target === sel.id)
      .map((e) => {
        const otherId = e.source === sel.id ? e.target : e.source;
        return { edge: e, other: nodes.find((n) => n.id === otherId)!, outgoing: e.source === sel.id };
      })
      .filter((r) => r.other);
  }, [sel, edges, nodes]);

  const pick = (id: string) => {
    setSelected(id);
    ref.current?.focus(id);
  };

  return (
    <div>
      <PageHeader icon={Network} title="Cybersecurity Knowledge Graph" description="Entities and relationships derived from correlated events: User → Event → Device → Alert → Incident → ATT&CK technique." />
      <DemoNotice>Graph built in the browser from the synthetic incident dataset. In production this would be served by GET /api/knowledge-graph (e.g. backed by a graph database).</DemoNotice>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card
          bodyClassName="p-0"
          title={
            <span className="flex items-center gap-2">
              Graph view <Badge tone="neutral">{nodes.length} nodes</Badge> <Badge tone="neutral">{edges.length} relationships</Badge>
            </span>
          }
          action={
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => ref.current?.zoomIn()} aria-label="Zoom in" icon={<ZoomIn size={15} />} />
              <Button size="sm" variant="ghost" onClick={() => ref.current?.zoomOut()} aria-label="Zoom out" icon={<ZoomOut size={15} />} />
              <Button size="sm" variant="ghost" onClick={() => ref.current?.fit()} aria-label="Fit graph" icon={<Maximize2 size={15} />} />
              <Button size="sm" variant="ghost" onClick={() => ref.current?.relayout()} aria-label="Re-run layout" icon={<RefreshCw size={15} />} />
            </div>
          }
        >
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
            <Select label="Incident view" value={incident} onChange={(e) => (setIncident(e.target.value), setSelected(null))} className="w-64">
              <option value="all">All incidents (full graph)</option>
              {INCIDENTS.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.id} · {i.category}
                </option>
              ))}
            </Select>
            <div className="relative w-full sm:w-64">
              <SearchInput value={q} onChange={setQ} placeholder="Find entity (user, IP, host…)" />
              {matches.length > 0 && (
                <ul className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-line bg-sidebar shadow-xl">
                  {matches.map((m) => (
                    <li key={m.id}>
                      <button onClick={() => (pick(m.id), setQ(''))} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-card-2">
                        <span className="truncate">{m.label}</span>
                        <span className="text-[11px] text-subtle">{m.type}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="h-[560px]">
            {graph.isLoading ? <Skeleton className="h-full rounded-none" /> : graph.isError ? <ErrorState error={graph.error} onRetry={() => graph.refetch()} /> : nodes.length === 0 ? <EmptyState hint="No entities match the current filters." /> : <CytoscapeGraph ref={ref} nodes={nodes} edges={edges} selectedId={selected} highlightNeighbors={neighbors} showEdgeLabels={labels} onSelect={setSelected} />}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-line px-4 py-3">
            {TYPES.map((t) => (
              <span key={t} className="flex items-center gap-1.5 text-xs text-muted">
                <span className="h-3 w-3 rounded-sm" style={{ background: NODE_STYLE[t].color }} /> {t}
              </span>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Filters">
            <p className="label mb-2">Entity types</p>
            <ChipGroup label="Entity types" options={TYPES} selected={types} onToggle={(v) => setTypes((s) => toggleIn(s, v))} />
            <div className="mt-3 divide-y divide-line">
              <Toggle label="Highlight related entities" description="Fade everything outside the selected node's neighbourhood" checked={neighbors} onChange={setNeighbors} />
              <Toggle label="Show relationship labels" checked={labels} onChange={setLabels} />
            </div>
          </Card>

          <Card title="Node details">
            {!sel ? (
              <p className="text-sm text-subtle">Select a node in the graph or use search to inspect an entity.</p>
            ) : (
              <div className="space-y-4">
                <div>
                  <Badge tone="neutral" icon={<span className="h-2 w-2 rounded-sm" style={{ background: NODE_STYLE[sel.type].color }} />}>
                    {sel.type}
                  </Badge>
                  <p className="mt-1.5 break-words font-medium text-fg">{sel.label}</p>
                </div>
                <dl className="space-y-1.5 text-sm">
                  {Object.entries(sel.meta).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3">
                      <dt className="text-subtle">{k}</dt>
                      <dd className="truncate text-right font-mono text-xs text-fg" title={v}>
                        {v}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="flex flex-wrap gap-1.5">
                  {sel.incidentIds.map((i) => (
                    <Link key={i} to={`/incidents/${i}`} className="font-mono text-xs text-accent hover:underline">
                      {i}
                    </Link>
                  ))}
                </div>
                <div>
                  <p className="label mb-2">Relationships ({related.length})</p>
                  <ul className="max-h-64 space-y-1 overflow-y-auto">
                    {related.map(({ edge, other, outgoing }) => (
                      <li key={edge.id}>
                        <button onClick={() => pick(other.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-card-2">
                          <span className="shrink-0 text-subtle">{outgoing ? `— ${edge.label} →` : `← ${edge.label} —`}</span>
                          <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: NODE_STYLE[other.type].color }} />
                          <span className="truncate text-fg">{other.label}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
