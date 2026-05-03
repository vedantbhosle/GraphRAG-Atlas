import re
from typing import Dict, List, Set, Tuple
from .schemas import EdgeEntity, ExtractionResult, NodeEntity


# ── Noise filter: only skip truly useless files ──
SKIP_FILES = {
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
    ".eslintrc.js", ".eslintrc.cjs", ".prettierrc",
    "tsconfig.json", "jsconfig.json",
    "postcss.config.js", "postcss.config.cjs", "postcss.config.mjs",
    "tailwind.config.js", "tailwind.config.cjs", "tailwind.config.ts",
    "vite.config.js", "vite.config.ts", "vite.config.mjs",
    "webpack.config.js", "webpack.config.ts",
    "babel.config.js", ".babelrc",
    "jest.config.js", "jest.config.ts", "vitest.config.ts",
    "next.config.js", "next.config.mjs",
}

SKIP_EXTS = {".d.ts", ".map", ".min.js", ".min.css", ".lock"}
SKIP_DIRS = {"node_modules", "dist", "build", ".next", "coverage", ".git", "__tests__"}


def _should_skip(path: str) -> bool:
    lower = path.lower()
    basename = lower.split("/")[-1]
    if basename in SKIP_FILES:
        return True
    for ext in SKIP_EXTS:
        if lower.endswith(ext):
            return True
    for d in SKIP_DIRS:
        if f"/{d}/" in lower:
            return True
    # Skip test files
    if ".test." in basename or ".spec." in basename or basename.startswith("test_"):
        return True
    return False


# ── Regex patterns ──
IMPORT_RE = re.compile(r"import\s+(?:\{[^}]*\}|[^;{]+)\s+from\s+[\"']([^\"']+)[\"']", re.MULTILINE)
NAMED_IMPORT_RE = re.compile(r"import\s+\{([^}]+)\}\s+from\s+[\"']([^\"']+)[\"']")
DEFAULT_IMPORT_RE = re.compile(r"import\s+([A-Z][A-Za-z0-9_]*)\s+from\s+[\"']([^\"']+)[\"']")
FUNC_COMPONENT_RE = re.compile(r"(?:export\s+(?:default\s+)?)?function\s+([A-Z][A-Za-z0-9_]*)\s*\(([^)]*)\)")
ARROW_COMPONENT_RE = re.compile(r"(?:export\s+(?:default\s+)?)?const\s+([A-Z][A-Za-z0-9_]*)\s*=\s*(?:React\.)?(?:memo\s*\()?\s*(?:forwardRef\s*\()?\s*(?:function\s*)?\(([^)]*)\)\s*=>")
RENDER_RE = re.compile(r"<([A-Z][A-Za-z0-9_]*)[\s>/]")
FETCH_RE = re.compile(r"fetch\(\s*[\"']([^\"']+)[\"']")
FETCH_TEMPLATE_RE = re.compile(r"fetch\(\s*`([^`]+)`")
FETCH_METHOD_RE = re.compile(
    r"fetch\(\s*[\"'`]([^\"'`]+)[\"'`][\s\S]{0,120}?method:\s*[\"'](\w+)[\"']",
    re.MULTILINE,
)
AXIOS_RE = re.compile(r"axios\.(get|post|put|delete|patch)\(\s*[\"']([^\"']+)[\"']")
AXIOS_TEMPLATE_RE = re.compile(r"axios\.(get|post|put|delete|patch)\(\s*`([^`]+)`")
TEMPLATE_VAR_RE = re.compile(r"\$\{[^}]+\}")
# Hooks
USE_STATE_RE = re.compile(r"useState\s*(?:<([^>]*)>)?\s*\(\s*([^)]*)\)")
USE_EFFECT_RE = re.compile(r"useEffect\s*\(")
USE_CONTEXT_RE = re.compile(r"useContext\s*\(\s*([A-Z][A-Za-z0-9_]*)")
USE_MEMO_RE = re.compile(r"useMemo\s*\(")
USE_CALLBACK_RE = re.compile(r"useCallback\s*\(")
USE_REF_RE = re.compile(r"useRef\s*\(")
CREATE_CONTEXT_RE = re.compile(r"(?:export\s+)?(?:const|let)\s+([A-Z][A-Za-z0-9_]*)\s*=\s*(?:React\.)?createContext")
CUSTOM_HOOK_RE = re.compile(r"(?:export\s+(?:default\s+)?)?function\s+(use[A-Z][A-Za-z0-9_]*)\s*\(([^)]*)\)")
CUSTOM_HOOK_ARROW_RE = re.compile(r"(?:export\s+(?:default\s+)?)?const\s+(use[A-Z][A-Za-z0-9_]*)\s*=\s*\(([^)]*)\)\s*=>")
# Route detection (react-router)
ROUTE_PATH_RE = re.compile(r'<Route\s+[^>]*path=["\']([^"\']+)["\']')
# Export detection
EXPORT_DEFAULT_RE = re.compile(r"export\s+default\s+(?:function\s+)?([A-Za-z_][A-Za-z0-9_]*)")
EXPORT_NAMED_RE = re.compile(r"export\s+(?:const|function|class|let)\s+([A-Za-z_][A-Za-z0-9_]*)")
# Exported helper functions
EXPORTED_FN_RE = re.compile(r"export\s+(?:async\s+)?function\s+([a-z][A-Za-z0-9_]*)\s*\(([^)]*)\)")
EXPORTED_ARROW_FN_RE = re.compile(r"export\s+(?:const|let)\s+([a-z][A-Za-z0-9_]*)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*=>")


def _module_key(path: str) -> str:
    return f"Module:{path}"


def _normalize_api_path(path: str) -> str:
    return TEMPLATE_VAR_RE.sub("{param}", path.strip()).rstrip("/")


def _display_name(path: str) -> str:
    parts = path.rstrip("/").split("/")
    return parts[-1] if parts else path


def _count_lines(content: str) -> int:
    return content.count("\n") + 1


def _extract_props(params_str: str) -> List[str]:
    """Extract prop names from component parameter destructuring."""
    params_str = params_str.strip()
    if not params_str:
        return []
    # Handle { prop1, prop2, prop3 = default }
    if params_str.startswith("{"):
        inner = params_str.strip("{} ")
        props = []
        for part in inner.split(","):
            name = part.strip().split("=")[0].split(":")[0].strip()
            if name and name != "...":
                # Handle ...rest
                if name.startswith("..."):
                    props.append(name)
                else:
                    props.append(name)
        return props
    return [params_str.split(":")[0].strip()]


def extract_frontend_entities(file_map: Dict[str, str]) -> ExtractionResult:
    result = ExtractionResult()

    # Pre-scan: build global registry of components and hooks across all files
    all_components: Dict[str, str] = {}  # name -> key
    all_hooks: Dict[str, str] = {}  # name -> key
    all_exported_fns: Dict[str, str] = {}  # name -> key
    all_contexts: Dict[str, str] = {}  # name -> key

    for path, content in file_map.items():
        if _should_skip(path) or not path.endswith((".js", ".jsx", ".ts", ".tsx")):
            continue
        for name in set(FUNC_COMPONENT_RE.findall(content)):
            comp_name = name[0] if isinstance(name, tuple) else name
            if comp_name not in all_components:
                all_components[comp_name] = f"Component:{path}:{comp_name}"
        for match in ARROW_COMPONENT_RE.finditer(content):
            comp_name = match.group(1)
            if comp_name not in all_components:
                all_components[comp_name] = f"Component:{path}:{comp_name}"
        for match in CUSTOM_HOOK_RE.finditer(content):
            hook_name = match.group(1)
            if hook_name not in all_hooks:
                all_hooks[hook_name] = f"Function:{path}:{hook_name}"
        for match in CUSTOM_HOOK_ARROW_RE.finditer(content):
            hook_name = match.group(1)
            if hook_name not in all_hooks:
                all_hooks[hook_name] = f"Function:{path}:{hook_name}"
        for match in CREATE_CONTEXT_RE.finditer(content):
            ctx_name = match.group(1)
            if ctx_name not in all_contexts:
                all_contexts[ctx_name] = f"Component:{path}:{ctx_name}"
        for match in EXPORTED_FN_RE.finditer(content):
            fn_name = match.group(1)
            if fn_name not in all_exported_fns:
                all_exported_fns[fn_name] = f"Function:{path}:{fn_name}"
        for match in EXPORTED_ARROW_FN_RE.finditer(content):
            fn_name = match.group(1)
            if fn_name not in all_exported_fns:
                all_exported_fns[fn_name] = f"Function:{path}:{fn_name}"

    # Main extraction pass
    for path, content in file_map.items():
        if _should_skip(path) or not path.endswith((".js", ".jsx", ".ts", ".tsx")):
            continue

        line_count = _count_lines(content)
        module_key = _module_key(path)

        # Detect exports
        exports = set()
        for m in EXPORT_DEFAULT_RE.finditer(content):
            exports.add(m.group(1))
        for m in EXPORT_NAMED_RE.finditer(content):
            exports.add(m.group(1))

        result.nodes.append(
            NodeEntity(
                label="Module",
                key=module_key,
                properties={
                    "name": _display_name(path),
                    "file_path": path,
                    "language": "javascript",
                    "line_count": line_count,
                    "exports": list(exports)[:10],
                },
            )
        )

        # ── Imports (project-relative only, skip libraries) ──
        for imported in IMPORT_RE.findall(content):
            if imported.startswith(".") or imported.startswith("@/") or imported.startswith("~/"):
                target_key = _module_key(imported)
                result.edges.append(EdgeEntity(rel_type="IMPORTS", source_key=module_key, target_key=target_key))

        # ── Components ──
        component_names_in_file: Set[str] = set()
        for match in FUNC_COMPONENT_RE.finditer(content):
            comp_name, params = match.group(1), match.group(2)
            component_names_in_file.add(comp_name)
            comp_key = all_components.get(comp_name, f"Component:{path}:{comp_name}")

            props = _extract_props(params)
            state_vars = [m[1].strip("'\"") if m[1] else m[0] for m in USE_STATE_RE.findall(content)]
            hooks_used = []
            if USE_STATE_RE.search(content): hooks_used.append("useState")
            if USE_EFFECT_RE.search(content): hooks_used.append("useEffect")
            if USE_MEMO_RE.search(content): hooks_used.append("useMemo")
            if USE_CALLBACK_RE.search(content): hooks_used.append("useCallback")
            if USE_REF_RE.search(content): hooks_used.append("useRef")

            result.nodes.append(
                NodeEntity(
                    label="Component",
                    key=comp_key,
                    properties={
                        "name": comp_name,
                        "file_path": path,
                        "language": "jsx",
                        "type": "stateful" if state_vars else "presentational",
                        "props": props[:8],
                        "state_variables": state_vars[:6],
                        "hooks_used": hooks_used,
                        "line_count": line_count,
                        "is_default_export": comp_name in exports,
                    },
                )
            )
            result.edges.append(EdgeEntity(rel_type="EXPORTS", source_key=module_key, target_key=comp_key))

        for match in ARROW_COMPONENT_RE.finditer(content):
            comp_name, params = match.group(1), match.group(2)
            if comp_name in component_names_in_file:
                continue
            component_names_in_file.add(comp_name)
            comp_key = all_components.get(comp_name, f"Component:{path}:{comp_name}")

            props = _extract_props(params)
            state_vars = [m[1].strip("'\"") if m[1] else m[0] for m in USE_STATE_RE.findall(content)]

            result.nodes.append(
                NodeEntity(
                    label="Component",
                    key=comp_key,
                    properties={
                        "name": comp_name,
                        "file_path": path,
                        "language": "jsx",
                        "type": "stateful" if state_vars else "presentational",
                        "props": props[:8],
                        "state_variables": state_vars[:6],
                        "line_count": line_count,
                        "is_default_export": comp_name in exports,
                    },
                )
            )
            result.edges.append(EdgeEntity(rel_type="EXPORTS", source_key=module_key, target_key=comp_key))

        # ── Cross-file RENDERS ──
        rendered_children = set(RENDER_RE.findall(content))
        for comp_name in component_names_in_file:
            comp_key = all_components.get(comp_name, f"Component:{path}:{comp_name}")
            for child_name in rendered_children:
                if child_name == comp_name:
                    continue
                # Link to actual component definition across files
                child_key = all_components.get(child_name)
                if child_key and child_key != comp_key:
                    result.edges.append(
                        EdgeEntity(rel_type="RENDERS", source_key=comp_key, target_key=child_key)
                    )

        # ── Context providers ──
        for match in CREATE_CONTEXT_RE.finditer(content):
            ctx_name = match.group(1)
            ctx_key = all_contexts.get(ctx_name, f"Component:{path}:{ctx_name}")
            result.nodes.append(
                NodeEntity(
                    label="Component",
                    key=ctx_key,
                    properties={"name": ctx_name, "file_path": path, "language": "jsx", "type": "context_provider"},
                )
            )
            result.edges.append(EdgeEntity(rel_type="EXPORTS", source_key=module_key, target_key=ctx_key))

        # ── useContext usage ──
        for ctx_name in USE_CONTEXT_RE.findall(content):
            ctx_key = all_contexts.get(ctx_name)
            if ctx_key:
                for comp_name in component_names_in_file:
                    comp_key = all_components.get(comp_name, f"Component:{path}:{comp_name}")
                    result.edges.append(
                        EdgeEntity(rel_type="USES_CONTEXT", source_key=comp_key, target_key=ctx_key)
                    )

        # ── Custom hooks ──
        for pattern in (CUSTOM_HOOK_RE, CUSTOM_HOOK_ARROW_RE):
            for match in pattern.finditer(content):
                hook_name = match.group(1)
                params = match.group(2) if match.lastindex >= 2 else ""
                hook_key = all_hooks.get(hook_name, f"Function:{path}:{hook_name}")
                result.nodes.append(
                    NodeEntity(
                        label="Function",
                        key=hook_key,
                        properties={
                            "name": hook_name,
                            "file_path": path,
                            "language": "javascript",
                            "type": "custom_hook",
                            "parameters": [p.strip().split(":")[0].strip() for p in params.split(",") if p.strip()][:5],
                        },
                    )
                )
                result.edges.append(EdgeEntity(rel_type="EXPORTS", source_key=module_key, target_key=hook_key))

        # ── Hook usage: link components to custom hooks they call ──
        for hook_name, hook_key in all_hooks.items():
            if re.search(rf"\b{re.escape(hook_name)}\s*\(", content):
                for comp_name in component_names_in_file:
                    comp_key = all_components.get(comp_name, f"Component:{path}:{comp_name}")
                    if comp_key != hook_key:
                        result.edges.append(
                            EdgeEntity(rel_type="USES_HOOK", source_key=comp_key, target_key=hook_key)
                        )

        # ── Exported helper functions ──
        for pattern in (EXPORTED_FN_RE, EXPORTED_ARROW_FN_RE):
            for match in pattern.finditer(content):
                fn_name = match.group(1)
                params = match.group(2)
                fn_key = all_exported_fns.get(fn_name, f"Function:{path}:{fn_name}")
                result.nodes.append(
                    NodeEntity(
                        label="Function",
                        key=fn_key,
                        properties={
                            "name": fn_name,
                            "file_path": path,
                            "language": "javascript",
                            "type": "helper",
                            "parameters": [p.strip().split(":")[0].strip() for p in params.split(",") if p.strip()][:5],
                            "is_async": "async" in content[max(0, match.start()-10):match.start()],
                        },
                    )
                )
                result.edges.append(EdgeEntity(rel_type="EXPORTS", source_key=module_key, target_key=fn_key))

        # ── Helper function usage: link components to helpers they call ──
        for fn_name, fn_key in all_exported_fns.items():
            if re.search(rf"\b{re.escape(fn_name)}\s*\(", content):
                for comp_name in component_names_in_file:
                    comp_key = all_components.get(comp_name, f"Component:{path}:{comp_name}")
                    result.edges.append(
                        EdgeEntity(rel_type="CALLS", source_key=comp_key, target_key=fn_key)
                    )

        # ── API calls ──
        seen_paths: Set[str] = set()
        for api_path, method in FETCH_METHOD_RE.findall(content):
            api_path = _normalize_api_path(api_path)
            method = method.upper()
            seen_paths.add(api_path)
            route_key = f"APIRoute:{method}:{api_path}"
            result.nodes.append(
                NodeEntity(
                    label="APIRoute",
                    key=route_key,
                    properties={"path": api_path, "method": method, "file_path": path, "language": "http"},
                )
            )
            source = next(iter(component_names_in_file), None)
            source_key = all_components.get(source, module_key) if source else module_key
            result.edges.append(
                EdgeEntity(rel_type="CALLS_API", source_key=source_key, target_key=route_key)
            )

        for api_path in set(FETCH_RE.findall(content) + FETCH_TEMPLATE_RE.findall(content)):
            api_path = _normalize_api_path(api_path)
            if api_path in seen_paths:
                continue
            seen_paths.add(api_path)
            lower_path = api_path.lower()
            if any(verb in lower_path for verb in ("upload", "create", "send", "chat", "blast", "delete", "update")):
                method = "POST"
            else:
                method = "GET"
            route_key = f"APIRoute:{method}:{api_path}"
            result.nodes.append(
                NodeEntity(
                    label="APIRoute",
                    key=route_key,
                    properties={"path": api_path, "method": method, "file_path": path, "language": "http"},
                )
            )
            source = next(iter(component_names_in_file), None)
            source_key = all_components.get(source, module_key) if source else module_key
            result.edges.append(
                EdgeEntity(rel_type="CALLS_API", source_key=source_key, target_key=route_key)
            )

        for method, api_path in AXIOS_RE.findall(content) + AXIOS_TEMPLATE_RE.findall(content):
            api_path = _normalize_api_path(api_path)
            route_key = f"APIRoute:{method.upper()}:{api_path}"
            result.nodes.append(
                NodeEntity(
                    label="APIRoute",
                    key=route_key,
                    properties={"path": api_path, "method": method.upper(), "file_path": path, "language": "http"},
                )
            )
            source = next(iter(component_names_in_file), None)
            source_key = all_components.get(source, module_key) if source else module_key
            result.edges.append(
                EdgeEntity(rel_type="CALLS_API", source_key=source_key, target_key=route_key)
            )

    return result
