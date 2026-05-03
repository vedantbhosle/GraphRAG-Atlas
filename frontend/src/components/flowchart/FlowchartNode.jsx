import { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import {
  Box,
  Globe,
  Code,
  FileText,
  Database,
  Layers,
} from "lucide-react";

const typeIcons = {
  Component: Box,
  APIRoute: Globe,
  Function: Code,
  Module: FileText,
  DBTable: Database,
  DBColumn: Database,
  ORMModel: Layers,
};

const typeColors = {
  Component: "#38bdf8",
  APIRoute: "#34d399",
  Function: "#fb923c",
  Module: "#c084fc",
  DBTable: "#facc15",
  DBColumn: "#fbbf24",
  ORMModel: "#fb7185",
};

function FlowchartNode({ data, selected }) {
  const Icon = typeIcons[data.label] || FileText;
  const highlightColor = data.highlightColor;
  const color = highlightColor === "red" ? "#ef4444" : highlightColor === "green" ? "#22c55e" : (typeColors[data.label] || "#64748b");
  const displayName = data.properties?.name || data.entityKey?.split(":").pop() || "Unknown";
  const filePath = data.properties?.file_path || "";
  const shortPath = filePath.split("/").slice(-2).join("/");

  return (
    <div
      className={`
        group relative rounded-xl border bg-[#0f1318] transition-all duration-200
        ${selected ? "border-white/20 shadow-lg" : "border-white/[0.08] hover:border-white/[0.14]"}
      `}
      style={{
        borderLeftWidth: "3px",
        borderLeftColor: color,
        minWidth: 180,
        maxWidth: 240,
      }}
    >
      {/* Top handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2 !h-2 !rounded-full !border-2 !bg-[#0f1318]"
        style={{ borderColor: color }}
      />

      <div className="px-3.5 py-3">
        {/* Header with icon + type badge */}
        <div className="flex items-center gap-2 mb-2">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-lg shrink-0"
            style={{ background: `${color}18` }}
          >
            <Icon className="h-3.5 w-3.5" style={{ color }} />
          </div>
          <span
            className="text-[9px] uppercase tracking-[0.12em] font-semibold px-1.5 py-0.5 rounded"
            style={{ color, background: `${color}12` }}
          >
            {data.label}
          </span>
        </div>

        {/* Name */}
        <p className="text-xs font-semibold text-white truncate leading-tight">
          {displayName}
        </p>

        {/* File path */}
        {shortPath && (
          <p className="text-[10px] text-slate-500 truncate mt-1 font-mono">
            {shortPath}
          </p>
        )}

        {/* Extra info based on type */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {data.properties?.method && (
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded"
              style={{ background: `${color}20`, color }}
            >
              {data.properties.method}
            </span>
          )}
          {data.properties?.path && (
            <span className="text-[10px] text-slate-400 truncate max-w-[120px] font-mono leading-tight flex items-center">
              {data.properties.path}
            </span>
          )}

          {data.label === "Component" && data.properties?.type && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300 capitalize">
              {data.properties.type}
            </span>
          )}
          
          {data.label === "Function" && data.properties?.type && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300 capitalize">
              {data.properties.type}
            </span>
          )}

          {data.label === "Function" && data.properties?.is_async && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] text-blue-300">
              async
            </span>
          )}

          {data.label === "DBTable" && data.properties?.column_count !== undefined && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300">
              {data.properties.column_count} cols
            </span>
          )}

          {data.label === "ORMModel" && data.properties?.columns && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300">
              {data.properties.columns.length} cols
            </span>
          )}
        </div>
      </div>

      {/* Bottom handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2 !h-2 !rounded-full !border-2 !bg-[#0f1318]"
        style={{ borderColor: color }}
      />

      {/* Subtle glow on selected */}
      {selected && (
        <div
          className="absolute inset-0 rounded-xl pointer-events-none"
          style={{ boxShadow: `0 0 20px ${color}20, inset 0 0 20px ${color}08` }}
        />
      )}
    </div>
  );
}

export default memo(FlowchartNode);
