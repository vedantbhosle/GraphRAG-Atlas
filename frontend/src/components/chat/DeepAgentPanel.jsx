import {
  CheckCircle,
  FileCode,
  GitBranch,
  Download,
  Eye,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useState } from "react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { ScrollArea } from "../ui/scroll-area";
import { downloadCodebase } from "../../lib/api";

export default function DeepAgentPanel({
  plan,
  modifiedFiles,
  summary,
  onViewFile,
  onPushGithub,
}) {
  const [expanded, setExpanded] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await downloadCodebase();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "updated_codebase.zip";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // silently fail
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mt-3 rounded-xl border border-white/[0.08] bg-white/[0.02] overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/[0.02] transition cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/10">
            <GitBranch className="h-3.5 w-3.5 text-primary" />
          </div>
          <span className="text-xs font-semibold text-foreground">
            Deep Agent Update
          </span>
          <Badge variant="success" className="text-[9px]">
            {modifiedFiles.length} file{modifiedFiles.length !== 1 ? "s" : ""} modified
          </Badge>
        </div>
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        )}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-4">
          {/* Summary */}
          {summary && (
            <p className="text-xs text-muted-foreground leading-relaxed">
              {summary}
            </p>
          )}

          {/* Plan steps */}
          {plan && plan.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-2 font-medium">
                Execution Plan
              </p>
              <div className="space-y-1.5">
                {plan.map((step, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 rounded-lg border border-white/[0.04] bg-white/[0.02] px-3 py-2"
                  >
                    <CheckCircle className="h-3.5 w-3.5 text-green-400 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-foreground">
                        {step.description}
                      </p>
                      {step.file_path && (
                        <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                          {step.file_path}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={step.action === "create" ? "success" : step.action === "delete" ? "warning" : "secondary"}
                      className="text-[9px] shrink-0"
                    >
                      {step.action}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Modified files */}
          {modifiedFiles.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-2 font-medium">
                Modified Files
              </p>
              <ScrollArea className="max-h-[200px]">
                <div className="space-y-1">
                  {modifiedFiles.map((file) => (
                    <button
                      key={file}
                      onClick={() => onViewFile?.(file)}
                      className="flex w-full items-center gap-2 rounded-lg border border-white/[0.04] bg-white/[0.02] px-3 py-2 text-left transition hover:bg-white/[0.05] cursor-pointer"
                    >
                      <FileCode className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="text-[11px] font-mono text-foreground truncate flex-1">
                        {file}
                      </span>
                      <Eye className="h-3 w-3 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 pt-1">
            <Button
              variant="glow"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={onPushGithub}
            >
              <GitBranch className="h-3 w-3" />
              Push to GitHub
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={handleDownload}
              disabled={downloading}
            >
              <Download className="h-3 w-3" />
              {downloading ? "Downloading..." : "Download ZIP"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
