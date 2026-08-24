import { Project } from "../lib/api";

interface Props {
  projects: Project[];
  activeId: string | null;
  onSelect: (id: string | null) => void;
  onRefresh: () => void;
}

const statusColor: Record<string, string> = {
  active: "bg-green-900/60 text-green-300",
  "on-hold": "bg-yellow-900/60 text-yellow-300",
  completed: "bg-gray-700 text-gray-300",
};

export function ProjectDashboard({ projects, activeId, onSelect, onRefresh }: Props) {
  return (
    <aside className="w-80 shrink-0 h-full bg-gradient-to-b from-jarvis-panel/80 to-jarvis-panel/40 border-r border-jarvis-cyan/30 flex flex-col backdrop-blur-sm">
      <div className="p-5 flex items-center justify-between border-b border-jarvis-cyan/30">
        <h2 className="text-jarvis-cyan font-bold tracking-[0.15em] text-sm">PROGETTI</h2>
        <button
          onClick={onRefresh}
          title="Ri-scansiona le cartelle"
          className="text-jarvis-cyan/70 hover:text-jarvis-cyan transition-colors text-lg hover:rotate-180 transition-transform duration-500"
        >
          ⟳
        </button>
      </div>

      <button
        onClick={() => onSelect(null)}
        className={`px-5 py-4 text-left text-sm border-b border-jarvis-cyan/10 transition-all ${
          activeId === null
            ? "bg-jarvis-cyan/20 text-jarvis-cyan border-l-4 border-l-jarvis-cyan"
            : "text-jarvis-cyan/70 hover:bg-jarvis-cyan/5"
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="text-base">★</span>
          <span className="font-medium">Tutti i progetti</span>
        </div>
        <div className="text-xs text-jarvis-cyan/50 mt-1">Vista cross-project</div>
      </button>

      <div className="flex-1 overflow-y-auto">
        {projects.length === 0 && (
          <p className="p-4 text-xs text-jarvis-cyan/50">
            Nessun progetto. Imposta PROJECTS_ROOT nel file .env e premi ⟳.
          </p>
        )}
        {projects.map((p) => (
          <button
            key={p.id}
            onClick={() => onSelect(p.id)}
            className={`w-full text-left p-5 border-b border-jarvis-cyan/10 transition-all ${
              activeId === p.id
                ? "bg-jarvis-cyan/20 border-l-4 border-l-jarvis-cyan shadow-lg shadow-jarvis-cyan/10"
                : "hover:bg-jarvis-cyan/5 border-l-4 border-l-transparent"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className={`font-semibold ${activeId === p.id ? "text-jarvis-cyan" : "text-jarvis-cyan/90"}`}>
                {p.name}
              </span>
              <span className={`text-[10px] px-2 py-1 rounded font-medium ${statusColor[p.status] ?? ""}`}>
                {p.status}
              </span>
            </div>
            <div className="flex gap-4 text-xs">
              <div className="flex items-center gap-1">
                <span className="text-jarvis-cyan/40">📄</span>
                <span className="text-jarvis-cyan/60">{p.doc_count}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-jarvis-cyan/40">✓</span>
                <span className="text-jarvis-cyan/60">{p.todo_count}</span>
              </div>
              {p.priority_count > 0 && (
                <div className="flex items-center gap-1">
                  <span className="text-red-400">!</span>
                  <span className="text-red-400 font-semibold">{p.priority_count}</span>
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}
