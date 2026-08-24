import { useEffect, useState } from "react";
import { api, ProjectDetail as ProjectDetailType } from "../lib/api";

interface Props {
  projectId: string;
  onClose: () => void;
}

export function ProjectDetail({ projectId, onClose }: Props) {
  const [detail, setDetail] = useState<ProjectDetailType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getProject(projectId)
      .then(setDetail)
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [projectId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-jarvis-cyan/60 animate-pulse">Caricamento...</div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="p-6 text-jarvis-cyan/40">
        Errore nel caricamento del progetto.
      </div>
    );
  }

  const openTodos = detail.todos.filter((t) => !t.done);
  const doneTodos = detail.todos.filter((t) => t.done);

  return (
    <div className="h-full flex flex-col bg-jarvis-bg">
      {/* Header */}
      <div className="p-6 border-b border-jarvis-cyan/20 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-light text-jarvis-cyan tracking-wide">
            {detail.name}
          </h2>
          <p className="text-sm text-jarvis-cyan/50 mt-1">{detail.path}</p>
        </div>
        <button
          onClick={onClose}
          className="text-jarvis-cyan/60 hover:text-jarvis-cyan text-2xl leading-none"
          title="Torna alla vista progetti"
        >
          ×
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-jarvis-panel/40 border border-jarvis-cyan/20 rounded-lg p-4">
            <div className="text-3xl font-bold text-jarvis-cyan">{detail.doc_count}</div>
            <div className="text-xs text-jarvis-cyan/60 mt-1">Documenti</div>
          </div>
          <div className="bg-jarvis-panel/40 border border-jarvis-cyan/20 rounded-lg p-4">
            <div className="text-3xl font-bold text-jarvis-cyan">{openTodos.length}</div>
            <div className="text-xs text-jarvis-cyan/60 mt-1">TODO aperti</div>
          </div>
          <div className="bg-jarvis-panel/40 border border-jarvis-cyan/20 rounded-lg p-4">
            <div className="text-3xl font-bold text-red-400">{detail.priority_count}</div>
            <div className="text-xs text-jarvis-cyan/60 mt-1">Alta priorità</div>
          </div>
        </div>

        {/* Files */}
        <div>
          <h3 className="text-jarvis-cyan font-semibold mb-3 flex items-center gap-2">
            <span className="text-lg">📄</span> Documenti ({detail.files.length})
          </h3>
          <div className="space-y-1">
            {detail.files.map((f) => (
              <div
                key={f}
                className="text-sm text-jarvis-cyan/70 bg-jarvis-panel/20 px-3 py-2 rounded border border-jarvis-cyan/10"
              >
                {f}
              </div>
            ))}
          </div>
        </div>

        {/* TODOs aperti */}
        {openTodos.length > 0 && (
          <div>
            <h3 className="text-jarvis-cyan font-semibold mb-3 flex items-center gap-2">
              <span className="text-lg">✓</span> TODO aperti ({openTodos.length})
            </h3>
            <div className="space-y-2">
              {openTodos.map((t, i) => (
                <div
                  key={i}
                  className={`p-3 rounded border ${
                    t.priority === "high"
                      ? "border-red-500/40 bg-red-900/10"
                      : "border-jarvis-cyan/20 bg-jarvis-panel/20"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className={`text-xs px-2 py-0.5 rounded mt-0.5 ${
                        t.priority === "high"
                          ? "bg-red-900/60 text-red-300"
                          : t.priority === "low"
                          ? "bg-gray-700 text-gray-400"
                          : "bg-jarvis-cyan/20 text-jarvis-cyan/80"
                      }`}
                    >
                      {t.priority}
                    </span>
                    <div className="flex-1">
                      <p className="text-sm text-jarvis-cyan">{t.text}</p>
                      <p className="text-xs text-jarvis-cyan/40 mt-1">
                        {t.source_file}:{t.line}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TODOs completati */}
        {doneTodos.length > 0 && (
          <div>
            <h3 className="text-jarvis-cyan/60 font-semibold mb-3 flex items-center gap-2">
              <span className="text-lg">✓</span> Completati ({doneTodos.length})
            </h3>
            <div className="space-y-1">
              {doneTodos.map((t, i) => (
                <div
                  key={i}
                  className="p-2 text-sm text-jarvis-cyan/40 line-through bg-jarvis-panel/10 rounded"
                >
                  {t.text}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
