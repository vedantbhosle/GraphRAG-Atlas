import io
import zipfile
import os
import subprocess
import tempfile
import asyncio
from typing import Dict
from fastapi import UploadFile


TEXT_EXTENSIONS = (".py", ".sql", ".js", ".jsx", ".ts", ".tsx", ".json", ".md")


async def read_zip_to_text_map(file: UploadFile) -> Dict[str, str]:
    payload = await file.read()
    zf = zipfile.ZipFile(io.BytesIO(payload))

    file_map: Dict[str, str] = {}
    for name in zf.namelist():
        if name.endswith("/") or not name.endswith(TEXT_EXTENSIONS):
            continue
        with zf.open(name) as member:
            raw = member.read()
            try:
                file_map[name] = raw.decode("utf-8")
            except UnicodeDecodeError:
                file_map[name] = raw.decode("latin-1", errors="ignore")
    return file_map


async def read_github_to_text_map(url: str) -> Dict[str, str]:
    def _clone_and_read():
        file_map: Dict[str, str] = {}
        with tempfile.TemporaryDirectory() as tmpdir:
            try:
                subprocess.run(
                    ["git", "clone", "--depth", "1", url, tmpdir],
                    check=True,
                    capture_output=True,
                    text=True
                )
            except subprocess.CalledProcessError as e:
                raise Exception(f"Failed to clone repository: {e.stderr}")
                
            for root, _, files in os.walk(tmpdir):
                if '.git' in root:
                    continue
                for file in files:
                    if not file.endswith(TEXT_EXTENSIONS):
                        continue
                    file_path = os.path.join(root, file)
                    rel_path = os.path.relpath(file_path, tmpdir)
                    # Convert Windows paths to forward slashes for consistency with zip paths
                    rel_path = rel_path.replace(os.sep, '/')
                    with open(file_path, "rb") as f:
                        raw = f.read()
                        try:
                            file_map[rel_path] = raw.decode("utf-8")
                        except UnicodeDecodeError:
                            file_map[rel_path] = raw.decode("latin-1", errors="ignore")
        return file_map

    return await asyncio.to_thread(_clone_and_read)
