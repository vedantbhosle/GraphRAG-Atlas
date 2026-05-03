import {
  LayoutDashboard,
  Upload,
  Orbit,
  GitBranch,
  MessageCircle,
  Radar,
} from "lucide-react";

export const navItems = [
  {
    label: "Home",
    to: "/",
    icon: LayoutDashboard,
    description: "Landing Page",
  },
  {
    label: "Overview",
    to: "/dashboard",
    icon: LayoutDashboard,
    description: "System snapshot and quick actions",
  },
  {
    label: "Upload",
    to: "/upload",
    icon: Upload,
    description: "Ingest a project zip",
  },
  {
    label: "3D Graph",
    to: "/graph",
    icon: Orbit,
    description: "Explore dependencies in 3D",
  },
  {
    label: "Flowchart",
    to: "/flowchart",
    icon: GitBranch,
    description: "n8n-style dependency map",
  },
  {
    label: "Chat",
    to: "/chat",
    icon: MessageCircle,
    description: "Ask the graph questions",
  },
  {
    label: "Blast Radius",
    to: "/blast-radius",
    icon: Radar,
    description: "Impact analysis",
  },
];
