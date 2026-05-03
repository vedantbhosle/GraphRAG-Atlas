import { motion } from "framer-motion";
import ChatPanel from "../components/chat/ChatPanel";

export default function Chat() {
  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="mb-1">
          <h2 className="text-lg font-semibold text-foreground">
            GraphRAG Chat
          </h2>
          <p className="text-xs text-muted-foreground">
            Ask about routes, components, ORM models, and dependencies.
          </p>
        </div>
      </motion.div>

      <ChatPanel />
    </div>
  );
}
