import { useState } from "react";
import { X, GitBranch, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { pushToGithub } from "../../lib/api";

export default function GitHubPush({ onClose, defaultRepoUrl = "", defaultMessage = "" }) {
  const [repoUrl, setRepoUrl] = useState(defaultRepoUrl);
  const [token, setToken] = useState("");
  const [commitMessage, setCommitMessage] = useState(
    defaultMessage || "Deep Agent code update"
  );
  const [branch, setBranch] = useState("deep-agent-update");
  const [status, setStatus] = useState("idle"); // idle | pushing | success | error
  const [result, setResult] = useState(null);

  const handlePush = async () => {
    if (!repoUrl || !token || !commitMessage) return;
    setStatus("pushing");
    setResult(null);
    try {
      const data = await pushToGithub(repoUrl, commitMessage, branch, token);
      setStatus("success");
      setResult(data);
    } catch (err) {
      setStatus("error");
      setResult({ message: err.message || "Push failed" });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="relative w-[90vw] max-w-lg rounded-2xl border border-white/[0.08] bg-[#0a0e17] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Push to GitHub</h2>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Form */}
        <div className="px-5 py-4 space-y-4">
          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground font-medium mb-1.5 block">
              Repository URL
            </label>
            <Input
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/user/repo"
            />
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground font-medium mb-1.5 block">
              GitHub Personal Access Token
            </label>
            <Input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ghp_xxxxxxxxxxxx"
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              Token needs repo write permissions. Never shared or stored.
            </p>
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground font-medium mb-1.5 block">
              Commit Message
            </label>
            <Input
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              placeholder="Describe the changes..."
            />
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground font-medium mb-1.5 block">
              Branch Name
            </label>
            <Input
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="deep-agent-update"
            />
          </div>

          {/* Status messages */}
          {status === "success" && result && (
            <div className="flex items-start gap-2 rounded-lg border border-green-500/20 bg-green-500/5 p-3">
              <CheckCircle className="h-4 w-4 text-green-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-green-400">Push successful</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {result.message || `Pushed to branch '${branch}'`}
                </p>
              </div>
            </div>
          )}

          {status === "error" && result && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-red-400">Push failed</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{result.message}</p>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-white/[0.06]">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="glow"
            size="sm"
            onClick={handlePush}
            disabled={status === "pushing" || !repoUrl || !token}
            className="gap-1.5"
          >
            {status === "pushing" ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                Pushing...
              </>
            ) : (
              <>
                <GitBranch className="h-3 w-3" />
                Push
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
