import { useState } from "react";

interface Props {
  projectId: string;
  file: string;
  diff: string;
  summary: string;
  proposed: string;
  onApprove: (projectId: string, file: string, proposed: string) => Promise<void>;
  onReject: () => void;
}

export function DiffModal({
  projectId,
  file,
  diff,
  summary,
  proposed,
  onApprove,
  onReject,
}: Props) {
  const [applying, setApplying] = useState(false);

  async function handleApprove() {
    setApplying(true);
    try {
      await onApprove(projectId, file, proposed);
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-6">
      <div className="bg-jarvis-panel border-2 border-jarvis-cyan/40 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl shadow-jarvis-cyan/20">
        {/* Header */}
        <div className="p-6 border-b border-jarvis-cyan/30">
          <h2 className="text-2xl font-bold text-jarvis-cyan mb-2">
            Revisione modifica proposta
          </h2>
          <p className="text-sm text-jarvis-cyan/70">
            <span className="font-semibold">{projectId}</span> / {file}
          </p>
          {summary && (
            <div className="mt-3 p-3 bg-jarvis-cyan/10 border border-jarvis-cyan/30 rounded-lg">
              <p className="text-sm text-jarvis-cyan/90 italic">"{summary}"</p>
            </div>
          )}
        </div>

        {/* Diff */}
        <div className="flex-1 overflow-auto p-6">
          <pre className="text-xs font-mono bg-jarvis-bg/60 p-4 rounded-lg border border-jarvis-cyan/20 overflow-x-auto whitespace-pre">
            {diff.split("\n").map((line, i) => {
              let color = "text-jarvis-cyan/60";
              if (line.startsWith("+")) color = "text-green-400";
              else if (line.startsWith("-")) color = "text-red-400";
              else if (line.startsWith("@@")) color = "text-blue-400 font-semibold";

              return (
                <div key={i} className={color}>
                  {line}
                </div>
              );
            })}
          </pre>
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-jarvis-cyan/30 flex gap-4 justify-end">
          <button
            onClick={onReject}
            disabled={applying}
            className="px-6 py-3 rounded-xl bg-gray-700 hover:bg-gray-600 text-white font-semibold disabled:opacity-50 transition-all"
          >
            Rifiuta
          </button>
          <button
            onClick={handleApprove}
            disabled={applying}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white font-semibold disabled:opacity-50 transition-all shadow-lg shadow-green-500/30"
          >
            {applying ? "Applicando..." : "Approva e Applica"}
          </button>
        </div>
      </div>
    </div>
  );
}
