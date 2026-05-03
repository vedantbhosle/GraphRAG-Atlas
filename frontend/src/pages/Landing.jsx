import { Link } from "react-router-dom";
import { ArrowRight, Box, Zap, GitCommitHorizontal, UploadCloud } from "lucide-react";
import { motion } from "framer-motion";

// Import existing visual components in compact mode
import GraphFocus from "../components/graph/GraphFocus";
import FlowchartView from "../components/flowchart/FlowchartView";

export default function Landing() {
  const fadeIn = {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.5 }
  };

  return (
    <div className="flex flex-col w-full min-h-screen">
      {/* ─── HERO SECTION ─── */}
      <section className="relative flex flex-col items-center justify-center min-h-[90vh] px-6 py-20 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/20 rounded-full blur-[120px] opacity-50 pointer-events-none" />
        <div className="absolute top-1/4 -left-1/4 w-[600px] h-[600px] bg-accent/20 rounded-full blur-[100px] opacity-30 pointer-events-none" />
        <div className="absolute bottom-1/4 -right-1/4 w-[600px] h-[600px] bg-purple-500/20 rounded-full blur-[100px] opacity-30 pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 max-w-4xl text-center space-y-8"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-white/5 backdrop-blur-md mb-6">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span className="text-sm font-medium text-slate-300">NeuraWebCrafters-GenAI</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-balance">
            Understand Your Codebase Like <br className="hidden md:block" />
            <span className="glow-text">Never Before</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground text-balance max-w-2xl mx-auto leading-relaxed">
            Turn thousands of files and scattered dependencies into an interactive, visual architecture map. AI-powered blast radius analysis, dynamic 3D knowledge graphs, and codebase insights in your browser.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6">
            <Link
              to="/upload"
              className="group relative inline-flex items-center justify-center gap-2 px-8 py-4 bg-primary text-primary-foreground font-semibold rounded-xl overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-[0_0_40px_-10px_rgba(56,189,248,0.5)]"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              <UploadCloud className="w-5 h-5 relative z-10" />
              <span className="relative z-10">Upload Project</span>
              <ArrowRight className="w-4 h-4 relative z-10 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/5 border border-white/10 text-foreground font-semibold rounded-xl hover:bg-white/10 transition-all"
            >
              View Demo Dashboard
            </Link>
          </div>
        </motion.div>
      </section>

      {/* ─── WHAT WE DO SECTION ─── */}
      <section className="py-24 px-6 md:px-12 bg-black/40 border-y border-white/[0.04]">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-3xl md:text-4xl font-bold">How Data Helps Developers</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              We extract semantic context and structural metadata from your codebase, rendering complex systems into easily digestible visual components.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <motion.div {...fadeIn} className="dark-glass p-8 space-y-4 hover:border-primary/50 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center text-primary mb-6">
                <Box className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold">3D Architecture Mapping</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Visualize components, functions, modules, and API layers in an interactive 3D space. See exactly how every piece of your system fits together visually.
              </p>
            </motion.div>

            <motion.div {...fadeIn} transition={{ delay: 0.1, duration: 0.5 }} className="dark-glass p-8 space-y-4 hover:border-accent/50 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center text-accent mb-6">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold">Blast Radius Analysis</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Before you make a PR, know exactly what you'll break. Identify downstream dependencies, affected routes, and touched modules when modifying a specific file.
              </p>
            </motion.div>

            <motion.div {...fadeIn} transition={{ delay: 0.2, duration: 0.5 }} className="dark-glass p-8 space-y-4 hover:border-purple-400/50 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-400 mb-6">
                <GitCommitHorizontal className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold">Cross-Language Parsing</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Whether you use Python FastAPI, Express Node, React, or Go, our abstract syntax tree (AST) parsers seamlessly stitch frontend and backend together.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── SHOWCASE: 3D GRAPH ─── */}
      <section className="py-24 px-6 md:px-12 relative overflow-hidden">
        <div className="absolute -left-1/4 top-1/2 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div {...fadeIn} className="order-2 lg:order-1 h-[500px] w-full dark-glass-solid p-2">
            <GraphFocus compact={true} />
          </motion.div>
          
          <motion.div {...fadeIn} className="order-1 lg:order-2 space-y-6 lg:pl-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/20 bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
              Explore Topology
            </div>
            <h2 className="text-3xl md:text-5xl font-bold leading-tight">Interactive 3D Knowledge Graph</h2>
            <p className="text-lg text-slate-400 leading-relaxed">
              Navigate your codebase in three dimensions. The Knowledge Graph maps out every class, component, and database table, allowing you to visually trace execution paths and discover tightly coupled modules that are hard to see in a standard IDE directory tree.
            </p>
            <ul className="space-y-3 pt-4 text-slate-300">
              <li className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-primary" />
                Zoom, pan, and rotate through thousands of nodes smoothly.
              </li>
              <li className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-primary" />
                Search and filter to find specific endpoints or components instantly.
              </li>
              <li className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-primary" />
                View node properties and direct code files without leaving the view.
              </li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* ─── SHOWCASE: FLOWCHART ─── */}
      <section className="py-24 px-6 md:px-12 bg-black/40 border-t border-white/[0.04] relative overflow-hidden">
         <div className="absolute right-0 top-1/4 w-[400px] h-[400px] bg-accent/10 rounded-full blur-[100px] pointer-events-none" />
         
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div {...fadeIn} className="space-y-6 lg:pr-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-accent/20 bg-accent/10 text-accent text-xs font-semibold uppercase tracking-wider">
              Understand Architecture
            </div>
            <h2 className="text-3xl md:text-5xl font-bold leading-tight">Tiered Dependency Flowcharts</h2>
            <p className="text-lg text-slate-400 leading-relaxed">
              See the direct path from the user interface all the way down to the database. The Flowchart organizes your architecture into a logical left-to-right flow: Frontend Components → API Routes → Backend Modules → ORM / Database layer.
            </p>
            <ul className="space-y-3 pt-4 text-slate-300">
              <li className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-accent" />
                Instantly understand your app's high-level system architecture.
              </li>
              <li className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-accent" />
                Identify bottlenecks and over-complicated data flows visually.
              </li>
              <li className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-accent" />
                Highlights affected downstream paths during change analysis.
              </li>
            </ul>
          </motion.div>

          <motion.div {...fadeIn} className="h-[500px] w-full dark-glass-solid p-2">
            <FlowchartView compact={true} />
          </motion.div>
        </div>
      </section>

      {/* ─── CTA SECTION ─── */}
      <section className="py-32 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-8 dark-glass p-12 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-purple-500/10" />
          
          <h2 className="text-4xl md:text-5xl font-bold relative z-10">Ready to map your architecture?</h2>
          <p className="text-xl text-slate-400 relative z-10 max-w-2xl mx-auto">
            Stop guessing your dependencies. Upload a zip or trace a GitHub repo and get your visual mapping in seconds.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8 relative z-10">
            <Link
              to="/upload"
              className="inline-flex items-center justify-center px-8 py-4 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-lg hover:shadow-primary/25"
            >
              Start Analyzing Now
            </Link>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="py-8 px-6 border-t border-white/[0.04] text-center text-slate-500 text-sm">
        <p>© {new Date().getFullYear()} NeuraWebCrafters. Crafted with passion.</p>
      </footer>
    </div>
  );
}
