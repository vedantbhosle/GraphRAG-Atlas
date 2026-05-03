import json
import re
from typing import Any, Dict, List, Optional

from openai import OpenAI

from agents.backend_extractor import extract_backend_entities
from agents.frontend_extractor import extract_frontend_entities
from agents.graph_builder import build_graph
from services.codebase_store import CodebaseStore


class DeepAgentService:
    """Deep Agent with query classification, planning, and code execution sub-agents."""

    SYSTEM_PERSONA = (
        "You are DeepAgent, a senior software engineer AI that modifies codebases. "
        "You have full context of the project's dependency graph and source files. "
        "You produce precise, production-quality code changes. "
        "You never introduce bugs, always maintain existing conventions, and explain your reasoning."
    )

    CODE_UPDATE_KEYWORDS = [
        "add", "update", "change", "modify", "create", "delete", "remove",
        "refactor", "fix", "implement", "write", "rename", "move", "replace",
        "insert", "append", "integrate", "build", "make", "set up", "setup",
        "introduce", "extend", "enhance", "upgrade", "migrate",
    ]

    def __init__(self, groq_api_key: str = "", model_name: str = "llama-3.3-70b-versatile"):
        self.model_name = model_name
        self._client: Optional[OpenAI] = None
        if groq_api_key:
            self._client = OpenAI(api_key=groq_api_key, base_url="https://api.groq.com/openai/v1")

    # ── LLM helpers ──────────────────────────────────────────────────
    def _chat(self, messages: List[Dict[str, str]], temperature: float = 0.2, max_tokens: int = 2000) -> str:
        if not self._client:
            return ""
        try:
            completion = self._client.chat.completions.create(
                model=self.model_name,
                messages=messages,
                temperature=temperature,
                max_completion_tokens=max_tokens,
            )
            return completion.choices[0].message.content or ""
        except Exception as exc:
            return f"[LLM Error: {exc}]"

    # ── 1. Query Classifier ──────────────────────────────────────────
    def classify_query(self, question: str) -> str:
        if self._client:
            response = self._chat([
                {
                    "role": "system",
                    "content": (
                        "You are a query classifier. Determine if the user wants to MODIFY code "
                        "(add, update, delete, refactor, fix, create, or change code files) or "
                        "is asking a GENERAL question about the codebase (explain, describe, list, "
                        "what does, how does, where is, etc.). "
                        "Reply with ONLY one word: 'code_update' or 'general'. Nothing else."
                    ),
                },
                {"role": "user", "content": question},
            ], temperature=0.0, max_tokens=10)
            response = response.strip().lower().strip("'\".")
            if "code_update" in response:
                return "code_update"
            if "general" in response:
                return "general"

        # Fallback: keyword matching
        q_lower = question.lower()
        for keyword in self.CODE_UPDATE_KEYWORDS:
            pattern = r'\b' + re.escape(keyword) + r'\b'
            if re.search(pattern, q_lower):
                return "code_update"
        return "general"

    # ── 2. Planner Sub-Agent ─────────────────────────────────────────
    def _build_file_context(self, codebase: CodebaseStore, graph: Dict[str, List[Dict]], question: str) -> str:
        """Select relevant files to include as context for planning."""
        q_lower = question.lower()
        relevant_files: Dict[str, str] = {}

        # Include files mentioned in the question
        for path in codebase.list_paths():
            filename = path.split("/")[-1].lower()
            basename = filename.rsplit(".", 1)[0] if "." in filename else filename
            if filename in q_lower or basename in q_lower:
                content = codebase.get_file(path)
                if content:
                    relevant_files[path] = content

        # Include files associated with graph nodes mentioned in the question
        for node in graph.get("nodes", []):
            name = str(node.get("properties", {}).get("name", "")).lower()
            file_path = node.get("properties", {}).get("file_path", "")
            if name and name in q_lower and file_path:
                content = codebase.get_file(file_path)
                if content and file_path not in relevant_files:
                    relevant_files[file_path] = content

        # If nothing matched, include a listing of all files
        if not relevant_files:
            all_paths = codebase.list_paths()
            # Include small files (< 200 lines) up to a budget
            budget = 5
            for path in all_paths:
                content = codebase.get_file(path)
                if content and content.count("\n") < 200:
                    relevant_files[path] = content
                    budget -= 1
                    if budget <= 0:
                        break

        lines = []
        for path, content in list(relevant_files.items())[:10]:
            # Truncate very large files
            truncated = "\n".join(content.split("\n")[:300])
            lines.append(f"=== FILE: {path} ===\n{truncated}\n")
        return "\n".join(lines)

    def _graph_context_text(self, graph: Dict[str, List[Dict]], max_nodes: int = 80, max_edges: int = 120) -> str:
        nodes = graph.get("nodes", [])[:max_nodes]
        edges = graph.get("edges", [])[:max_edges]
        node_lines = []
        for node in nodes:
            props = node.get("properties", {})
            name = props.get("name") or node.get("key")
            label = node.get("label", "Entity")
            file_path = props.get("file_path", "")
            node_lines.append(f"  {label}:{name} (file={file_path})")
        edge_lines = [
            f"  {e.get('source_key')} -[{e.get('rel_type')}]-> {e.get('target_key')}"
            for e in edges
        ]
        return "GRAPH NODES:\n" + "\n".join(node_lines) + "\n\nGRAPH EDGES:\n" + "\n".join(edge_lines)

    def plan_update(self, question: str, graph: Dict[str, List[Dict]], codebase: CodebaseStore) -> Dict[str, Any]:
        graph_ctx = self._graph_context_text(graph)
        file_ctx = self._build_file_context(codebase, graph, question)
        all_paths = codebase.list_paths()

        prompt = (
            f"USER REQUEST: {question}\n\n"
            f"AVAILABLE FILES:\n" + "\n".join(f"  {p}" for p in all_paths) + "\n\n"
            f"{graph_ctx}\n\n"
            f"FILE CONTENTS:\n{file_ctx}\n\n"
            "Produce a JSON plan with this exact structure (no markdown fencing, raw JSON only):\n"
            '{"steps": [{"description": "...", "file_path": "...", "action": "modify|create|delete", '
            '"reasoning": "..."}], "summary": "..."}\n'
            "Each step should target exactly one file. Be precise about file paths."
        )

        response = self._chat([
            {"role": "system", "content": self.SYSTEM_PERSONA + " You are the PLANNER sub-agent. Produce only a JSON plan."},
            {"role": "user", "content": prompt},
        ], temperature=0.1, max_tokens=2000)

        # Parse JSON from response
        try:
            # Try to extract JSON from response (handle markdown fencing)
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                return json.loads(json_match.group())
        except json.JSONDecodeError:
            pass

        # Fallback plan
        return {
            "steps": [{"description": question, "file_path": "", "action": "modify", "reasoning": "Auto-generated"}],
            "summary": f"Attempting to: {question}",
        }

    # ── 3. Code Executor Sub-Agent ───────────────────────────────────
    def execute_step(self, step: Dict[str, Any], codebase: CodebaseStore, graph: Dict[str, List[Dict]]) -> Dict[str, Any]:
        file_path = step.get("file_path", "")
        action = step.get("action", "modify")
        description = step.get("description", "")

        current_content = codebase.get_file(file_path) or ""
        file_ctx = self._build_file_context(codebase, graph, description)

        if action == "delete":
            return {"file_path": file_path, "action": "delete", "new_content": ""}

        prompt = (
            f"TASK: {description}\n"
            f"ACTION: {action}\n"
            f"TARGET FILE: {file_path}\n\n"
        )

        if action == "modify" and current_content:
            prompt += f"CURRENT FILE CONTENT:\n```\n{current_content}\n```\n\n"
        elif action == "create":
            prompt += "This is a NEW file to create.\n\n"

        prompt += (
            f"RELATED FILES FOR CONTEXT:\n{file_ctx}\n\n"
            "Output ONLY the complete updated file content. No markdown fencing, no explanation, "
            "no triple backticks. Just the raw file content that should be written to disk."
        )

        response = self._chat([
            {
                "role": "system",
                "content": (
                    self.SYSTEM_PERSONA +
                    " You are the CODE EXECUTOR sub-agent. Output ONLY the complete file content. "
                    "No markdown code fences. No explanations. Raw code only."
                ),
            },
            {"role": "user", "content": prompt},
        ], temperature=0.1, max_tokens=4000)

        # Strip any accidental markdown fencing
        new_content = response.strip()
        if new_content.startswith("```"):
            lines = new_content.split("\n")
            # Remove first line (```lang) and last line (```)
            if lines[-1].strip() == "```":
                lines = lines[1:-1]
            else:
                lines = lines[1:]
            new_content = "\n".join(lines)

        return {"file_path": file_path, "action": action, "new_content": new_content}

    # ── 4. Orchestrator ──────────────────────────────────────────────
    def run(
        self,
        question: str,
        graph: Dict[str, List[Dict]],
        codebase: CodebaseStore,
        neo4j_service,
    ) -> Dict[str, Any]:
        # Step 1: Plan
        plan = self.plan_update(question, graph, codebase)
        steps = plan.get("steps", [])
        summary = plan.get("summary", "")

        executed_steps: List[Dict[str, Any]] = []
        modified_paths: List[str] = []

        # Step 2: Execute each step
        for step in steps:
            result = self.execute_step(step, codebase, graph)
            file_path = result.get("file_path", "")
            action = result.get("action", "modify")
            new_content = result.get("new_content", "")

            if not file_path:
                continue

            if action == "delete":
                codebase.delete_file(file_path)
            elif action in ("modify", "create"):
                if action == "create":
                    codebase.create_file(file_path, new_content)
                else:
                    codebase.update_file(file_path, new_content)

            modified_paths.append(file_path)
            executed_steps.append({
                "description": step.get("description", ""),
                "file_path": file_path,
                "action": action,
                "status": "completed",
            })

        # Step 3: Re-extract graph from the modified codebase
        file_map = codebase.get_all_files()
        frontend_result = extract_frontend_entities(file_map)
        backend_result = extract_backend_entities(file_map)
        new_graph = build_graph(frontend_result, backend_result)

        # Step 4: Compute updated node keys (nodes in modified files)
        updated_node_keys = []
        for node in new_graph.nodes:
            node_file = node.properties.get("file_path", "")
            if node_file and node_file in modified_paths:
                updated_node_keys.append(node.key)

        # Step 5: Compute affected node keys (blast radius from updated nodes)
        affected_node_keys = set()
        new_graph_dict = {
            "nodes": [n.model_dump() for n in new_graph.nodes],
            "edges": [e.model_dump() for e in new_graph.edges],
        }
        edge_list = new_graph_dict["edges"]
        for node_key in updated_node_keys:
            # 2-hop expansion
            current_set = {node_key}
            for _ in range(2):
                expanded = set(current_set)
                for edge in edge_list:
                    if edge["source_key"] in current_set or edge["target_key"] in current_set:
                        expanded.add(edge["source_key"])
                        expanded.add(edge["target_key"])
                current_set = expanded
            affected_node_keys.update(current_set)
        # Remove directly updated nodes from affected set
        affected_node_keys -= set(updated_node_keys)

        # Step 6: Re-ingest graph into Neo4j
        neo4j_service.ingest_graph(
            [n.model_dump() for n in new_graph.nodes],
            [e.model_dump() for e in new_graph.edges],
        )

        # Step 7: Build response
        return {
            "type": "code_update",
            "answer": summary or f"Completed {len(executed_steps)} code modifications.",
            "plan": executed_steps,
            "modified_files": modified_paths,
            "updated_node_keys": updated_node_keys,
            "affected_node_keys": list(affected_node_keys),
            "summary": summary or f"Modified {len(modified_paths)} file(s): {', '.join(modified_paths)}",
            "highlight_node_keys": updated_node_keys + list(affected_node_keys),
            "evidence": [
                {"type": "file", "title": f"Modified: {p}", "detail": p}
                for p in modified_paths
            ],
        }
