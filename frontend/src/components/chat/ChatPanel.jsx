import { useRef, useState } from "react";
import { Send, Sparkles, Bot, User } from "lucide-react";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import { ScrollArea } from "../ui/scroll-area";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { sendChat } from "../../lib/api";
import { useUpdateContext } from "../../lib/UpdateContext";
import DeepAgentPanel from "./DeepAgentPanel";
import CodeViewer from "./CodeViewer";
import GitHubPush from "./GitHubPush";

function EvidenceCard({ evidence }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
      <div className="flex items-center gap-2 mb-1.5">
        <Badge variant="secondary" className="text-[10px]">
          {evidence.type}
        </Badge>
      </div>
      <p className="text-xs font-medium text-foreground">{evidence.title}</p>
      <p className="text-[11px] text-muted-foreground mt-0.5">
        {evidence.detail}
      </p>
    </div>
  );
}

export default function ChatPanel() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Ask me about API callers, dependencies, or blast radius. Try: 'What components call /api/users?' or 'Add a health check endpoint'",
      evidence: [],
    },
  ]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("idle");
  const [codeViewerPath, setCodeViewerPath] = useState(null);
  const [showGithubPush, setShowGithubPush] = useState(false);
  const [githubContext, setGithubContext] = useState({});
  const sessionIdRef = useRef(
    `session-${Math.random().toString(36).slice(2, 8)}`,
  );
  const scrollRef = useRef(null);
  const { setUpdateHighlights } = useUpdateContext();

  const handleSend = async () => {
    if (!input.trim()) return;
    const question = input.trim();
    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setInput("");
    setStatus("loading");
    try {
      const response = await sendChat(question, sessionIdRef.current);

      if (response.type === "code_update") {
        // Deep Agent code update response
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: response.answer || response.summary,
            evidence: response.evidence || [],
            codeUpdate: {
              plan: response.plan || [],
              modifiedFiles: response.modified_files || [],
              updatedNodeKeys: response.updated_node_keys || [],
              affectedNodeKeys: response.affected_node_keys || [],
              summary: response.summary || "",
            },
          },
        ]);
        // Update global highlight state
        setUpdateHighlights(
          response.updated_node_keys || [],
          response.affected_node_keys || [],
          response.modified_files || [],
        );
      } else {
        // General RAG response
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: response.answer,
            evidence: response.evidence || [],
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "The backend is unreachable. Start the FastAPI server and try again.",
          evidence: [],
        },
      ]);
    } finally {
      setStatus("idle");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleViewFile = (filePath) => {
    setCodeViewerPath(filePath);
  };

  const handlePushGithub = () => {
    const lastUpdate = [...messages].reverse().find((m) => m.codeUpdate);
    setGithubContext({
      summary: lastUpdate?.codeUpdate?.summary || "",
    });
    setShowGithubPush(true);
  };

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        {/* Chat area */}
        <Card>
          <CardContent className="p-4">
            <ScrollArea ref={scrollRef} className="h-[500px] pr-3">
              <div className="space-y-3">
                {messages.map((message, index) => (
                  <div key={`${message.role}-${index}`}>
                    <div
                      className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}
                    >
                      {message.role === "assistant" && (
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 shrink-0 mt-0.5">
                          <Bot className="h-3.5 w-3.5 text-primary" />
                        </div>
                      )}
                      <div
                        className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm ${
                          message.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "border border-white/[0.06] bg-white/[0.03]"
                        }`}
                      >
                        <p className="whitespace-pre-line leading-relaxed">
                          {message.content}
                        </p>
                      </div>
                      {message.role === "user" && (
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/20 shrink-0 mt-0.5">
                          <User className="h-3.5 w-3.5 text-primary" />
                        </div>
                      )}
                    </div>

                    {/* Deep Agent Panel for code updates */}
                    {message.codeUpdate && (
                      <div className="ml-10">
                        <DeepAgentPanel
                          plan={message.codeUpdate.plan}
                          modifiedFiles={message.codeUpdate.modifiedFiles}
                          summary={message.codeUpdate.summary}
                          onViewFile={handleViewFile}
                          onPushGithub={handlePushGithub}
                        />
                      </div>
                    )}
                  </div>
                ))}
                {status === "loading" && (
                  <div className="flex gap-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                      <Bot className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2.5">
                      <div className="flex gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-pulse" />
                        <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-pulse [animation-delay:0.15s]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-pulse [animation-delay:0.3s]" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="mt-4 flex items-end gap-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about routes, tables, or request code changes..."
                className="min-h-[80px] flex-1"
              />
              <Button
                onClick={handleSend}
                variant="glow"
                size="icon"
                disabled={status === "loading"}
                className="h-10 w-10 shrink-0"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Evidence sidebar */}
        <div className="space-y-3">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-foreground mb-1">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Evidence stream
              </div>
              <p className="text-[11px] text-muted-foreground">
                Nodes and edges referenced in responses are highlighted here.
              </p>
            </CardContent>
          </Card>

          <ScrollArea className="h-[340px]">
            <div className="space-y-2">
              {messages
                .filter((m) => m.evidence?.length)
                .slice(-1)
                .flatMap((m) => m.evidence)
                .map((evidence, i) => (
                  <EvidenceCard
                    key={`${evidence.title}-${i}`}
                    evidence={evidence}
                  />
                ))}
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Code Viewer Modal */}
      {codeViewerPath && (
        <CodeViewer
          filePath={codeViewerPath}
          onClose={() => setCodeViewerPath(null)}
        />
      )}

      {/* GitHub Push Modal */}
      {showGithubPush && (
        <GitHubPush
          onClose={() => setShowGithubPush(false)}
          defaultMessage={githubContext.summary}
        />
      )}
    </>
  );
}
