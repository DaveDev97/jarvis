import { useEffect, useRef, useState } from "react";
import { api, QueryResponse } from "../lib/api";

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
}

export function ChatPanel({ projectId, pendingVoice, onConsumeVoice }: Props) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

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
      const res: QueryResponse = await api.query(q, projectId);
      setMessages((m) => [
        ...m,
        { role: "jarvis", text: res.answer, model: res.model, sources: res.sources },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "jarvis", text: "Errore nel contattare il backend. È avviato?" },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-jarvis-cyan/40 text-sm">
            Chiedi ad esempio: <em>"Fammi un overview dello stato e delle attività
            pending tra tutti i progetti"</em>.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-lg px-4 py-2 text-sm whitespace-pre-wrap ${
              m.role === "user"
                ? "ml-auto bg-jarvis-cyan/20 text-jarvis-cyan"
                : "bg-jarvis-panel border border-jarvis-cyan/20"
            }`}
          >
            {m.text}
            {m.role === "jarvis" && (m.model || m.sources?.length) && (
              <div className="mt-2 text-[10px] text-jarvis-cyan/40">
                {m.model && <span>engine: {m.model}</span>}
                {m.sources?.length ? <span> · fonti: {m.sources.join(", ")}</span> : null}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="text-jarvis-cyan/50 text-sm">JARVIS sta pensando…</div>}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="p-3 border-t border-jarvis-cyan/20 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Scrivi un aggiornamento o una domanda…"
          className="flex-1 bg-jarvis-bg border border-jarvis-cyan/30 rounded px-3 py-2 text-sm outline-none focus:border-jarvis-cyan"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded bg-jarvis-cyan text-black text-sm font-medium disabled:opacity-50"
        >
          Invia
        </button>
      </form>
    </div>
  );
}
