"use client";

import { useEffect, useState } from "react";

type Row = {
  id: number;
  n: number;
  tIntervalS: number;
  startedAt: string;
  finishedAt: string | null;
  avgLatencyMs: number | null;
  status: string;
  received: number;
};

export function SessionHistory({ refreshKey }: { refreshKey: number }) {
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    fetch("/api/sessions")
      .then((r) => r.json())
      .then(setRows)
      .catch(() => {});
  }, [refreshKey]);

  if (!rows.length) {
    return (
      <div className="text-chalk-dim text-xl">
        belum ada sesi — klik start untuk mulai
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-lg">
        <thead>
          <tr className="text-chalk-dim text-left">
            <th className="py-1 pr-3">#</th>
            <th className="py-1 pr-3">N</th>
            <th className="py-1 pr-3">T (s)</th>
            <th className="py-1 pr-3">received</th>
            <th className="py-1 pr-3">avg latency</th>
            <th className="py-1 pr-3">status</th>
            <th className="py-1 pr-3">started</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.id}
              className="border-t border-dashed border-chalk-dim/40"
            >
              <td className="py-1 pr-3">{r.id}</td>
              <td className="py-1 pr-3">{r.n}</td>
              <td className="py-1 pr-3">{r.tIntervalS}</td>
              <td className="py-1 pr-3">
                {r.received}/{r.n}
              </td>
              <td className="py-1 pr-3">
                {r.avgLatencyMs != null
                  ? `${r.avgLatencyMs.toFixed(1)} ms`
                  : "—"}
              </td>
              <td className="py-1 pr-3">{r.status}</td>
              <td className="py-1 pr-3 text-chalk-dim">
                {new Date(r.startedAt).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
