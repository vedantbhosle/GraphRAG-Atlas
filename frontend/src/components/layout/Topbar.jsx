import { useEffect, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { Menu, Sparkles, ArrowLeft } from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { fetchGraph } from "../../lib/api";

const pageTitle = {
  "/": "Overview",
  "/upload": "Upload Project",
  "/graph": "3D Graph Studio",
  "/flowchart": "Dependency Flowchart",
  "/chat": "GraphRAG Chat",
  "/blast-radius": "Blast Radius",
};

export default function Topbar({ onMenuClick }) {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const title = pageTitle[location.pathname] || "Atlas";
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchGraph()
      .then((data) => {
        const nodes = data.nodes || [];
        const counts = {};
        for (const n of nodes) {
          const label = n.label || "Other";
          counts[label] = (counts[label] || 0) + 1;
        }
        setStats({
          total: nodes.length,
          edges: (data.edges || []).length,
          ...counts,
        });
      })
      .catch(() => {});
  }, [location.pathname]);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-white/[0.06] bg-card/50 px-4">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMenuClick}
        >
          <Menu className="h-4 w-4" />
        </Button>

        {!isHome && (
          <Button variant="ghost" size="sm" asChild className="gap-1.5">
            <Link to="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Link>
          </Button>
        )}

        <div className="flex items-center gap-2">
          <h1 className="text-sm font-semibold text-foreground">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {stats && stats.total > 0 && (
          <div className="hidden md:flex items-center gap-1.5">
            {stats.Component && (
              <span className="stats-pill">
                <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8]" />
                Components: {stats.Component}
              </span>
            )}
            {stats.APIRoute && (
              <span className="stats-pill">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                Routes: {stats.APIRoute}
              </span>
            )}
            {stats.Module && (
              <span className="stats-pill">
                <span className="h-1.5 w-1.5 rounded-full bg-[#a855f7]" />
                Modules: {stats.Module}
              </span>
            )}
            {stats.DBTable && (
              <span className="stats-pill">
                <span className="h-1.5 w-1.5 rounded-full bg-[#eab308]" />
                Tables: {stats.DBTable}
              </span>
            )}
          </div>
        )}

        <Button variant="glow" size="sm" asChild className="gap-1.5">
          <Link to="/chat">
            <Sparkles className="h-3.5 w-3.5" />
            AI Analysis
          </Link>
        </Button>
      </div>
    </header>
  );
}
