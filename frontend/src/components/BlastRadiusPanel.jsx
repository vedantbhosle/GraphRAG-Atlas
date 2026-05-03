import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { ScrollArea } from "./ui/scroll-area";
import { fetchBlastRadius } from "../lib/api";
import { Zap } from "lucide-react";
import { labelPalette } from "./graph/Graph3D";

export default function BlastRadiusPanel() {
  const [entityName, setEntityName] = useState("");
  const [hops, setHops] = useState(2);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("idle");

  const handleRun = async () => {
    if (!entityName.trim()) return;
    setStatus("loading");
    setResult(null);
    try {
      const data = await fetchBlastRadius(entityName.trim(), Number(hops));
      setResult(data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleRun();
  };

  return (
    <div className="space-y-4">
      {/* Input panel */}
      <Card>
        <CardContent className="p-5">
          <div className="grid gap-4 md:grid-cols-[1.4fr_0.6fr]">
            <div>
              <label className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground font-medium">
                Target entity
              </label>
              <Input
                value={entityName}
                onChange={(e) => setEntityName(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="e.g. UserList, /api/users, users table"
                className="mt-1.5"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground font-medium">
                Hops
              </label>
              <Input
                type="number"
                min={1}
                max={5}
                value={hops}
                onChange={(e) => setHops(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-[11px] text-muted-foreground">
              {status === "loading"
                ? "Calculating blast radius..."
                : "Returns impacted nodes and edges within N hops."}
            </p>
            <Button variant="glow" onClick={handleRun} className="gap-1.5">
              <Zap className="h-3.5 w-3.5" />
              Run analysis
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {result && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground font-medium">
                  Impacted nodes
                </p>
                <Badge variant="secondary" className="text-[10px]">
                  {result.impacted_nodes?.length || 0}
                </Badge>
              </div>
              <ScrollArea className="h-[300px]">
                <div className="space-y-1.5">
                  {result.impacted_nodes?.map((node) => (
                    <div
                      key={node.key}
                      className="rounded-lg border border-white/[0.04] bg-white/[0.02] px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{
                            background:
                              labelPalette[node.label] || "#64748b",
                          }}
                        />
                        <p className="text-xs font-medium text-foreground truncate">
                          {node.properties?.name || node.key}
                        </p>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5 ml-4">
                        {node.label}
                      </p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground font-medium">
                  Impacted edges
                </p>
                <Badge variant="secondary" className="text-[10px]">
                  {result.impacted_edges?.length || 0}
                </Badge>
              </div>
              <ScrollArea className="h-[300px]">
                <div className="space-y-1.5">
                  {result.impacted_edges?.map((edge, index) => (
                    <div
                      key={`${edge.source_key}-${edge.target_key}-${index}`}
                      className="rounded-lg border border-white/[0.04] bg-white/[0.02] px-3 py-2.5"
                    >
                      <p className="text-xs font-medium text-primary">
                        {edge.rel_type}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                        {edge.source_key} → {edge.target_key}
                      </p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      )}

      {status === "error" && (
        <p className="text-xs text-red-400">
          Failed to compute blast radius. Check the backend.
        </p>
      )}
    </div>
  );
}
