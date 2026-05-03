import { BrowserRouter, Route, Routes } from "react-router-dom";
import { UpdateProvider } from "./lib/UpdateContext";
import AppShell from "./components/layout/AppShell";
import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Upload";
import Graph from "./pages/Graph";
import Flowchart from "./pages/Flowchart";
import Chat from "./pages/Chat";
import BlastRadius from "./pages/BlastRadius";
import Landing from "./pages/Landing";

export default function App() {
  return (
    <BrowserRouter>
      <UpdateProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="/graph" element={<Graph />} />
            <Route path="/flowchart" element={<Flowchart />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/blast-radius" element={<BlastRadius />} />
          </Routes>
        </AppShell>
      </UpdateProvider>
    </BrowserRouter>
  );
}
