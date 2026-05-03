import { useEffect, useMemo, useState, useCallback } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import FlowchartNode from "./FlowchartNode";
import FlowchartEdge from "./FlowchartEdge";
import { fetchGraph } from "../../lib/api";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { ScrollArea } from "../ui/scroll-area";
import { labelPalette } from "../graph/Graph3D";
import { useUpdateContext } from "../../lib/UpdateContext";
import CodeViewer from "../chat/CodeViewer";
import { RefreshCcw, X, ChevronRight, FileCode } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

const nodeTypes = { custom: FlowchartNode };
const edgeTypes = { animated: FlowchartEdge };

/* ─── Horizontal tiered layout ─── */
// Tiers flow LEFT → RIGHT:  Frontend | API | Backend Logic | Data Layer
const TIER_CONFIG = [
  { labels: ["Component"], title: "Frontend", color: "#38bdf8" },
  { labels: ["APIRoute"], title: "API Layer", color: "#34d399" },
  { labels: ["Function"], title: "Backend", color: "#fb923c" },
  { labels: ["Module"], title: "Modules", color: "#c084fc" },
  { labels: ["ORMModel"], title: "ORM", color: "#fb7185" },
  { labels: ["DBTable", "DBColumn"], title: "Database", color: "#facc15" },
];

function buildLayout(graphData) {
  const rawNodes = graphData.nodes || [];
  const rawEdges = graphData.edges || [];

  // Build adjacency for smarter ordering within tiers
  const adj = new Map();
  for (const e of rawEdges) {
    if (!adj.has(e.source_key)) adj.set(e.source_key, new Set());
    if (!adj.has(e.target_key)) adj.set(e.target_key, new Set());
    adj.get(e.source_key).add(e.target_key);
    adj.get(e.target_key).add(e.source_key);
  }

  // Group nodes into tiers
  const tierBuckets = TIER_CONFIG.map(() => []);
  const assigned = new Set();

  for (const node of rawNodes) {
    const tierIdx = TIER_CONFIG.findIndex((t) => t.labels.includes(node.label));
    if (tierIdx >= 0) {
      tierBuckets[tierIdx].push(node);
      assigned.add(node.key);
    }
  }
  // Unassigned nodes go to Modules tier (index 3)
  for (const node of rawNodes) {
    if (!assigned.has(node.key)) {
      tierBuckets[3].push(node);
    }
  }

  // Sort nodes within each tier: most connected first, then alphabetically
  for (const bucket of tierBuckets) {
    bucket.sort((a, b) => {
      const degA = adj.get(a.key)?.size || 0;
      const degB = adj.get(b.key)?.size || 0;
      if (degB !== degA) return degB - degA;
      const nameA = a.properties?.name || a.key;
      const nameB = b.properties?.name || b.key;
      return nameA.localeCompare(nameB);
    });
  }

  const NODE_W = 220;
  const NODE_H = 90;
  const COL_GAP = 340; // horizontal gap between tiers
  const ROW_GAP = 40; // vertical gap between nodes in same tier
  const MAX_PER_COL = 8; // max nodes before wrapping to a new sub-column
  const STAGGER = 25; // alternating horizontal offset to break symmetry

  const flowNodes = [];
  let colX = 0;

  for (let t = 0; t < TIER_CONFIG.length; t++) {
    const bucket = tierBuckets[t];
    if (bucket.length === 0) continue;

    // Split into sub-columns if too many nodes
    const numSubCols = Math.ceil(bucket.length / MAX_PER_COL);
    const subColWidth = NODE_W + 40;

    bucket.forEach((node, i) => {
      const subCol = Math.floor(i / MAX_PER_COL);
      const row = i % MAX_PER_COL;

      // Center the tier vertically
      const nodesInThisSubCol = Math.min(MAX_PER_COL, bucket.length - subCol * MAX_PER_COL);
      const tierHeight = nodesInThisSubCol * (NODE_H + ROW_GAP) - ROW_GAP;
      const startY = -tierHeight / 2;

      flowNodes.push({
        id: node.key,
        type: "custom",
        position: {
          x: colX + subCol * subColWidth + (row % 2 === 1 ? STAGGER : 0),
          y: startY + row * (NODE_H + ROW_GAP),
        },
        data: {
          label: node.label,
          properties: node.properties,
          entityKey: node.key,
        },
      });
    });

    colX += numSubCols * subColWidth + COL_GAP;
  }

  const flowEdges = rawEdges.map((edge, i) => ({
    id: `e-${edge.source_key}-${edge.target_key}-${edge.rel_type}-${i}`,
    source: edge.source_key,
    target: edge.target_key,
    type: "animated",
    data: { relType: edge.rel_type },
  }));

  return { flowNodes, flowEdges };
}

/* ─── Main component ─── */
export default function FlowchartView({ compact = false }) {
  const [graphData, setGraphData] = useState({ nodes: [], edges: [] });
  const [status, setStatus] = useState("idle");
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [codeViewerPath, setCodeViewerPath] = useState(null);
  const { updatedNodeKeys, affectedNodeKeys } = useUpdateContext();

  const load = useCallback(() => {
    setStatus("loading");
    fetchGraph()
      .then((data) => {
        setGraphData({ nodes: data.nodes || [], edges: data.edges || [] });
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (graphData.nodes.length === 0) return;
    const { flowNodes, flowEdges } = buildLayout(graphData);
    // Apply highlight colors from UpdateContext
    const highlightedNodes = flowNodes.map((fn) => ({
      ...fn,
      data: {
        ...fn.data,
        highlightColor: updatedNodeKeys.has(fn.id)
          ? "red"
          : affectedNodeKeys.has(fn.id)
            ? "green"
            : null,
      },
    }));
    setNodes(highlightedNodes);
    setEdges(flowEdges);
  }, [graphData, setNodes, setEdges, updatedNodeKeys, affectedNodeKeys]);

  const handleNodeClick = useCallback(
    (_, node) => {
      const original = graphData.nodes.find((n) => n.key === node.id);
      setSelectedNode(original || null);
    },
    [graphData.nodes],
  );

  const connectedEdges = useMemo(() => {
    if (!selectedNode) return [];
    return graphData.edges.filter(
      (e) =>
        e.source_key === selectedNode.key ||
        e.target_key === selectedNode.key,
    );
  }, [selectedNode, graphData.edges]);

  const connectedNodes = useMemo(() => {
    if (!selectedNode) return [];
    const keys = new Set();
    for (const e of connectedEdges) {
      if (e.source_key !== selectedNode.key) keys.add(e.source_key);
      if (e.target_key !== selectedNode.key) keys.add(e.target_key);
    }
    return graphData.nodes.filter((n) => keys.has(n.key));
  }, [selectedNode, connectedEdges, graphData.nodes]);

  const selectedProps = useMemo(() => {
    if (!selectedNode?.properties) return [];
    const ignore = ["name", "file_path", "language", "key", "label"];
    return Object.entries(selectedNode.properties)
      .filter(([key, value]) => {
        if (ignore.includes(key)) return false;
        if (value === undefined || value === null || value === "") return false;
        if (Array.isArray(value) && value.length === 0) return false;
        return true;
      })
      .slice(0, 15);
  }, [selectedNode]);

  // Count nodes per tier for legend
  const tierCounts = useMemo(() => {
    const counts = {};
    for (const node of graphData.nodes) {
      const label = node.label || "Other";
      counts[label] = (counts[label] || 0) + 1;
    }
    return counts;
  }, [graphData.nodes]);

  const containerHeight = compact ? "h-[500px]" : "h-full";

  if (status === "error") {
    return (
      <div className={`flex ${containerHeight} items-center justify-center bg-[#060a12] rounded-2xl text-sm text-muted-foreground`}>
        Backend unavailable — start FastAPI and refresh.
      </div>
    );
  }

  if (!graphData.nodes.length) {
    return (
      <div className={`flex ${containerHeight} items-center justify-center bg-[#060a12] rounded-2xl`}>
        <p className="text-sm text-muted-foreground">
          {status === "loading" ? "Loading graph data..." : "Upload a project zip to generate the flowchart."}
        </p>
      </div>
    );
  }

  return (
    <div className={`relative ${containerHeight} w-full ${compact ? "rounded-2xl overflow-hidden" : ""}`}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        onPaneClick={() => setSelectedNode(null)}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.05}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        className="!bg-[#060a12]"
      >
        <Background color="#1e293b" gap={24} size={1} />
        <Controls
          position="bottom-left"
          className="!bg-[#0f1318] !border-white/[0.08] !rounded-xl [&>button]:!bg-[#0f1318] [&>button]:!border-white/[0.06] [&>button]:!text-slate-400 [&>button:hover]:!bg-white/[0.06]"
        />
        <MiniMap
          position="bottom-right"
          nodeColor={(node) => labelPalette[node.data?.label] || "#64748b"}
          maskColor="rgba(6, 10, 18, 0.85)"
          className="!bg-[#0f1318]/90 !border-white/[0.08] !rounded-xl"
          pannable
          zoomable
        />

        {/* Architecture legend */}
        <Panel position="top-left" className="!m-0 !p-4">
          <div className="dark-glass-solid rounded-xl p-3 min-w-[160px]">
            <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-2.5 font-medium">
              Architecture Flow →
            </p>
            <div className="space-y-1.5">
              {TIER_CONFIG.map((tier) => {
                const count = tier.labels.reduce(
                  (sum, l) => sum + (tierCounts[l] || 0),
                  0,
                );
                if (count === 0) return null;
                return (
                  <div
                    key={tier.title}
                    className="flex items-center justify-between gap-3 text-[11px]"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{
                          background: tier.color,
                          boxShadow: `0 0 6px ${tier.color}40`,
                        }}
                      />
                      <span className="text-slate-300">{tier.title}</span>
                    </div>
                    <span className="text-muted-foreground tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 pt-2 border-t border-white/[0.06] space-y-1">
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="text-foreground font-medium tabular-nums">
                  {graphData.nodes.length}
                </span>
                nodes
                <span className="text-white/20">·</span>
                <span className="text-foreground font-medium tabular-nums">
                  {graphData.edges.length}
                </span>
                edges
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="w-full gap-1.5 text-xs"
                onClick={load}
              >
                <RefreshCcw className="h-3 w-3" />
                Refresh
              </Button>
            </div>
          </div>
        </Panel>
      </ReactFlow>

      {/* ─── Node Inspector ─── */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 20, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute top-4 right-4 bottom-4 z-10 w-72"
          >
            <div className="dark-glass-solid h-full rounded-xl p-4 flex flex-col">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{
                        background: labelPalette[selectedNode.label] || "#64748b",
                        boxShadow: `0 0 8px ${(labelPalette[selectedNode.label] || "#64748b")}50`,
                      }}
                    />
                    <Badge variant="secondary" className="text-[10px]">
                      {selectedNode.label}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground truncate">
                    {selectedNode.properties?.name || selectedNode.key}
                  </h3>
                  {selectedNode.properties?.file_path && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2 gap-1.5 text-xs w-full"
                      onClick={() => setCodeViewerPath(selectedNode.properties.file_path)}
                    >
                      <FileCode className="h-3 w-3" />
                      View Code
                    </Button>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={() => setSelectedNode(null)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>

              <ScrollArea className="flex-1">
                <div className="space-y-4">
                  {selectedProps.length > 0 && (
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-2 font-medium">
                        Properties
                      </p>
                      <div className="space-y-1.5">
                        {selectedProps.map(([key, value]) => (
                          <div
                            key={key}
                            className="flex items-start justify-between gap-3 text-[11px] rounded-lg border border-white/[0.04] bg-white/[0.02] px-2.5 py-2"
                          >
                            <span className="text-muted-foreground shrink-0 capitalize">{key.replace(/_/g, " ")}</span>
                            <div className="flex flex-col items-end gap-1 w-full pl-4 overflow-hidden">
                              {Array.isArray(value) ? (
                                <div className="flex flex-wrapjustify-end gap-1 mt-0.5">
                                  {value.map((v, i) => (
                                    <span key={i} className="px-1.5 py-0.5 rounded bg-white/[0.05] text-white/90 truncate max-w-[150px]" title={String(v)}>
                                      {String(v)}
                                    </span>
                                  ))}
                                </div>
                              ) : typeof value === "boolean" ? (
                                <span className={value ? "text-emerald-400 font-medium" : "text-rose-400 font-medium"}>
                                  {value ? "Yes" : "No"}
                                </span>
                              ) : (
                                <span className="text-foreground text-right truncate max-w-full" title={String(value)}>
                                  {String(value)}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {connectedNodes.length > 0 && (
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-2 font-medium">
                        Connected ({connectedNodes.length})
                      </p>
                      <div className="space-y-1">
                        {connectedNodes.map((node) => {
                          const edge = connectedEdges.find(
                            (e) => e.source_key === node.key || e.target_key === node.key,
                          );
                          return (
                            <button
                              key={node.key}
                              className="flex w-full items-center gap-2 rounded-lg border border-white/[0.04] bg-white/[0.02] px-2.5 py-2 text-left text-[11px] transition hover:bg-white/[0.05] cursor-pointer"
                              onClick={() => {
                                const original = graphData.nodes.find((n) => n.key === node.key);
                                setSelectedNode(original || null);
                              }}
                            >
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ background: labelPalette[node.label] || "#64748b" }}
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-foreground truncate font-medium">
                                  {node.properties?.name || node.key}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {edge?.rel_type || node.label}
                                </p>
                              </div>
                              <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {connectedEdges.length > 0 && (
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-2 font-medium">
                        Relationships ({connectedEdges.length})
                      </p>
                      <div className="space-y-1">
                        {connectedEdges.slice(0, 10).map((edge, i) => (
                          <div
                            key={`${edge.source_key}-${edge.target_key}-${i}`}
                            className="rounded-lg border border-white/[0.04] bg-white/[0.02] px-2.5 py-2 text-[11px]"
                          >
                            <p className="font-medium text-primary">{edge.rel_type}</p>
                            <p className="text-muted-foreground truncate mt-0.5">
                              → {edge.source_key === selectedNode.key ? edge.target_key : edge.source_key}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Highlight legend */}
      {(updatedNodeKeys.size > 0 || affectedNodeKeys.size > 0) && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10">
          <div className="dark-glass-solid rounded-xl px-4 py-2 flex items-center gap-4">
            {updatedNodeKeys.size > 0 && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500 shrink-0" style={{ boxShadow: "0 0 6px #ef444440" }} />
                <span className="text-red-400 font-medium">{updatedNodeKeys.size} Modified</span>
              </div>
            )}
            {affectedNodeKeys.size > 0 && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="h-2.5 w-2.5 rounded-full bg-green-500 shrink-0" style={{ boxShadow: "0 0 6px #22c55e40" }} />
                <span className="text-green-400 font-medium">{affectedNodeKeys.size} Affected</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Code Viewer Modal */}
      {codeViewerPath && (
        <CodeViewer
          filePath={codeViewerPath}
          onClose={() => setCodeViewerPath(null)}
        />
      )}
    </div>
  );
}
