import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { api } from "../lib/api";

interface Props {
  onTranscript: (text: string) => void;
}

// Onde reattive all'audio + microfono che si colora quando in ascolto.
export function JarvisVoice({ onTranscript }: Props) {
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("Premi il microfono per parlare");
  const [levels, setLevels] = useState<number[]>(new Array(48).fill(0));

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => () => cleanup(), []);

  function cleanup() {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioCtxRef.current?.close().catch(() => {});
  }

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyserRef.current = analyser;
      ctx.createMediaStreamSource(stream).connect(analyser);

      // Registrazione per la trascrizione backend (Whisper)
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = handleStop;
      recorderRef.current = rec;
      rec.start();

      setListening(true);
      setStatus("In ascolto…");
      animate();
    } catch {
      setStatus("Microfono non disponibile (permesso negato?)");
    }
  }

  function stop() {
    setListening(false);
    setStatus("Elaboro…");
    recorderRef.current?.stop();
    cancelAnimationFrame(rafRef.current);
    setLevels(new Array(48).fill(0));
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }

  async function handleStop() {
    const blob = new Blob(chunksRef.current, { type: "audio/webm" });
    try {
      const avail = await api.voiceAvailable();
      if (!avail.available) {
        setStatus("Voce non attiva: installa con -WithVoice. Usa il testo qui sotto.");
        return;
      }
      const { text } = await api.transcribe(blob);
      if (text) {
        onTranscript(text);
        setStatus(`Riconosciuto: "${text.slice(0, 60)}"`);
      } else {
        setStatus("Non ho capito, riprova.");
      }
    } catch {
      setStatus("Trascrizione non disponibile. Usa l'input testuale.");
    }
  }

  function animate() {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(data);
      const n = 48;
      const out: number[] = [];
      for (let i = 0; i < n; i++) {
        out.push(data[i % data.length] / 255);
      }
      setLevels(out);
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  }

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <div className="relative w-80 h-80">
        {/* Anelli pulsanti */}
        {[0, 1, 2].map((ring) => (
          <motion.div
            key={ring}
            className="absolute inset-0 rounded-full border border-jarvis-cyan/30"
            animate={{ scale: [1, 1.15, 1], opacity: [0.25, 0.5, 0.25] }}
            transition={{ duration: 3, repeat: Infinity, delay: ring * 0.5 }}
          />
        ))}

        {/* Onde audio radiali */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 320 320">
          {levels.map((lvl, i) => {
            const angle = (i / levels.length) * 2 * Math.PI;
            const r0 = 90;
            const r1 = r0 + lvl * 55 + (listening ? 4 : 0);
            const cx = 160;
            const cy = 160;
            return (
              <line
                key={i}
                x1={cx + Math.cos(angle) * r0}
                y1={cy + Math.sin(angle) * r0}
                x2={cx + Math.cos(angle) * r1}
                y2={cy + Math.sin(angle) * r1}
                stroke="#22d3ee"
                strokeWidth={2}
                strokeLinecap="round"
                opacity={0.35 + lvl * 0.65}
              />
            );
          })}
        </svg>

        {/* Bottone microfono */}
        <motion.button
          onClick={listening ? stop : start}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          className={`absolute inset-0 m-auto w-24 h-24 rounded-full flex items-center justify-center transition-colors ${
            listening
              ? "bg-jarvis-cyan text-black shadow-glow animate-pulse"
              : "bg-jarvis-panel text-jarvis-cyan border border-jarvis-cyan/50"
          }`}
        >
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="2" width="6" height="12" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0" />
            <line x1="12" y1="17" x2="12" y2="22" />
          </svg>
        </motion.button>
      </div>

      <p className="mt-6 text-jarvis-cyan/80 font-mono text-sm h-5">{status}</p>
    </div>
  );
}
