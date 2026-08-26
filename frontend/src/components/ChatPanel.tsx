import { useEffect, useRef, useState } from "react";
import { api, QueryResponse, ProposeEditResponse } from "../lib/api";
import { DiffModal } from "./DiffModal";
import { useTTS } from "../hooks/useTTS";

interface Msg {
  role: "user" | "jarvis";
  text: string;
  model?: string;
  sources?: string[];
}

interface Props {
  projectId: string | null;
  pendingVoice: string | null;
  onConsumeVoice: () => void;
  ttsEnabled: boolean;
}

export function ChatPanel({ projectId, pendingVoice, onConsumeVoice, ttsEnabled }: Props) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingEdit, setPendingEdit] = useState<ProposeEditResponse | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const { speak, speaking } = useTTS({ enabled: ttsEnabled });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Quando arriva una trascrizione vocale, la invio automaticamente.
  useEffect(() => {
    if (pendingVoice) {
      send(pendingVoice);
      onConsumeVoice();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingVoice]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setBusy(true);
    try {
      const res: any = await api.query(q, projectId);
      const jarvisMsg: Msg = {
        role: "jarvis" as const,
        text: res.answer,
        model: res.model,
        sources: res.sources,
      };
      setMessages((m) => [...m, jarvisMsg]);

      // Leggi la risposta ad alta voce se TTS attivo
      if (ttsEnabled && res.answer) {
        speak(res.answer);
      }

      // Se l'LLM ha proposto un'azione, la gestiamo
      if (res.action) {
        await handleAction(res.action);
      }
    } catch {
      setMessages((m) => [
        ...m,
        { role: "jarvis", text: "Errore nel contattare il backend. È avviato?" },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function handleAction(action: any) {
    if (action.action === "propose_edit") {
      // Proponi modifica MD con diff
      try {
        const proposal = await api.proposeEdit(
          action.project_id,
          action.file,
          action.proposed_content,
          action.summary
        );
        setPendingEdit(proposal);
      } catch (error) {
        setMessages((m) => [
          ...m,
          { role: "jarvis", text: `❌ Errore nel preparare la modifica: ${error}` },
        ]);
      }
    } else if (action.action === "generate_document") {
      // Genera documento (PPT, DOCX, ...)
      try {
        setMessages((m) => [
          ...m,
          { role: "jarvis", text: `🔄 Generazione ${action.doc_type.toUpperCase()} in corso...` },
        ]);
        const result = await fetch("/api/documents/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action),
        }).then((r) => r.json());

        if (result.success) {
          setMessages((m) => [
            ...m,
            {
              role: "jarvis",
              text: `✅ Documento creato: **${result.filename}**\nPercorso: ${result.path}`,
            },
          ]);
        }
      } catch (error) {
        setMessages((m) => [
          ...m,
          { role: "jarvis", text: `❌ Errore nella generazione del documento: ${error}` },
        ]);
      }
    } else if (action.action === "draft_text") {
      // Mostra draft email/testo
      const draft = `**${action.subject || "Draft"}**\n\n${action.body}`;
      setMessages((m) => [...m, { role: "jarvis", text: `📧 Bozza:\n\n${draft}` }]);
    }
  }

  async function handleApproveEdit(projectId: string, file: string, proposed: string) {
    try {
      const result = await api.applyEdit(projectId, file, proposed);
      setMessages((m) => [
        ...m,
        {
          role: "jarvis",
          text: `✅ ${result.message}${
            result.commit_sha ? ` (commit ${result.commit_sha})` : ""
          }`,
        },
      ]);
      setPendingEdit(null);
    } catch (error) {
      setMessages((m) => [
        ...m,
        { role: "jarvis", text: `❌ Errore nell'applicare la modifica: ${error}` },
      ]);
    }
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-jarvis-bg to-jarvis-panel/20">
      {pendingEdit && (
        <DiffModal
          projectId={pendingEdit.project_id}
          file={pendingEdit.file}
          diff={pendingEdit.diff}
          summary={pendingEdit.summary}
          proposed={pendingEdit.proposed}
          onApprove={handleApproveEdit}
          onReject={() => setPendingEdit(null)}
        />
      )}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-center mt-12 space-y-3">
            <p className="text-jarvis-cyan/60 text-sm">
              💬 Chiedi qualcosa, ad esempio:
            </p>
            <div className="space-y-2 text-jarvis-cyan/40 text-xs">
              <p className="italic">"Fammi un overview di tutti i progetti"</p>
              <p className="italic">"Quali sono le priorità oggi?"</p>
              <p className="italic">"Aggiorna il progetto Acme con la decisione del meeting"</p>
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-5 py-3 text-sm shadow-lg ${
                m.role === "user"
                  ? "bg-gradient-to-br from-jarvis-cyan/30 to-jarvis-cyan/20 text-jarvis-cyan border border-jarvis-cyan/40"
                  : "bg-jarvis-panel/80 border border-jarvis-cyan/30 text-jarvis-cyan/90 backdrop-blur-sm"
              }`}
            >
              <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>
              {m.role === "jarvis" && (m.model || m.sources?.length) && (
                <div className="mt-3 pt-3 border-t border-jarvis-cyan/10 text-[10px] text-jarvis-cyan/40 space-y-1">
                  {m.model && (
                    <div className="flex items-center gap-2">
                      <span>⚙️</span>
                      <span>{m.model}</span>
                    </div>
                  )}
                  {m.sources?.length ? (
                    <div className="flex items-start gap-2">
                      <span>📚</span>
                      <span className="flex-1">{m.sources.join(", ")}</span>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="bg-jarvis-panel/60 border border-jarvis-cyan/20 rounded-2xl px-5 py-3 flex items-center gap-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-jarvis-cyan rounded-full animate-pulse" />
                <span className="w-2 h-2 bg-jarvis-cyan rounded-full animate-pulse delay-75" />
                <span className="w-2 h-2 bg-jarvis-cyan rounded-full animate-pulse delay-150" />
              </div>
              <span className="text-jarvis-cyan/70 text-sm">JARVIS sta pensando...</span>
            </div>
          </div>
        )}
        {speaking && !busy && (
          <div className="flex justify-start">
            <div className="bg-jarvis-cyan/10 border border-jarvis-cyan/30 rounded-2xl px-5 py-3 flex items-center gap-3">
              <span className="text-lg animate-pulse">🔊</span>
              <span className="text-jarvis-cyan/80 text-sm">JARVIS sta parlando...</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="p-4 border-t border-jarvis-cyan/30 bg-jarvis-panel/40 backdrop-blur-sm"
      >
        <div className="flex gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Scrivi un aggiornamento o una domanda…"
            className="flex-1 bg-jarvis-bg/80 border border-jarvis-cyan/40 rounded-xl px-4 py-3 text-sm outline-none focus:border-jarvis-cyan focus:ring-2 focus:ring-jarvis-cyan/20 transition-all placeholder:text-jarvis-cyan/30"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-jarvis-cyan to-jarvis-dim text-black text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-jarvis-cyan/30 transition-all"
          >
            Invia
          </button>
        </div>
      </form>
    </div>
  );
}
