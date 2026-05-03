import { memo } from "react";
import {
  BaseEdge,
  getSmoothStepPath,
  EdgeLabelRenderer,
} from "@xyflow/react";

const relColors = {
  CALLS_API: "#38bdf8",
  HANDLES_ROUTE: "#34d399",
  RETURNS_DATA: "#c084fc",
  IMPORTS: "#64748b",
  RENDERS: "#38bdf8",
  MAPS_TO_TABLE: "#facc15",
  DEFINES: "#94a3b8",
  USES_MODEL: "#fb7185",
  QUERIES_MODEL: "#fb7185",
  DEFINED_IN: "#94a3b8",
  SAME_ROUTE: "#38bdf8",
  EXPORTS: "#c084fc",
  HAS_COLUMN: "#fbbf24",
  CALLS: "#fb923c",
  USES_HOOK: "#a78bfa",
  USES_CONTEXT: "#f472b6",
};

function FlowchartEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
  style,
}) {
  const relType = data?.relType || "IMPORTS";
  const color = relColors[relType] || "#64748b";

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 16,
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: color,
          strokeWidth: selected ? 2.5 : 1.5,
          strokeOpacity: selected ? 0.9 : 0.5,
          strokeDasharray: relType === "RETURNS_DATA" ? "6 4" : undefined,
          filter: selected ? `drop-shadow(0 0 4px ${color}60)` : undefined,
          ...style,
        }}
      />
      {/* Animated flow indicator */}
      <circle r="3" fill={color} opacity={0.8}>
        <animateMotion
          dur={selected ? "1.5s" : "3s"}
          repeatCount="indefinite"
          path={edgePath}
        />
      </circle>

      {/* Edge label */}
      <EdgeLabelRenderer>
        <div
          className="nodrag nopan pointer-events-none absolute"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
        >
          <span
            className="rounded px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider"
            style={{
              color,
              background: `${color}12`,
              border: `1px solid ${color}25`,
            }}
          >
            {relType.replace(/_/g, " ")}
          </span>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

export default memo(FlowchartEdge);
