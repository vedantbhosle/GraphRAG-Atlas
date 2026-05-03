from typing import Dict, List, Optional


class CodebaseStore:
    """In-memory store for uploaded codebase files.

    Keeps both the original snapshot (at upload time) and current state
    so the deep agent can read, modify, create, and delete files while
    tracking what changed.
    """

    def __init__(self):
        self._files: Dict[str, str] = {}
        self._original: Dict[str, str] = {}
        self._github_url: str = ""

    # ── Loading ──────────────────────────────────────────────────────
    def load(self, file_map: Dict[str, str], github_url: str = ""):
        self._files = dict(file_map)
        self._original = dict(file_map)
        self._github_url = github_url

    @property
    def github_url(self) -> str:
        return self._github_url

    @property
    def is_loaded(self) -> bool:
        return len(self._files) > 0

    # ── Single-file operations ───────────────────────────────────────
    def get_file(self, path: str) -> Optional[str]:
        return self._files.get(path)

    def update_file(self, path: str, content: str):
        self._files[path] = content

    def create_file(self, path: str, content: str):
        self._files[path] = content

    def delete_file(self, path: str):
        self._files.pop(path, None)

    # ── Bulk accessors ───────────────────────────────────────────────
    def get_all_files(self) -> Dict[str, str]:
        return dict(self._files)

    def get_original_file(self, path: str) -> Optional[str]:
        return self._original.get(path)

    def get_modified_files(self) -> Dict[str, str]:
        """Return only files that differ from the original snapshot."""
        modified: Dict[str, str] = {}
        for path, content in self._files.items():
            original = self._original.get(path)
            if original is None or original != content:
                modified[path] = content
        return modified

    def get_modified_paths(self) -> List[str]:
        return list(self.get_modified_files().keys())

    def get_new_file_paths(self) -> List[str]:
        """Paths that exist now but did not exist at upload time."""
        return [p for p in self._files if p not in self._original]

    def get_deleted_paths(self) -> List[str]:
        """Paths that existed at upload but have been removed."""
        return [p for p in self._original if p not in self._files]

    def list_paths(self) -> List[str]:
        return sorted(self._files.keys())

    # ── Language detection helper ────────────────────────────────────
    @staticmethod
    def detect_language(path: str) -> str:
        ext_map = {
            ".py": "python",
            ".js": "javascript",
            ".jsx": "jsx",
            ".ts": "typescript",
            ".tsx": "tsx",
            ".sql": "sql",
            ".json": "json",
            ".md": "markdown",
            ".html": "html",
            ".css": "css",
        }
        for ext, lang in ext_map.items():
            if path.endswith(ext):
                return lang
        return "text"

    # ── Reset ────────────────────────────────────────────────────────
    def reset(self):
        self._files.clear()
        self._original.clear()
        self._github_url = ""
