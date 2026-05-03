const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8010";
const API_PREFIX = `${API_BASE}/api`;

async function handleJson(response) {
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with ${response.status}`);
  }
  return response.json();
}

export async function fetchGraph() {
  const response = await fetch(`${API_PREFIX}/graph`);
  return handleJson(response);
}

export async function uploadZip(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${API_PREFIX}/upload`, {
    method: "POST",
    body: formData,
  });
  return handleJson(response);
}

export async function uploadGithub(url) {
  const response = await fetch(`${API_PREFIX}/upload/github`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  return handleJson(response);
}

export async function sendChat(question, sessionId) {
  const response = await fetch(`${API_PREFIX}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, session_id: sessionId }),
  });
  return handleJson(response);
}

export async function fetchBlastRadius(entityName, hops) {
  const response = await fetch(`${API_PREFIX}/blast-radius`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ entity_name: entityName, hops }),
  });
  return handleJson(response);
}

export async function fetchFileContent(filePath) {
  const response = await fetch(`${API_PREFIX}/files/content/${encodeURIComponent(filePath)}`);
  return handleJson(response);
}

export async function fetchModifiedFiles() {
  const response = await fetch(`${API_PREFIX}/files/modified`);
  return handleJson(response);
}

export async function fetchFileList() {
  const response = await fetch(`${API_PREFIX}/files/list`);
  return handleJson(response);
}

export async function downloadCodebase() {
  const response = await fetch(`${API_PREFIX}/files/download`);
  if (!response.ok) throw new Error("Download failed");
  return response.blob();
}

export async function pushToGithub(repoUrl, commitMessage, branch, token) {
  const response = await fetch(`${API_PREFIX}/files/push-github`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-GitHub-Token": token,
    },
    body: JSON.stringify({ repo_url: repoUrl, commit_message: commitMessage, branch }),
  });
  return handleJson(response);
}
