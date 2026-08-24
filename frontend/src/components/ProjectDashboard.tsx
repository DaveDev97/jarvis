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
    <aside className="w-72 shrink-0 h-full bg-jarvis-panel/60 border-r border-jarvis-cyan/20 flex flex-col">
      <div className="p-4 flex items-center justify-between border-b border-jarvis-cyan/20">
        <h2 className="text-jarvis-cyan font-semibold tracking-wide">PROGETTI</h2>
        <button
          onClick={onRefresh}
          title="Ri-scansiona le cartelle"
          className="text-jarvis-cyan/70 hover:text-jarvis-cyan text-sm"
        >
          ⟳
        </button>
      </div>

      <button
        onClick={() => onSelect(null)}
        className={`px-4 py-3 text-left text-sm border-b border-jarvis-cyan/10 ${
          activeId === null ? "bg-jarvis-cyan/10 text-jarvis-cyan" : "text-jarvis-cyan/70"
        }`}
      >
        ★ Tutti i progetti (cross-project)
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
            className={`w-full text-left p-4 border-b border-jarvis-cyan/10 hover:bg-jarvis-cyan/5 ${
              activeId === p.id ? "bg-jarvis-cyan/10" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-jarvis-cyan">{p.name}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded ${statusColor[p.status] ?? ""}`}>
                {p.status}
              </span>
            </div>
            <div className="mt-2 flex gap-3 text-xs text-jarvis-cyan/60">
              <span>{p.doc_count} doc</span>
              <span>{p.todo_count} TODO</span>
              {p.priority_count > 0 && (
                <span className="text-red-400">{p.priority_count} prio</span>
              )}
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}
