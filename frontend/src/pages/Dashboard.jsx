import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { fetchGraph } from "../lib/api";
import GraphFocus from "../components/graph/GraphFocus";
import {
  Upload,
  Orbit,
  MessageCircle,
  Radar,
  Sparkles,
  Zap,
} from "lucide-react";

const quickActions = [
  {
    label: "Upload project",
    description: "Ingest a zip to build the graph",
    to: "/upload",
    icon: Upload,
    color: "#38bdf8",
  },
  {
    label: "Explore 3D graph",
    description: "Interactive dependency visualization",
    to: "/graph",
    icon: Orbit,
    color: "#a855f7",
  },
  {
    label: "Chat with graph",
    description: "Ask questions about dependencies",
    to: "/chat",
    icon: MessageCircle,
    color: "#22c55e",
  },
  {
    label: "Blast radius",
    description: "Trace downstream impact",
    to: "/blast-radius",
    icon: Radar,
    color: "#f97316",
  },
];

export default function Dashboard() {
  const [graphStats, setGraphStats] = useState({
    nodes: 0,
    edges: 0,
    status: "loading",
  });

  useEffect(() => {
    fetchGraph()
      .then((data) => {
        setGraphStats({
          nodes: data.nodes?.length || 0,
          edges: data.edges?.length || 0,
          status: "ready",
        });
      })
      .catch(() => {
        setGraphStats((prev) => ({ ...prev, status: "error" }));
      });
  }, []);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="rounded-2xl border border-white/[0.06] bg-card p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <Badge variant="default" className="mb-3">
                <Sparkles className="h-3 w-3 mr-1" />
                GraphRAG Atlas
              </Badge>
              <h2 className="text-2xl font-semibold text-foreground">
                See your system as a{" "}
                <span className="glow-text">living graph</span>
              </h2>
              <p className="mt-2 max-w-lg text-sm text-muted-foreground">
                Upload a project zip, explore the 3D dependency graph, and trace
                blast-radius impact in seconds.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="glow" asChild>
                <Link to="/upload">
                  <Upload className="h-4 w-4" />
                  Upload project
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/graph">
                  <Orbit className="h-4 w-4" />
                  Open 3D graph
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Graph preview */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="rounded-2xl border border-white/[0.06] overflow-hidden"
      >
        <GraphFocus compact />
      </motion.section>

      {/* Quick actions + status */}
      <section className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          className="grid grid-cols-2 gap-3"
        >
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link key={action.to} to={action.to}>
                <Card className="group h-full transition-all duration-200 hover:border-white/[0.12] hover:bg-white/[0.02]">
                  <CardContent className="p-4">
                    <div
                      className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg"
                      style={{ background: `${action.color}15` }}
                    >
                      <Icon
                        className="h-4 w-4"
                        style={{ color: action.color }}
                      />
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      {action.label}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {action.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.3 }}
        >
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                System status
              </CardTitle>
              <CardDescription>
                Backend + Neo4j availability
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between rounded-lg border border-white/[0.04] bg-white/[0.02] px-3 py-2.5 text-xs">
                <span className="text-muted-foreground">Graph dataset</span>
                <Badge
                  variant={graphStats.nodes ? "success" : "secondary"}
                >
                  {graphStats.nodes
                    ? `${graphStats.nodes} nodes`
                    : "Empty"}
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-white/[0.04] bg-white/[0.02] px-3 py-2.5 text-xs">
                <span className="text-muted-foreground">Query engine</span>
                <Badge
                  variant={
                    graphStats.status === "error" ? "secondary" : "success"
                  }
                >
                  {graphStats.status === "error" ? "Offline" : "Ready"}
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-white/[0.04] bg-white/[0.02] px-3 py-2.5 text-xs">
                <span className="text-muted-foreground">Edges tracked</span>
                <span className="text-foreground font-medium">
                  {graphStats.edges}
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </section>
    </div>
  );
}
