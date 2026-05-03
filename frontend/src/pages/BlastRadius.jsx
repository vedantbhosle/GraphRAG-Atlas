import { motion } from "framer-motion";
import BlastRadiusPanel from "../components/BlastRadiusPanel";

export default function BlastRadius() {
  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="mb-1">
          <h2 className="text-lg font-semibold text-foreground">
            Blast Radius
          </h2>
          <p className="text-xs text-muted-foreground">
            Trace downstream dependencies before making code or schema changes.
          </p>
        </div>
      </motion.div>

      <BlastRadiusPanel />
    </div>
  );
}
