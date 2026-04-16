"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChalkCard } from "@/components/ChalkCard";
import { ControlPanel } from "@/components/ControlPanel";
import { ImagePreview } from "@/components/ImagePreview";
import { LatencyChart, type Point } from "@/components/LatencyChart";
import { SessionHistory } from "@/components/SessionHistory";

type Detail = {
  session: {
    id: number;
    n: number;
    tIntervalS: number;
    startedAt: string;
    finishedAt: string | null;
    avgLatencyMs: number | null;
    status: string;
  };
  stats: { count: number; min: number; max: number; avg: number };
  transmissions: { seq: number; latencyMs: number }[];
  latestImage: { seq: number; name: string | null; dataUrl: string } | null;
};

type SelectedFrame = {
  seq: number;
  name: string | null;
  dataUrl: string;
  latencyMs: number;
};

export default function Home() {
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [targetN, setTargetN] = useState<number | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [lastEventAt, setLastEventAt] = useState<number | null>(null);
  const [historyKey, setHistoryKey] = useState(0);
  const [selectedFrame, setSelectedFrame] = useState<SelectedFrame | null>(null);
  const esRef = useRef<EventSource | null>(null);

  const refreshDetail = useCallback(async (id: number) => {
    const r = await fetch(`/api/sessions/${id}`, { cache: "no-store" });
    if (r.ok) setDetail(await r.json());
  }, []);

  useEffect(() => {
    if (!activeSessionId) return;
    refreshDetail(activeSessionId);

    const es = new EventSource(`/api/stream?sessionId=${activeSessionId}`);
    esRef.current = es;
    es.addEventListener("tx", () => {
      setLastEventAt(Date.now());
      refreshDetail(activeSessionId);
    });
    es.onerror = () => {
      // let browser retry automatically
    };
    return () => {
      es.close();
      esRef.current = null;
    };
  }, [activeSessionId, refreshDetail]);

  useEffect(() => {
    if (!activeSessionId || !targetN || !detail) return;
    if (detail.stats.count >= targetN && detail.session.status !== "done") {
      const t = setTimeout(() => refreshDetail(activeSessionId), 1200);
      return () => clearTimeout(t);
    }
    if (detail.session.status === "done") {
      setHistoryKey((k) => k + 1);
    }
  }, [detail, activeSessionId, targetN, refreshDetail]);

  const onStart = (sessionId: number, n: number) => {
    setActiveSessionId(sessionId);
    setTargetN(n);
    setDetail(null);
    setLastEventAt(null);
    setSelectedFrame(null);
    setHistoryKey((k) => k + 1);
  };

  const onPointClick = useCallback(
    async (seq: number) => {
      if (!activeSessionId || detail?.session.status !== "done") return;
      const r = await fetch(`/api/sessions/${activeSessionId}/frames/${seq}`, {
        cache: "no-store",
      });
      if (r.ok) setSelectedFrame(await r.json());
    },
    [activeSessionId, detail?.session.status],
  );

  const isDone = detail?.session.status === "done";
  const shownFrame: { seq?: number; name?: string | null; dataUrl?: string } =
    isDone && selectedFrame
      ? selectedFrame
      : {
          seq: detail?.latestImage?.seq,
          name: detail?.latestImage?.name,
          dataUrl: detail?.latestImage?.dataUrl,
        };

  const points: Point[] =
    detail?.transmissions.map((t) => ({
      seq: t.seq,
      latencyMs: t.latencyMs,
    })) ?? [];

  const progress =
    detail && targetN
      ? Math.min(100, Math.round((detail.stats.count / targetN) * 100))
      : 0;

  const status = detail?.session.status ?? (activeSessionId ? "starting" : "idle");
  const isRunning = status === "running" || status === "starting";

  return (
    <main className="min-h-full w-full max-w-6xl mx-auto px-5 md:px-8 py-6 md:py-10 flex flex-col gap-6">
      <header className="flex items-end justify-between border-b border-dashed border-chalk-dim/40 pb-3">
        <div>
          <h1 className="text-5xl md:text-6xl chalk-glow leading-none">
            UTS IoT · Shafiq Irvansyah
          </h1>
          <p className="text-chalk-dim text-xl mt-1">
            NIM 13522003 · T = 4s · N ∈ {"{"}10, 20, 100{"}"}
          </p>
        </div>
        <div
          className={`text-2xl chalk-border px-3 py-1 ${
            isRunning ? "chalk-glow" : "text-chalk-dim"
          }`}
        >
          {status}
        </div>
      </header>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ChalkCard title="▸ control" className="lg:col-span-2">
          <ControlPanel disabled={isRunning} onStart={onStart} />
        </ChalkCard>

        <ChalkCard title="▸ live stats">
          <dl className="grid grid-cols-2 gap-y-2 text-xl">
            <dt className="text-chalk-dim">received</dt>
            <dd>
              {detail?.stats.count ?? 0}
              {targetN ? ` / ${targetN}` : ""}
            </dd>
            <dt className="text-chalk-dim">avg</dt>
            <dd>
              {detail && detail.stats.count > 0
                ? `${detail.stats.avg.toFixed(1)} ms`
                : "—"}
            </dd>
            <dt className="text-chalk-dim">min / max</dt>
            <dd>
              {detail && detail.stats.count > 0
                ? `${detail.stats.min} / ${detail.stats.max} ms`
                : "—"}
            </dd>
            <dt className="text-chalk-dim">last update</dt>
            <dd>
              {lastEventAt
                ? `${Math.round((Date.now() - lastEventAt) / 1000)}s ago`
                : "—"}
            </dd>
          </dl>
          <div className="mt-3">
            <div className="flex justify-between text-chalk-dim text-sm mb-1">
              <span>progress</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full chalk-border h-3 overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${progress}%`,
                  background:
                    "repeating-linear-gradient(90deg, var(--chalk) 0 6px, transparent 6px 10px)",
                }}
              />
            </div>
          </div>
        </ChalkCard>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ChalkCard title="▸ latency per frame" className="lg:col-span-2">
          {points.length > 0 ? (
            <>
              <LatencyChart
                data={points}
                interactive={isDone}
                selectedSeq={isDone ? selectedFrame?.seq ?? null : null}
                onPointClick={onPointClick}
              />
              {isDone && (
                <div className="mt-2 text-chalk-dim text-sm">
                  {selectedFrame
                    ? `▸ klik titik lain untuk lihat frame lain · `
                    : `▸ klik titik di grafik untuk lihat frame-nya · `}
                  {selectedFrame && (
                    <button
                      type="button"
                      onClick={() => setSelectedFrame(null)}
                      className="underline hover:text-chalk"
                    >
                      kembali ke frame terakhir
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="text-chalk-dim text-xl">
              grafik muncul saat frame pertama diterima
            </div>
          )}
        </ChalkCard>

        <ChalkCard
          title={
            isDone && selectedFrame
              ? `▸ frame #${selectedFrame.seq}`
              : "▸ latest frame"
          }
        >
          <ImagePreview
            dataUrl={shownFrame.dataUrl}
            seq={shownFrame.seq}
            name={shownFrame.name ?? undefined}
          />
        </ChalkCard>
      </section>

      <ChalkCard title="▸ history">
        <SessionHistory refreshKey={historyKey} />
      </ChalkCard>

    
    </main>
  );
}
