import { useEffect, useState } from "react";
import { api, Project } from "./lib/api";
import { ProjectDashboard } from "./components/ProjectDashboard";
import { ProjectDetail } from "./components/ProjectDetail";
import { JarvisVoice } from "./components/JarvisVoice";
import { ChatPanel } from "./components/ChatPanel";

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [voiceText, setVoiceText] = useState<string | null>(null);
  const [engine, setEngine] = useState<{ llama_local: boolean; claude_cli: boolean } | null>(null);
  const [online, setOnline] = useState<boolean | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  async function load() {
    try {
      const p = await api.listProjects();
      setProjects(p);
      setOnline(true);
    } catch {
      setOnline(false);
    }
  }

  async function refresh() {
    try {
      setProjects(await api.refreshProjects());
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    load();
    api.engineStatus().then(setEngine).catch(() => setEngine(null));
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-jarvis-bg">
      <ProjectDashboard
        projects={projects}
        activeId={activeId}
        onSelect={setActiveId}
        onRefresh={refresh}
      />

      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-12 flex items-center justify-between px-6 border-b border-jarvis-cyan/20">
          <h1 className="tracking-[0.3em] text-jarvis-cyan font-light">J A R V I S</h1>
          <div className="flex items-center gap-4 text-[11px] text-jarvis-cyan/60">
            <span>{online === false ? "⛔ backend offline" : "● backend"}</span>
            {engine && (
              <span>
                engine: {engine.claude_cli ? "Claude Code" : engine.llama_local ? "Llama" : "fallback"}
              </span>
            )}
            <button
              onClick={() => setTtsEnabled(!ttsEnabled)}
              className={`px-3 py-1 rounded text-xs transition-all ${
                ttsEnabled
                  ? "bg-jarvis-cyan/20 text-jarvis-cyan border border-jarvis-cyan/40"
                  : "bg-gray-700 text-gray-400 border border-gray-600"
              }`}
              title={ttsEnabled ? "Disattiva sintesi vocale" : "Attiva sintesi vocale"}
            >
              🔊 {ttsEnabled ? "ON" : "OFF"}
            </button>
          </div>
        </header>

        {/* Corpo: condizionale dettaglio progetto vs voce+chat */}
        <div className="flex-1 flex min-h-0">
          {activeId ? (
            <section className="flex-1 overflow-hidden">
              <ProjectDetail projectId={activeId} onClose={() => setActiveId(null)} />
            </section>
          ) : (
            <>
              <section className="flex-1 flex items-center justify-center border-r border-jarvis-cyan/10">
                <JarvisVoice onTranscript={setVoiceText} />
              </section>
              <section className="w-[500px] flex flex-col min-h-0">
                <ChatPanel
                  projectId={activeId}
                  pendingVoice={voiceText}
                  onConsumeVoice={() => setVoiceText(null)}
                  ttsEnabled={ttsEnabled}
                />
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
