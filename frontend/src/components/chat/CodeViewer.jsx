import { useState, useCallback } from "react";
import { X, Copy, Check, FileText, ArrowLeftRight } from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { ScrollArea } from "../ui/scroll-area";
import { fetchFileContent } from "../../lib/api";

export default function CodeViewer({ filePath, onClose, originalContent }) {
  const [content, setContent] = useState(null);
  const [language, setLanguage] = useState("text");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showDiff, setShowDiff] = useState(false);

  const loadFile = useCallback(async () => {
    if (!filePath) return;
    setLoading(true);
    try {
      const data = await fetchFileContent(filePath);
      setContent(data.content);
      setLanguage(data.language || "text");
    } catch {
      setContent("// Failed to load file content");
    } finally {
      setLoading(false);
    }
  }, [filePath]);

  // Load on mount
  useState(() => {
    loadFile();
  });

  const handleCopy = () => {
    if (content) {
      navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const renderLineNumbers = (text) => {
    const lines = text.split("\n");
    return lines.map((_, i) => (
      <div key={i} className="text-right pr-3 text-slate-600 select-none leading-6">
        {i + 1}
      </div>
    ));
  };

  const renderDiff = () => {
    if (!originalContent || !content) return null;
    const origLines = originalContent.split("\n");
    const newLines = content.split("\n");
    const maxLen = Math.max(origLines.length, newLines.length);

    return (
      <div className="font-mono text-xs">
        {Array.from({ length: maxLen }, (_, i) => {
          const origLine = origLines[i] || "";
          const newLine = newLines[i] || "";
          const isDiff = origLine !== newLine;
          const isAdded = i >= origLines.length;
          const isRemoved = i >= newLines.length;

          return (
            <div key={i}>
              {isDiff && !isAdded && (
                <div className="flex bg-red-500/10 border-l-2 border-red-500">
                  <span className="w-12 text-right pr-3 text-red-400/60 select-none shrink-0 leading-6">
                    {i + 1}
                  </span>
                  <span className="text-red-300 leading-6 whitespace-pre-wrap break-all">
                    - {origLine}
                  </span>
                </div>
              )}
              {isDiff && !isRemoved && (
                <div className="flex bg-green-500/10 border-l-2 border-green-500">
                  <span className="w-12 text-right pr-3 text-green-400/60 select-none shrink-0 leading-6">
                    {i + 1}
                  </span>
                  <span className="text-green-300 leading-6 whitespace-pre-wrap break-all">
                    + {newLine}
                  </span>
                </div>
              )}
              {!isDiff && (
                <div className="flex">
                  <span className="w-12 text-right pr-3 text-slate-600 select-none shrink-0 leading-6">
                    {i + 1}
                  </span>
                  <span className="text-slate-300 leading-6 whitespace-pre-wrap break-all">
                    {newLine}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  if (!filePath) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="relative w-[90vw] max-w-4xl h-[80vh] rounded-2xl border border-white/[0.08] bg-[#0a0e17] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="h-4 w-4 text-primary shrink-0" />
            <span className="text-sm font-mono text-foreground truncate">{filePath}</span>
            <Badge variant="secondary" className="text-[10px] shrink-0">
              {language}
            </Badge>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {originalContent && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDiff(!showDiff)}
                className="gap-1.5 text-xs"
              >
                <ArrowLeftRight className="h-3 w-3" />
                {showDiff ? "Code" : "Diff"}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleCopy} className="gap-1.5 text-xs">
              {copied ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Code Content */}
        <ScrollArea className="flex-1">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <p className="text-sm text-muted-foreground">Loading file...</p>
            </div>
          ) : showDiff && originalContent ? (
            <div className="p-4">{renderDiff()}</div>
          ) : content ? (
            <div className="flex p-4">
              <div className="shrink-0 font-mono text-xs">{renderLineNumbers(content)}</div>
              <pre className="flex-1 font-mono text-xs text-slate-300 overflow-x-auto">
                <code className="leading-6 whitespace-pre-wrap break-all">{content}</code>
              </pre>
            </div>
          ) : (
            <div className="flex items-center justify-center h-40">
              <p className="text-sm text-muted-foreground">No content available</p>
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
}
