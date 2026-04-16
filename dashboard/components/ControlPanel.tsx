"use client";

import { useState } from "react";

type Props = {
  disabled?: boolean;
  onStart: (sessionId: number, n: number) => void;
};

export function ControlPanel({ disabled, onStart }: Props) {
  const [n, setN] = useState<10 | 20 | 100>(10);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ n }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error ?? "failed");
        return;
      }
      onStart(data.sessionId, n);
    } catch (e) {
      setErr(String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="text-chalk-dim text-xl">pilih skenario:</div>
      <div className="flex gap-3 flex-wrap">
        {([10, 20, 100] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setN(v)}
            disabled={busy || disabled}
            className={`chalk-btn px-5 py-2 text-2xl ${
              n === v ? "chalk-border-solid chalk-glow" : "chalk-border"
            }`}
          >
            N = {v}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-4">
        <button
          type="button"
          onClick={start}
          disabled={busy || disabled}
          className="chalk-btn chalk-border-solid px-8 py-3 text-3xl chalk-glow"
        >
          {busy ? "sending…" : disabled ? "busy" : "▸ start"}
        </button>
        <div className="text-chalk-dim text-lg">
          T = 4s · total ≈ {n * 4}s
        </div>
      </div>
      {err ? <div className="text-red-300 text-lg">⚠ {err}</div> : null}
    </div>
  );
}
