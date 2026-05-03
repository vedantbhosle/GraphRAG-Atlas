import { useState } from "react";
import { motion } from "framer-motion";
import UploadDropzone from "../components/UploadDropzone";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { uploadZip, uploadGithub } from "../lib/api";
import { FileCode, GitBranch, Scan } from "lucide-react";

const steps = [
  {
    icon: FileCode,
    title: "Upload",
    desc: "Drop a zip with frontend, backend, and SQL files.",
  },
  {
    icon: Scan,
    title: "Parse",
    desc: "We extract routes, components, data models, and calls.",
  },
  {
    icon: GitBranch,
    title: "Explore",
    desc: "Open the 3D graph or chat with the dependency map.",
  },
];

export default function Upload() {
  const [status, setStatus] = useState("");
  const [result, setResult] = useState(null);

  const handleUpload = async (file) => {
    setStatus("Uploading and extracting...");
    setResult(null);
    try {
      const data = await uploadZip(file);
      setResult(data);
      setStatus("Graph ready — jump into 3D or chat.");
    } catch {
      setStatus("Upload failed. Check backend and try again.");
    }
  };

  const handleGithubUpload = async (url) => {
    setStatus("Cloning and extracting from GitHub...");
    setResult(null);
    try {
      const data = await uploadGithub(url);
      setResult(data);
      setStatus("Graph ready — jump into 3D or chat.");
    } catch {
      setStatus("Upload failed. Check backend and try again.");
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <UploadDropzone onUpload={handleUpload} onUploadGithub={handleGithubUpload} status={status} />
      </motion.section>

      {/* Pipeline steps */}
      <section className="grid gap-3 md:grid-cols-3">
        {steps.map((step, i) => {
          const Icon = step.icon;
          return (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 + i * 0.05 }}
            >
              <Card className="h-full">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <CardTitle>
                        {i + 1}. {step.title}
                      </CardTitle>
                      <CardDescription>{step.desc}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </motion.div>
          );
        })}
      </section>

      {/* Results */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Extraction complete</CardTitle>
              <CardDescription>
                Summary of extracted entities
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-white/[0.04] bg-white/[0.02] p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                  Nodes
                </p>
                <p className="text-2xl font-semibold text-foreground mt-1">
                  {result.total_nodes}
                </p>
              </div>
              <div className="rounded-lg border border-white/[0.04] bg-white/[0.02] p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                  Edges
                </p>
                <p className="text-2xl font-semibold text-foreground mt-1">
                  {result.total_edges}
                </p>
              </div>
              <div className="rounded-lg border border-white/[0.04] bg-white/[0.02] p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                  Files
                </p>
                <p className="text-2xl font-semibold text-foreground mt-1">
                  {result.files_processed}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
