import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { ScrollArea } from "../ui/scroll-area";
import { fetchGraph } from "../../lib/api";
import Graph3D, { labelPalette } from "./Graph3D";
import { useUpdateContext } from "../../lib/UpdateContext";
import CodeViewer from "../chat/CodeViewer";
import {
  RefreshCcw,
  Search,
  X,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  FileCode,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

const legendItems = Object.entries(labelPalette).map(([label, color]) => ({
  label,
  color,
}));

export default function GraphFocus({ compact = false }) {
  const [graph, setGraph] = useState({ nodes: [], edges: [] });
  const [status, setStatus] = useState("idle");
  const [selectedNode, setSelectedNode] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [radiusScale, setRadiusScale] = useState(1.0);
  const [showLabels, setShowLabels] = useState(true);
  const [codeViewerPath, setCodeViewerPath] = useState(null);
  const graphRef = useRef();
  const { updatedNodeKeys, affectedNodeKeys } = useUpdateContext();

  const refreshGraph = useCallback(() => {
    setStatus("loading");
    fetchGraph()
      .then((data) => {
        setGraph({ nodes: data.nodes || [], edges: data.edges || [] });
        setStatus("ready");
      })
      .catch(() => {
        setStatus("error");
      });
  }, []);

  useEffect(() => {
    refreshGraph();
  }, [refreshGraph]);

  const filteredGraph = useMemo(() => {
    if (!searchQuery.trim()) return graph;

    const q = searchQuery.toLowerCase();
    const matchedKeys = new Set();

    for (const node of graph.nodes) {
      const name = (node.properties?.name || node.key).toLowerCase();
      const label = (node.label || "").toLowerCase();
      if (name.includes(q) || label.includes(q)) {
        matchedKeys.add(node.key);
      }
    }

    for (const edge of graph.edges) {
      if (matchedKeys.has(edge.source_key)) matchedKeys.add(edge.target_key);
      if (matchedKeys.has(edge.target_key)) matchedKeys.add(edge.source_key);
    }

    return {
      nodes: graph.nodes.filter((n) => matchedKeys.has(n.key)),
      edges: graph.edges.filter(
        (e) => matchedKeys.has(e.source_key) && matchedKeys.has(e.target_key),
      ),
    };
  }, [graph, searchQuery]);

  const connectedEdges = useMemo(() => {
    if (!selectedNode) return [];
    return graph.edges.filter(
      (e) =>
        e.source_key === selectedNode.key ||
        e.target_key === selectedNode.key,
    );
  }, [selectedNode, graph.edges]);

  const connectedNodes = useMemo(() => {
    if (!selectedNode) return [];
    const keys = new Set();
    for (const e of connectedEdges) {
      if (e.source_key !== selectedNode.key) keys.add(e.source_key);
      if (e.target_key !== selectedNode.key) keys.add(e.target_key);
    }
    return graph.nodes.filter((n) => keys.has(n.key));
  }, [selectedNode, connectedEdges, graph.nodes]);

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

  const typeCounts = useMemo(() => {
    const counts = {};
    for (const node of graph.nodes) {
      const label = node.label || "Other";
      counts[label] = (counts[label] || 0) + 1;
    }
    return counts;
  }, [graph.nodes]);

  const containerHeight = compact ? "h-[500px]" : "h-full";

  return (
    <div className={`relative ${containerHeight} w-full`}>
      {/* 3D Graph Canvas */}
      {status === "error" ? (
        <div className="flex h-full items-center justify-center bg-[#060a12] rounded-2xl text-sm text-muted-foreground">
          Backend unavailable — start FastAPI and refresh.
        </div>
      ) : graph.nodes.length ? (
        <div className={`${containerHeight} w-full ${compact ? "rounded-2xl overflow-hidden" : ""}`}>
          <Graph3D
            ref={graphRef}
            graph={filteredGraph}
            selectedKey={selectedNode?.key}
            onSelect={setSelectedNode}
            radiusScale={radiusScale}
            showLabels={showLabels}
            updatedKeys={updatedNodeKeys}
            affectedKeys={affectedNodeKeys}
          />
        </div>
      ) : (
        <div className="flex h-full items-center justify-center bg-[#060a12] rounded-2xl">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              {status === "loading"
                ? "Loading graph data..."
                : "Upload a project zip to render the graph."}
            </p>
          </div>
        </div>
      )}

      {/* ─── Floating Legend (top-left) ─── */}
      <div className="absolute top-4 left-4 z-10">
        <div className="dark-glass-solid rounded-xl p-3 min-w-[140px]">
          <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-2 font-medium">
            Legend
          </p>
          <div className="space-y-1.5">
            {legendItems
              .filter((item) => typeCounts[item.label])
              .map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 text-[11px]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ background: item.color, boxShadow: `0 0 6px ${item.color}40` }}
                    />
                    <span className="text-slate-300">{item.label}</span>
                  </div>
                  <span className="text-muted-foreground tabular-nums">
                    {typeCounts[item.label] || 0}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* ─── Controls (top-right) ─── */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <AnimatePresence>
          {showSearch && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 200, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search nodes..."
                className="h-8 text-xs bg-[#0f1318]/90 border-white/[0.08]"
                autoFocus
              />
            </motion.div>
          )}
        </AnimatePresence>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8 bg-[#0f1318]/80 border-white/[0.08]"
          onClick={() => {
            setShowSearch(!showSearch);
            if (showSearch) setSearchQuery("");
          }}
        >
          {showSearch ? (
            <X className="h-3.5 w-3.5" />
          ) : (
            <Search className="h-3.5 w-3.5" />
          )}
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8 bg-[#0f1318]/80 border-white/[0.08]"
          onClick={() => setShowLabels(!showLabels)}
          title={showLabels ? "Hide labels" : "Show labels"}
        >
          <Tag className="h-3.5 w-3.5" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8 bg-[#0f1318]/80 border-white/[0.08]"
          onClick={refreshGraph}
        >
          <RefreshCcw className="h-3.5 w-3.5" />
        </Button>

        <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-[#0f1318]/80 px-2.5 py-1.5 text-[11px] text-muted-foreground">
          <span className="text-foreground font-medium">{graph.nodes.length}</span>
          nodes
          <span className="text-white/20 mx-0.5">·</span>
          <span className="text-foreground font-medium">{graph.edges.length}</span>
          edges
        </div>
      </div>

      {/* ─── Zoom + Radius Controls (bottom-left) ─── */}
      <div className="absolute bottom-4 left-4 z-10 flex flex-col gap-2">
        {/* Zoom panel */}
        <div className="dark-glass-solid rounded-xl p-1.5 flex flex-col gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => graphRef.current?.zoomIn()}
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => graphRef.current?.zoomOut()}
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => graphRef.current?.resetView()}
            title="Reset view"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>

        {/* Radius slider */}
        <div className="dark-glass-solid rounded-xl p-3 w-[52px]">
          <div className="flex items-center gap-1 mb-2">
            <SlidersHorizontal className="h-3 w-3 text-muted-foreground" />
          </div>
          <input
            type="range"
            min="0.3"
            max="2.5"
            step="0.1"
            value={radiusScale}
            onChange={(e) => setRadiusScale(parseFloat(e.target.value))}
            className="w-full h-1 accent-primary cursor-pointer"
            style={{ writingMode: "vertical-lr", height: "80px", width: "4px" }}
            title={`Node size: ${radiusScale.toFixed(1)}×`}
          />
          <p className="text-[9px] text-muted-foreground text-center mt-1.5 tabular-nums">
            {radiusScale.toFixed(1)}×
          </p>
        </div>
      </div>

      {/* ─── Node Inspector (right side) ─── */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 20, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute top-16 right-4 bottom-4 z-10 w-72"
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
                                <div className="flex flex-wrap justify-end gap-1 mt-0.5">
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
                            (e) =>
                              e.source_key === node.key ||
                              e.target_key === node.key,
                          );
                          return (
                            <button
                              key={node.key}
                              className="flex w-full items-center gap-2 rounded-lg border border-white/[0.04] bg-white/[0.02] px-2.5 py-2 text-left text-[11px] transition hover:bg-white/[0.05] cursor-pointer"
                              onClick={() => setSelectedNode(node)}
                            >
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{
                                  background:
                                    labelPalette[node.label] || "#64748b",
                                }}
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
                            <p className="font-medium text-primary">
                              {edge.rel_type}
                            </p>
                            <p className="text-muted-foreground truncate mt-0.5">
                              → {edge.source_key === selectedNode.key
                                ? edge.target_key
                                : edge.source_key}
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

      {/* ─── Bottom hint ─── */}
      {graph.nodes.length > 0 && !selectedNode && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10">
          {(updatedNodeKeys.size > 0 || affectedNodeKeys.size > 0) ? (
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
          ) : (
            <div className="rounded-full border border-white/[0.06] bg-[#0f1318]/80 px-4 py-2 text-[11px] text-muted-foreground backdrop-blur-sm">
              Click a node to inspect · Scroll to zoom · Drag to orbit
            </div>
          )}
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
