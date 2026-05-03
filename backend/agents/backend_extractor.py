import re
from typing import Dict, List, Set, Tuple
from .schemas import EdgeEntity, ExtractionResult, NodeEntity


# ── Noise filter: only skip truly useless files ──
SKIP_FILES = {
    "setup.py", "setup.cfg", "pyproject.toml",
    "conftest.py", "pytest.ini", "tox.ini", "mypy.ini",
    "alembic.ini", "Pipfile", "Pipfile.lock",
    "requirements.txt", "requirements-dev.txt",
    "Dockerfile", "docker-compose.yml", "docker-compose.yaml",
    "Makefile", "Procfile",
    ".flake8", ".isort.cfg",
}

SKIP_EXTS = {".pyc", ".pyo", ".lock", ".log", ".txt", ".md", ".rst", ".cfg", ".ini", ".toml"}
SKIP_DIRS = {"__pycache__", ".git", "venv", ".venv", "env", ".env", "migrations", "alembic/versions", "node_modules", "__tests__", "tests"}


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
    if basename.startswith("test_") or ".test." in basename or ".spec." in basename:
        return True
    return False


# ── Regex patterns ──
DEF_RE = re.compile(r"(?:async\s+)?def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)")
ROUTE_HANDLER_RE = re.compile(
    r"@(app|router)\.(get|post|put|delete|patch)\(\s*[\"'](.+?)[\"'][^)]*\)"
    r"\s*(?:\n\s*@[^\n]+)*\n\s*(?:async\s+)?def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)",
    re.MULTILINE,
)
ORM_RE = re.compile(r"class\s+([A-Z][A-Za-z0-9_]*)\(.*?(?:Base|Model|db\.Model|DeclarativeBase).*?\):")
TABLE_NAME_RE = re.compile(r"__tablename__\s*=\s*[\"']([a-zA-Z0-9_]+)[\"']")
COLUMN_RE = re.compile(r"(\w+)\s*=\s*(?:Column|db\.Column|mapped_column)\(\s*([^)]+)\)")
RELATIONSHIP_RE = re.compile(r"(\w+)\s*=\s*(?:relationship|db\.relationship)\(\s*[\"']([A-Za-z0-9_]+)[\"']")
CREATE_TABLE_RE = re.compile(r"CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_]+)\s*\((.*?)\);", re.IGNORECASE | re.DOTALL)
PYTHON_IMPORT_FROM_RE = re.compile(r"^from\s+(\S+)\s+import\s+(.+)$", re.MULTILINE)
FUNC_BODY_RE = re.compile(
    r"(?:async\s+)?def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\([^)]*\)[^:]*:(.*?)(?=\n(?:async\s+)?def\s|\nclass\s|\Z)",
    re.DOTALL,
)
FN_CALL_IN_BODY_RE = re.compile(r"\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(")
DECORATOR_RE = re.compile(r"^\s*@(\w+(?:\.\w+)*)", re.MULTILINE)
DEPENDS_RE = re.compile(r"Depends\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\)")
RETURN_TYPE_RE = re.compile(r"def\s+\w+\s*\([^)]*\)\s*->\s*([^:]+):")
PYDANTIC_MODEL_RE = re.compile(r"class\s+([A-Z][A-Za-z0-9_]*)\(.*?(?:BaseModel|BaseSchema).*?\):")
PYDANTIC_FIELD_RE = re.compile(r"(\w+)\s*:\s*([A-Za-z\[\], |_0-9]+)")
DOCSTRING_RE = re.compile(r'"""(.*?)"""', re.DOTALL)
COMMENT_SUMMARY_RE = re.compile(r'#\s*(.+)')


def _extract_per_class_tables(content: str) -> Dict[str, str]:
    result = {}
    class_starts = [(m.start(), m.group(1)) for m in re.finditer(r"class\s+([A-Z][A-Za-z0-9_]*)\(", content)]
    for i, (start, class_name) in enumerate(class_starts):
        end = class_starts[i + 1][0] if i + 1 < len(class_starts) else len(content)
        body = content[start:end]
        table_match = TABLE_NAME_RE.search(body)
        if table_match:
            result[class_name] = table_match.group(1)
    return result


def _extract_orm_columns(content: str, class_name: str) -> List[Dict]:
    """Extract columns for a specific ORM class body."""
    columns = []
    class_starts = [(m.start(), m.group(1)) for m in re.finditer(r"class\s+([A-Z][A-Za-z0-9_]*)\(", content)]
    for i, (start, name) in enumerate(class_starts):
        if name != class_name:
            continue
        end = class_starts[i + 1][0] if i + 1 < len(class_starts) else len(content)
        body = content[start:end]
        for col_match in COLUMN_RE.finditer(body):
            col_name = col_match.group(1)
            col_type = col_match.group(2).split(",")[0].strip().strip("()")
            columns.append({"name": col_name, "type": col_type})
    return columns[:15]


def _extract_orm_relationships(content: str, class_name: str) -> List[Dict]:
    """Extract relationships for a specific ORM class body."""
    rels = []
    class_starts = [(m.start(), m.group(1)) for m in re.finditer(r"class\s+([A-Z][A-Za-z0-9_]*)\(", content)]
    for i, (start, name) in enumerate(class_starts):
        if name != class_name:
            continue
        end = class_starts[i + 1][0] if i + 1 < len(class_starts) else len(content)
        body = content[start:end]
        for rel_match in RELATIONSHIP_RE.finditer(body):
            attr_name = rel_match.group(1)
            target_model = rel_match.group(2)
            rels.append({"attr": attr_name, "target": target_model})
    return rels[:10]


def _count_lines(content: str) -> int:
    return content.count("\n") + 1


def _extract_function_decorators(content: str, fn_name: str) -> List[str]:
    """Find decorators immediately above a function definition."""
    pattern = re.compile(
        r"((?:^\s*@\w+(?:\.\w+)*(?:\([^)]*\))?\s*\n)+)\s*(?:async\s+)?def\s+" + re.escape(fn_name) + r"\s*\(",
        re.MULTILINE,
    )
    match = pattern.search(content)
    if not match:
        return []
    dec_block = match.group(1)
    return [m.group(1) for m in DECORATOR_RE.finditer(dec_block)][:5]


def _extract_return_type(content: str, fn_name: str) -> str:
    pattern = re.compile(rf"def\s+{re.escape(fn_name)}\s*\([^)]*\)\s*->\s*([^:]+):")
    match = pattern.search(content)
    return match.group(1).strip() if match else ""


def _extract_docstring(content: str, fn_name: str) -> str:
    pattern = re.compile(
        rf"def\s+{re.escape(fn_name)}\s*\([^)]*\)[^:]*:\s*\n\s*\"\"\"(.*?)\"\"\"",
        re.DOTALL,
    )
    match = pattern.search(content)
    if match:
        doc = match.group(1).strip()
        # First line only
        return doc.split("\n")[0].strip()[:100]
    return ""


def extract_backend_entities(file_map: Dict[str, str]) -> ExtractionResult:
    result = ExtractionResult()

    all_orm_classes: Dict[str, str] = {}
    all_functions: Dict[str, str] = {}
    all_pydantic: Dict[str, str] = {}

    for path, content in file_map.items():
        if _should_skip(path):
            continue
        is_python = path.endswith(".py")
        is_sql = path.endswith(".sql")
        if not (is_python or is_sql):
            continue

        line_count = _count_lines(content)
        module_key = f"Module:{path}"
        language = "python" if is_python else "sql"

        result.nodes.append(
            NodeEntity(
                label="Module",
                key=module_key,
                properties={
                    "name": path.split("/")[-1],
                    "file_path": path,
                    "language": language,
                    "line_count": line_count,
                },
            )
        )

        if is_python:
            # ── Route handlers (before generic functions, to mark handlers) ──
            handler_set: Set[str] = set()
            handler_info: Dict[str, Tuple[str, str, str]] = {}  # fn_name -> (method, route, params)
            for _, method, route, handler_name, params in ROUTE_HANDLER_RE.findall(content):
                handler_set.add(handler_name)
                handler_info[handler_name] = (method.upper(), route, params)

            # ── Functions ──
            for match in DEF_RE.finditer(content):
                fn_name = match.group(1)
                params_str = match.group(2)
                if fn_name.startswith("__") and fn_name.endswith("__"):
                    continue

                fn_key = f"Function:{path}:{fn_name}"
                is_handler = fn_name in handler_set
                decorators = _extract_function_decorators(content, fn_name)
                return_type = _extract_return_type(content, fn_name)
                docstring = _extract_docstring(content, fn_name)

                # Parse parameters
                params = []
                for p in params_str.split(","):
                    p = p.strip()
                    if p and p != "self" and p != "cls":
                        param_name = p.split(":")[0].split("=")[0].strip()
                        if param_name:
                            params.append(param_name)

                # Detect dependencies (FastAPI Depends)
                dependencies = DEPENDS_RE.findall(params_str)

                result.nodes.append(
                    NodeEntity(
                        label="Function",
                        key=fn_key,
                        properties={
                            "name": fn_name,
                            "file_path": path,
                            "language": "python",
                            "is_handler": is_handler,
                            "is_async": "async" in content[max(0, match.start()-10):match.start()+6],
                            "parameters": params[:8],
                            "return_type": return_type,
                            "decorators": decorators,
                            "docstring": docstring,
                            "dependencies": dependencies[:5],
                        },
                    )
                )
                result.edges.append(EdgeEntity(rel_type="DEFINES", source_key=module_key, target_key=fn_key))
                if fn_name not in all_functions:
                    all_functions[fn_name] = fn_key

                # Dependency edges (FastAPI Depends)
                for dep in dependencies:
                    dep_key = f"Function:{path}:{dep}"
                    result.edges.append(EdgeEntity(rel_type="DEPENDS_ON", source_key=fn_key, target_key=dep_key))

            # ── API Routes ──
            for _, method, route, handler_name, params in ROUTE_HANDLER_RE.findall(content):
                route_key = f"APIRoute:{method.upper()}:{route}"
                fn_key = f"Function:{path}:{handler_name}"
                return_type = _extract_return_type(content, handler_name)
                docstring = _extract_docstring(content, handler_name)

                result.nodes.append(
                    NodeEntity(
                        label="APIRoute",
                        key=route_key,
                        properties={
                            "path": route,
                            "method": method.upper(),
                            "file_path": path,
                            "language": "python",
                            "handler": handler_name,
                            "response_type": return_type,
                            "description": docstring,
                        },
                    )
                )
                result.edges.append(EdgeEntity(rel_type="HANDLES_ROUTE", source_key=route_key, target_key=fn_key))
                result.edges.append(EdgeEntity(rel_type="DEFINED_IN", source_key=route_key, target_key=module_key))

            # ── Pydantic / Schema models ──
            for model_name in PYDANTIC_MODEL_RE.findall(content):
                schema_key = f"Function:{path}:{model_name}"
                # Extract fields
                class_starts = [(m.start(), m.group(1)) for m in re.finditer(r"class\s+([A-Z][A-Za-z0-9_]*)\(", content)]
                fields = []
                for i, (start, name) in enumerate(class_starts):
                    if name != model_name:
                        continue
                    end = class_starts[i + 1][0] if i + 1 < len(class_starts) else len(content)
                    body = content[start:end]
                    for field_match in PYDANTIC_FIELD_RE.finditer(body):
                        field_name = field_match.group(1)
                        field_type = field_match.group(2).strip()
                        if field_name not in ("class", "def", "return", "self", "model_config"):
                            fields.append(f"{field_name}: {field_type}")

                result.nodes.append(
                    NodeEntity(
                        label="Function",
                        key=schema_key,
                        properties={
                            "name": model_name,
                            "file_path": path,
                            "language": "python",
                            "type": "schema",
                            "fields": fields[:12],
                        },
                    )
                )
                result.edges.append(EdgeEntity(rel_type="DEFINES", source_key=module_key, target_key=schema_key))
                all_pydantic[model_name] = schema_key

            # ── ORM models ──
            class_to_table = _extract_per_class_tables(content)
            for model in ORM_RE.findall(content):
                model_key = f"ORMModel:{model}"
                all_orm_classes[model] = model_key
                table_name = class_to_table.get(model, "")
                columns = _extract_orm_columns(content, model)
                relationships = _extract_orm_relationships(content, model)

                result.nodes.append(
                    NodeEntity(
                        label="ORMModel",
                        key=model_key,
                        properties={
                            "name": model,
                            "file_path": path,
                            "language": "python",
                            "table_name": table_name,
                            "columns": [f"{c['name']}: {c['type']}" for c in columns],
                            "relationships": [f"{r['attr']} -> {r['target']}" for r in relationships],
                        },
                    )
                )
                result.edges.append(EdgeEntity(rel_type="DEFINES", source_key=module_key, target_key=model_key))

                if table_name:
                    table_key = f"DBTable:{table_name}"
                    result.nodes.append(NodeEntity(
                        label="DBTable", key=table_key,
                        properties={"name": table_name, "schema": "public", "file_path": path, "column_count": len(columns)},
                    ))
                    result.edges.append(EdgeEntity(rel_type="MAPS_TO_TABLE", source_key=model_key, target_key=table_key))

                # ORM relationship edges
                for rel in relationships:
                    target_model = rel["target"]
                    if target_model in all_orm_classes:
                        result.edges.append(
                            EdgeEntity(rel_type="HAS_RELATIONSHIP", source_key=model_key, target_key=all_orm_classes[target_model])
                        )

            # ── Python imports ──
            for from_module, imports in PYTHON_IMPORT_FROM_RE.findall(content):
                if from_module.startswith("."):
                    imported_names = [n.strip().split(" as ")[0].strip() for n in imports.split(",")]
                    for imp_name in imported_names:
                        if imp_name in all_orm_classes:
                            result.edges.append(EdgeEntity(rel_type="IMPORTS", source_key=module_key, target_key=f"ORMModel:{imp_name}"))
                        if imp_name in all_pydantic:
                            result.edges.append(EdgeEntity(rel_type="IMPORTS", source_key=module_key, target_key=all_pydantic[imp_name]))

        if is_sql:
            for table, body in CREATE_TABLE_RE.findall(content):
                table_key = f"DBTable:{table}"
                columns = [line.strip() for line in body.split(",") if line.strip()]
                valid_cols = []
                for col in columns:
                    parts = col.split()
                    if len(parts) < 2:
                        continue
                    col_name = parts[0].strip('"').strip("'")
                    if col_name.upper() in ("PRIMARY", "FOREIGN", "UNIQUE", "CHECK", "CONSTRAINT", "INDEX", "KEY"):
                        continue
                    col_type = parts[1]
                    valid_cols.append(f"{col_name}: {col_type}")
                    col_key = f"DBColumn:{table}:{col_name}"
                    result.nodes.append(
                        NodeEntity(
                            label="DBColumn",
                            key=col_key,
                            properties={
                                "name": col_name,
                                "table_name": table,
                                "data_type": col_type,
                                "is_primary_key": "PRIMARY KEY" in col.upper(),
                            },
                        )
                    )
                    result.edges.append(EdgeEntity(rel_type="HAS_COLUMN", source_key=table_key, target_key=col_key))

                result.nodes.append(NodeEntity(
                    label="DBTable", key=table_key,
                    properties={"name": table, "schema": "public", "file_path": path, "columns": valid_cols, "column_count": len(valid_cols)},
                ))

    # ── Second pass: function body scanning ──
    for path, content in file_map.items():
        if _should_skip(path) or not path.endswith(".py"):
            continue

        for func_match in FUNC_BODY_RE.finditer(content):
            fn_name = func_match.group(1)
            if fn_name.startswith("__") and fn_name.endswith("__"):
                continue
            fn_body = func_match.group(2)
            fn_key = f"Function:{path}:{fn_name}"

            for orm_name, orm_key in all_orm_classes.items():
                if re.search(rf"\b{re.escape(orm_name)}\b", fn_body):
                    result.edges.append(
                        EdgeEntity(rel_type="QUERIES_MODEL", source_key=fn_key, target_key=orm_key)
                    )

            called_names = set(FN_CALL_IN_BODY_RE.findall(fn_body))
            for called in called_names:
                if called == fn_name:
                    continue
                if called in all_functions and all_functions[called] != fn_key:
                    result.edges.append(
                        EdgeEntity(rel_type="CALLS", source_key=fn_key, target_key=all_functions[called])
                    )

            # Pydantic schema usage in function bodies
            for schema_name, schema_key in all_pydantic.items():
                if re.search(rf"\b{re.escape(schema_name)}\b", fn_body):
                    result.edges.append(
                        EdgeEntity(rel_type="USES_SCHEMA", source_key=fn_key, target_key=schema_key)
                    )

    return result
