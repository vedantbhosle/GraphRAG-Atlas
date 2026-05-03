import re
from typing import Dict, List, Optional, Set, Tuple
from .schemas import EdgeEntity, ExtractionResult, GraphPayload, NodeEntity


def _dedupe_nodes(nodes: List[NodeEntity]) -> List[NodeEntity]:
    deduped: Dict[str, NodeEntity] = {}
    for node in nodes:
        deduped[node.key] = node
    return list(deduped.values())


def _dedupe_edges(edges: List[EdgeEntity]) -> List[EdgeEntity]:
    deduped: Dict[Tuple[str, str, str], EdgeEntity] = {}
    for edge in edges:
        key = (edge.rel_type, edge.source_key, edge.target_key)
        deduped[key] = edge
    return list(deduped.values())


def _normalize_path(path: str) -> str:
    normalized = re.sub(r"\{[^}]+\}", "{}", path)
    normalized = re.sub(r"\$\{[^}]+\}", "{}", normalized)
    return normalized.rstrip("/")


def _route_path_only(route_key: str) -> Optional[str]:
    if not route_key.startswith("APIRoute:"):
        return None
    parts = route_key.split(":", 2)
    if len(parts) != 3:
        return None
    _, _method, path = parts
    return _normalize_path(path)


def _route_signature(route_key: str) -> Optional[str]:
    if not route_key.startswith("APIRoute:"):
        return None
    parts = route_key.split(":", 2)
    if len(parts) != 3:
        return None
    _, method, path = parts
    return f"{method}:{_normalize_path(path)}"


def build_graph(frontend: ExtractionResult, backend: ExtractionResult) -> GraphPayload:
    merged_nodes = _dedupe_nodes(frontend.nodes + backend.nodes)
    merged_edges = _dedupe_edges(frontend.edges + backend.edges)

    node_keys: Set[str] = {n.key for n in merged_nodes}
    module_keys: Set[str] = {n.key for n in merged_nodes if n.label == "Module"}

    # ── 1. Cross-layer: match frontend API calls to backend handlers ──
    call_edges = [e for e in merged_edges if e.rel_type == "CALLS_API"]
    route_edges = [e for e in merged_edges if e.rel_type == "HANDLES_ROUTE"]

    route_to_handler_exact: Dict[str, Tuple[str, str]] = {}
    route_to_handler_path: Dict[str, Tuple[str, str]] = {}

    for edge in route_edges:
        sig = _route_signature(edge.source_key)
        if sig:
            route_to_handler_exact[sig] = (edge.source_key, edge.target_key)
        path_only = _route_path_only(edge.source_key)
        if path_only:
            route_to_handler_path[path_only] = (edge.source_key, edge.target_key)

    for call in call_edges:
        sig = _route_signature(call.target_key)
        path_only = _route_path_only(call.target_key)

        matched = route_to_handler_exact.get(sig) if sig else None
        if not matched and path_only:
            matched = route_to_handler_path.get(path_only)

        if matched:
            matched_route_key, matched_handler_key = matched
            if call.target_key != matched_route_key:
                merged_edges.append(
                    EdgeEntity(
                        rel_type="SAME_ROUTE",
                        source_key=call.target_key,
                        target_key=matched_route_key,
                    )
                )
            merged_edges.append(
                EdgeEntity(
                    rel_type="RETURNS_DATA",
                    source_key=matched_route_key,
                    target_key=call.source_key,
                )
            )

    # ── 2. Prune orphan nodes (no edges at all) ──
    # Keep nodes that participate in at least one edge
    connected_keys: Set[str] = set()
    final_edges = _dedupe_edges(merged_edges)

    for edge in final_edges:
        connected_keys.add(edge.source_key)
        connected_keys.add(edge.target_key)

    # Also remove edges pointing to non-existent nodes
    valid_edges = [
        e for e in final_edges
        if e.source_key in node_keys and e.target_key in node_keys
    ]

    # Keep only connected nodes (prune orphans)
    connected_nodes = [n for n in merged_nodes if n.key in connected_keys]

    return GraphPayload(nodes=_dedupe_nodes(connected_nodes), edges=_dedupe_edges(valid_edges))
