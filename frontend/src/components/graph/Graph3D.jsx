import { useMemo, useState, useRef, useCallback, useImperativeHandle, forwardRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html, Stars } from "@react-three/drei";
import * as THREE from "three";

export const labelPalette = {
  Component: "#38bdf8",
  APIRoute: "#34d399",
  Function: "#fb923c",
  Module: "#c084fc",
  DBTable: "#facc15",
  DBColumn: "#fbbf24",
  ORMModel: "#fb7185",
};

const DAMPING = 0.92;
const REPULSION = 1200;
const SPRING_STRENGTH = 0.006;
const SPRING_LENGTH = 18;
const CENTER_PULL = 0.001;

/* ─── Force-directed simulation ─── */
function useForceLayout(nodes, edges) {
  const posRef = useRef(new Map());
  const velRef = useRef(new Map());
  const settled = useRef(false);
  const iterRef = useRef(0);

  useMemo(() => {
    const existing = posRef.current;
    const newPos = new Map();
    const newVel = new Map();

    for (const node of nodes) {
      if (existing.has(node.key)) {
        newPos.set(node.key, existing.get(node.key));
        newVel.set(node.key, velRef.current.get(node.key) || [0, 0, 0]);
      } else {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 15 + Math.random() * 15;
        newPos.set(node.key, [
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi),
        ]);
        newVel.set(node.key, [0, 0, 0]);
      }
    }

    posRef.current = newPos;
    velRef.current = newVel;
    settled.current = false;
    iterRef.current = 0;
  }, [nodes, edges]);

  const tick = useCallback(() => {
    if (settled.current) return posRef.current;

    const positions = posRef.current;
    const velocities = velRef.current;
    const keys = Array.from(positions.keys());
    const n = keys.length;
    if (n === 0) return positions;

    for (let i = 0; i < n; i++) {
      const ki = keys[i];
      const pi = positions.get(ki);
      const vi = velocities.get(ki);

      for (let j = i + 1; j < n; j++) {
        const kj = keys[j];
        const pj = positions.get(kj);
        const vj = velocities.get(kj);

        const dx = pi[0] - pj[0];
        const dy = pi[1] - pj[1];
        const dz = pi[2] - pj[2];
        const distSq = dx * dx + dy * dy + dz * dz + 0.1;
        const dist = Math.sqrt(distSq);
        const force = REPULSION / distSq;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        const fz = (dz / dist) * force;

        vi[0] += fx;
        vi[1] += fy;
        vi[2] += fz;
        vj[0] -= fx;
        vj[1] -= fy;
        vj[2] -= fz;
      }

      vi[0] -= pi[0] * CENTER_PULL;
      vi[1] -= pi[1] * CENTER_PULL;
      vi[2] -= pi[2] * CENTER_PULL;
    }

    for (const edge of edges) {
      const ps = positions.get(edge.source_key);
      const pt = positions.get(edge.target_key);
      if (!ps || !pt) continue;

      const vs = velocities.get(edge.source_key);
      const vt = velocities.get(edge.target_key);

      const dx = pt[0] - ps[0];
      const dy = pt[1] - ps[1];
      const dz = pt[2] - ps[2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.1;
      const displacement = dist - SPRING_LENGTH;
      const force = SPRING_STRENGTH * displacement;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      const fz = (dz / dist) * force;

      vs[0] += fx;
      vs[1] += fy;
      vs[2] += fz;
      vt[0] -= fx;
      vt[1] -= fy;
      vt[2] -= fz;
    }

    let totalMovement = 0;
    for (const key of keys) {
      const pos = positions.get(key);
      const vel = velocities.get(key);

      vel[0] *= DAMPING;
      vel[1] *= DAMPING;
      vel[2] *= DAMPING;

      pos[0] += vel[0];
      pos[1] += vel[1];
      pos[2] += vel[2];

      totalMovement += Math.abs(vel[0]) + Math.abs(vel[1]) + Math.abs(vel[2]);
    }

    iterRef.current++;
    if (iterRef.current > 500 && totalMovement < 0.02 * n) {
      settled.current = true;
    }

    return positions;
  }, [nodes, edges]);

  return { posRef, tick };
}

/* ─── Degree calculation ─── */
function useDegrees(nodes, edges) {
  return useMemo(() => {
    const deg = new Map();
    for (const n of nodes) deg.set(n.key, 0);
    for (const e of edges) {
      deg.set(e.source_key, (deg.get(e.source_key) || 0) + 1);
      deg.set(e.target_key, (deg.get(e.target_key) || 0) + 1);
    }
    return deg;
  }, [nodes, edges]);
}

/* ─── Connected keys for a given node ─── */
function useConnectedKeys(edges) {
  return useMemo(() => {
    const map = new Map();
    for (const e of edges) {
      if (!map.has(e.source_key)) map.set(e.source_key, new Set());
      if (!map.has(e.target_key)) map.set(e.target_key, new Set());
      map.get(e.source_key).add(e.target_key);
      map.get(e.target_key).add(e.source_key);
    }
    return map;
  }, [edges]);
}

/* ─── Single Node mesh with label ─── */
function NodeSphere({
  node,
  getPos,
  radius,
  isSelected,
  isConnected,
  isDimmed,
  onHover,
  onSelect,
  showLabels,
  updatedKeys,
  affectedKeys,
}) {
  const meshRef = useRef();
  const isUpdated = updatedKeys?.has(node.key);
  const isAffected = affectedKeys?.has(node.key);
  const color = isUpdated ? "#ef4444" : isAffected ? "#22c55e" : (labelPalette[node.label] || "#64748b");
  const displayName = node.properties?.name || node.key.split(":").pop();

  useFrame(() => {
    if (!meshRef.current) return;
    const pos = getPos(node.key);
    if (pos) {
      meshRef.current.position.set(pos[0], pos[1], pos[2]);
    }
  });

  const opacity = isDimmed ? 0.1 : 1;
  const emissiveIntensity = isSelected ? 1.0 : isConnected ? 0.7 : 0.5;
  const scale = isSelected ? 1.5 : isConnected ? 1.2 : 1;

  return (
    <mesh
      ref={meshRef}
      scale={scale}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHover(node);
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node);
      }}
    >
      <sphereGeometry args={[radius, 32, 32]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={emissiveIntensity}
        roughness={0.2}
        metalness={0.15}
        transparent
        opacity={opacity}
      />
      {/* Node label below the sphere */}
      {showLabels && !isDimmed && (
        <Html
          position={[0, -(radius + 0.6), 0]}
          center
          distanceFactor={40}
          style={{ pointerEvents: "none" }}
        >
          <div className="text-center whitespace-nowrap">
            <p
              className="text-[9px] font-medium leading-tight"
              style={{ color: color, textShadow: `0 0 8px ${color}60` }}
            >
              {displayName}
            </p>
          </div>
        </Html>
      )}
    </mesh>
  );
}

/* ─── Edge line using THREE.Line via primitive ─── */
function EdgeLine({ edge, getPos, isHighlighted, isDimmed }) {
  const lineObj = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3),
    );
    const mat = new THREE.LineBasicMaterial({
      color: "#94a3b8",
      transparent: true,
      opacity: 0.45,
    });
    return new THREE.Line(geo, mat);
  }, []);

  useFrame(() => {
    if (!lineObj) return;
    const ps = getPos(edge.source_key);
    const pt = getPos(edge.target_key);
    if (!ps || !pt) return;

    const arr = lineObj.geometry.attributes.position.array;
    arr[0] = ps[0];
    arr[1] = ps[1];
    arr[2] = ps[2];
    arr[3] = pt[0];
    arr[4] = pt[1];
    arr[5] = pt[2];
    lineObj.geometry.attributes.position.needsUpdate = true;

    lineObj.material.color.set(isHighlighted ? "#38bdf8" : "#94a3b8");
    lineObj.material.opacity = isDimmed ? 0.06 : isHighlighted ? 0.85 : 0.45;
  });

  return <primitive object={lineObj} />;
}

/* ─── Hover tooltip ─── */
function HoverTooltip({ node, getPos }) {
  const groupRef = useRef();

  useFrame(() => {
    if (!groupRef.current || !node) return;
    const pos = getPos(node.key);
    if (pos) {
      groupRef.current.position.set(pos[0], pos[1] + 2.2, pos[2]);
    }
  });

  if (!node) return null;

  return (
    <group ref={groupRef}>
      <Html center distanceFactor={30} style={{ pointerEvents: "none" }}>
        <div className="rounded-lg border border-white/10 bg-[#0f1318]/95 px-3 py-2 text-xs shadow-xl backdrop-blur-sm whitespace-nowrap">
          <p className="font-semibold text-white">
            {node.properties?.name || node.key}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">{node.label}</p>
          {node.properties?.file_path && (
            <p className="text-[9px] text-slate-500 mt-0.5 font-mono">
              {node.properties.file_path}
            </p>
          )}
        </div>
      </Html>
    </group>
  );
}

/* ─── Camera controller — exposes zoom methods ─── */
const CameraController = forwardRef(function CameraController(_, ref) {
  const { camera } = useThree();
  const controlsRef = useRef();

  useImperativeHandle(ref, () => ({
    zoomIn() {
      camera.position.multiplyScalar(0.8);
    },
    zoomOut() {
      camera.position.multiplyScalar(1.25);
    },
    resetView() {
      camera.position.set(0, 0, 50);
      camera.lookAt(0, 0, 0);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
    },
  }));

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan
      enableZoom
      enableRotate
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.5}
      zoomSpeed={0.8}
      minDistance={3}
      maxDistance={300}
    />
  );
});

/* ─── Scene component (inside Canvas) ─── */
function GraphScene({ graph, selectedKey, hoveredKey, onSelect, onHover, radiusScale, showLabels, cameraRef, updatedKeys, affectedKeys }) {
  const nodes = graph?.nodes || [];
  const edges = graph?.edges || [];

  const { posRef, tick } = useForceLayout(nodes, edges);
  const degrees = useDegrees(nodes, edges);
  const connectedMap = useConnectedKeys(edges);

  const getPos = useCallback(
    (key) => posRef.current.get(key),
    [posRef],
  );

  useFrame(() => {
    tick();
  });

  const selectedConnected = useMemo(() => {
    if (!selectedKey) return new Set();
    return connectedMap.get(selectedKey) || new Set();
  }, [selectedKey, connectedMap]);

  const hasSelection = !!selectedKey;

  const hoveredNode = useMemo(
    () => nodes.find((n) => n.key === hoveredKey),
    [nodes, hoveredKey],
  );

  return (
    <>
      <color attach="background" args={["#060a12"]} />
      <ambientLight intensity={0.25} />
      <pointLight position={[40, 40, 40]} intensity={1.5} color="#38bdf8" />
      <pointLight position={[-40, -30, -40]} intensity={0.8} color="#c084fc" />
      <pointLight position={[0, -40, 30]} intensity={0.4} color="#34d399" />

      <Stars
        radius={150}
        depth={60}
        count={1200}
        factor={2.5}
        fade
        speed={0.2}
      />

      {/* Edges */}
      {edges.map((edge) => {
        const isHighlighted =
          hasSelection &&
          (edge.source_key === selectedKey ||
            edge.target_key === selectedKey);
        const isDimmed = hasSelection && !isHighlighted;

        return (
          <EdgeLine
            key={`${edge.source_key}-${edge.target_key}-${edge.rel_type}`}
            edge={edge}
            getPos={getPos}
            isHighlighted={isHighlighted}
            isDimmed={isDimmed}
          />
        );
      })}

      {/* Nodes */}
      {nodes.map((node) => {
        const deg = degrees.get(node.key) || 1;
        const radius = (0.7 + Math.min(deg * 0.2, 1.2)) * radiusScale;
        const isSelected = selectedKey === node.key;
        const isConnected = hasSelection && selectedConnected.has(node.key);
        const isDimmed = hasSelection && !isSelected && !isConnected;

        return (
          <NodeSphere
            key={node.key}
            node={node}
            getPos={getPos}
            radius={radius}
            isSelected={isSelected}
            isConnected={isConnected}
            isDimmed={isDimmed}
            onHover={onHover}
            onSelect={onSelect}
            showLabels={showLabels}
            updatedKeys={updatedKeys}
            affectedKeys={affectedKeys}
          />
        );
      })}

      <HoverTooltip node={hoveredNode} getPos={getPos} />
      <CameraController ref={cameraRef} />
    </>
  );
}

/* ─── Main export ─── */
const Graph3D = forwardRef(function Graph3D({ graph, selectedKey, onSelect, radiusScale = 1, showLabels = true, updatedKeys, affectedKeys }, ref) {
  const [hoveredKey, setHoveredKey] = useState(null);
  const cameraRef = useRef();
  const handleHover = useCallback(
    (node) => setHoveredKey(node?.key || null),
    [],
  );
  const handleSelect = useCallback(
    (node) => onSelect?.(node),
    [onSelect],
  );

  useImperativeHandle(ref, () => ({
    zoomIn: () => cameraRef.current?.zoomIn(),
    zoomOut: () => cameraRef.current?.zoomOut(),
    resetView: () => cameraRef.current?.resetView(),
  }));

  return (
    <div className="h-full w-full">
      <Canvas
        camera={{ position: [0, 0, 50], fov: 50 }}
        gl={{ alpha: false, antialias: true }}
        dpr={[1, 2]}
      >
        <GraphScene
          graph={graph}
          selectedKey={selectedKey}
          hoveredKey={hoveredKey}
          onSelect={handleSelect}
          onHover={handleHover}
          radiusScale={radiusScale}
          showLabels={showLabels}
          cameraRef={cameraRef}
          updatedKeys={updatedKeys}
          affectedKeys={affectedKeys}
        />
      </Canvas>
    </div>
  );
});

export default Graph3D;
