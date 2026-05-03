import io
import os
import subprocess
import tempfile
import zipfile
from typing import Dict

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from services.codebase_store import CodebaseStore

router = APIRouter(prefix="/api/files", tags=["files"])


class GitHubPushRequest(BaseModel):
    repo_url: str
    commit_message: str = "Deep Agent code update"
    branch: str = "deep-agent-update"


def _get_store(request: Request) -> CodebaseStore:
    return request.app.state.codebase_store


# ── GET /api/files/list ──────────────────────────────────────────
@router.get("/list")
def list_files(store: CodebaseStore = Depends(_get_store)):
    if not store.is_loaded:
        raise HTTPException(status_code=404, detail="No codebase loaded. Upload a project first.")
    return {"files": store.list_paths()}


# ── GET /api/files/modified ──────────────────────────────────────
@router.get("/modified")
def get_modified_files(store: CodebaseStore = Depends(_get_store)):
    if not store.is_loaded:
        raise HTTPException(status_code=404, detail="No codebase loaded.")
    modified = store.get_modified_files()
    result = []
    for path, content in modified.items():
        original = store.get_original_file(path) or ""
        result.append({
            "path": path,
            "language": CodebaseStore.detect_language(path),
            "content": content,
            "original_content": original,
            "is_new": path in store.get_new_file_paths(),
        })
    return {"modified_files": result, "deleted_files": store.get_deleted_paths()}


# ── GET /api/files/content/{path} ────────────────────────────────
@router.get("/content/{file_path:path}")
def get_file_content(file_path: str, store: CodebaseStore = Depends(_get_store)):
    if not store.is_loaded:
        raise HTTPException(status_code=404, detail="No codebase loaded.")
    content = store.get_file(file_path)
    if content is None:
        raise HTTPException(status_code=404, detail=f"File not found: {file_path}")
    return {
        "path": file_path,
        "content": content,
        "language": CodebaseStore.detect_language(file_path),
    }


# ── GET /api/files/download ─────────────────────────────────────
@router.get("/download")
def download_codebase(store: CodebaseStore = Depends(_get_store)):
    if not store.is_loaded:
        raise HTTPException(status_code=404, detail="No codebase loaded.")

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for path, content in store.get_all_files().items():
            zf.writestr(path, content)
    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/zip",
        headers={"Content-Disposition": "attachment; filename=updated_codebase.zip"},
    )


# ── POST /api/files/push-github ──────────────────────────────────
@router.post("/push-github")
async def push_to_github(
    payload: GitHubPushRequest,
    store: CodebaseStore = Depends(_get_store),
    x_github_token: str = Header(default=""),
):
    if not store.is_loaded:
        raise HTTPException(status_code=404, detail="No codebase loaded.")
    if not x_github_token:
        raise HTTPException(status_code=401, detail="GitHub token required. Pass via X-GitHub-Token header.")

    modified = store.get_modified_files()
    deleted = store.get_deleted_paths()
    if not modified and not deleted:
        raise HTTPException(status_code=400, detail="No changes to push.")

    repo_url = payload.repo_url.rstrip("/")
    # Inject token into URL for auth
    if repo_url.startswith("https://github.com/"):
        auth_url = repo_url.replace("https://github.com/", f"https://{x_github_token}@github.com/")
    elif repo_url.startswith("https://"):
        auth_url = repo_url.replace("https://", f"https://{x_github_token}@")
    else:
        raise HTTPException(status_code=400, detail="Provide an HTTPS GitHub URL.")

    with tempfile.TemporaryDirectory() as tmpdir:
        try:
            # Clone
            subprocess.run(
                ["git", "clone", "--depth", "1", auth_url, tmpdir + "/repo"],
                check=True, capture_output=True, text=True, timeout=60,
            )
            repo_dir = os.path.join(tmpdir, "repo")

            # Create branch
            subprocess.run(
                ["git", "checkout", "-b", payload.branch],
                cwd=repo_dir, check=True, capture_output=True, text=True,
            )

            # Apply modifications
            for path, content in modified.items():
                full_path = os.path.join(repo_dir, path)
                os.makedirs(os.path.dirname(full_path), exist_ok=True)
                with open(full_path, "w", encoding="utf-8") as f:
                    f.write(content)

            # Apply deletions
            for path in deleted:
                full_path = os.path.join(repo_dir, path)
                if os.path.exists(full_path):
                    os.remove(full_path)

            # Stage, commit, push
            subprocess.run(["git", "add", "-A"], cwd=repo_dir, check=True, capture_output=True)
            subprocess.run(
                ["git", "commit", "-m", payload.commit_message],
                cwd=repo_dir, check=True, capture_output=True, text=True,
            )
            push_result = subprocess.run(
                ["git", "push", "-u", "origin", payload.branch],
                cwd=repo_dir, check=True, capture_output=True, text=True, timeout=60,
            )

            return {
                "status": "success",
                "branch": payload.branch,
                "message": f"Pushed {len(modified)} modified and {len(deleted)} deleted files to branch '{payload.branch}'.",
                "details": push_result.stderr or push_result.stdout,
            }

        except subprocess.CalledProcessError as exc:
            raise HTTPException(
                status_code=500,
                detail=f"Git operation failed: {exc.stderr or exc.stdout or str(exc)}",
            )
        except subprocess.TimeoutExpired:
            raise HTTPException(status_code=504, detail="Git operation timed out.")
