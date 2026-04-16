"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type Point = { seq: number; latencyMs: number };

type DotProps = {
  cx?: number;
  cy?: number;
  payload?: Point;
};

export function LatencyChart({
  data,
  onPointClick,
  selectedSeq,
  interactive = false,
}: {
  data: Point[];
  onPointClick?: (seq: number) => void;
  selectedSeq?: number | null;
  interactive?: boolean;
}) {
  const handleClick = (e: unknown) => {
    if (!interactive || !onPointClick) return;
    const label = (e as { activeLabel?: number | string })?.activeLabel;
    const seq = typeof label === "number" ? label : Number(label);
    if (Number.isFinite(seq)) onPointClick(seq);
  };

  const renderDot = (props: DotProps) => {
    const { cx, cy, payload } = props;
    if (cx == null || cy == null || !payload) return <g />;
    const isSelected = selectedSeq != null && payload.seq === selectedSeq;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={isSelected ? 6 : 3}
        fill={isSelected ? "#ffd866" : "#f4f1e8"}
        stroke={isSelected ? "#ffd866" : undefined}
        strokeWidth={isSelected ? 2 : 0}
      />
    );
  };

  return (
    <div style={{ width: "100%", height: 260 }}>
      <ResponsiveContainer>
        <LineChart
          data={data}
          margin={{ top: 10, right: 16, bottom: 8, left: 0 }}
          onClick={handleClick}
          style={{ cursor: interactive ? "pointer" : "default" }}
        >
          <CartesianGrid
            strokeDasharray="2 6"
            stroke="rgba(244,241,232,0.15)"
          />
          <XAxis
            dataKey="seq"
            stroke="#a8a29e"
            tick={{ fill: "#a8a29e", fontSize: 14 }}
            label={{
              value: "seq",
              position: "insideBottom",
              offset: -4,
              fill: "#a8a29e",
            }}
          />
          <YAxis
            stroke="#a8a29e"
            tick={{ fill: "#a8a29e", fontSize: 14 }}
            label={{
              value: "ms",
              angle: -90,
              position: "insideLeft",
              fill: "#a8a29e",
            }}
          />
          <Tooltip
            contentStyle={{
              background: "#0f1412",
              border: "1px dashed #f4f1e8",
              borderRadius: 2,
              color: "#f4f1e8",
              fontFamily: "Caveat, cursive",
              fontSize: 18,
            }}
            labelStyle={{ color: "#a8a29e" }}
          />
          <Line
            type="monotone"
            dataKey="latencyMs"
            stroke="#f4f1e8"
            strokeWidth={2.5}
            dot={renderDot}
            activeDot={{ r: 6, fill: "#ffd866" }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
