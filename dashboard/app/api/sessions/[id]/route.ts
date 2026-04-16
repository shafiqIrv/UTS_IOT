import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sessionId = Number(id);
  if (!Number.isFinite(sessionId)) {
    return Response.json({ error: "invalid id" }, { status: 400 });
  }

  const session = await prisma.session.findUnique({
    where: { id: sessionId },
  });
  if (!session) {
    return Response.json({ error: "not found" }, { status: 404 });
  }

  const txs = await prisma.transmission.findMany({
    where: { sessionId },
    orderBy: { seq: "asc" },
    select: {
      seq: true,
      latencyMs: true,
      espSentMs: true,
      serverRecvMs: true,
      imageName: true,
    },
  });

  const latest = await prisma.transmission.findFirst({
    where: { sessionId },
    orderBy: { seq: "desc" },
    select: { seq: true, imageBytes: true, imageName: true },
  });

  const latencies = txs.map((t) => t.latencyMs);
  const stats = latencies.length
    ? {
        count: latencies.length,
        min: Math.min(...latencies),
        max: Math.max(...latencies),
        avg: latencies.reduce((a, b) => a + b, 0) / latencies.length,
      }
    : { count: 0, min: 0, max: 0, avg: 0 };

  return Response.json({
    session: {
      id: session.id,
      n: session.nTarget,
      tIntervalS: session.tIntervalS,
      startedAt: session.startedAt,
      finishedAt: session.finishedAt,
      avgLatencyMs: session.avgLatencyMs ? Number(session.avgLatencyMs) : null,
      status: session.status,
    },
    stats,
    transmissions: txs.map((t) => ({
      seq: t.seq,
      latencyMs: t.latencyMs,
      espSentMs: Number(t.espSentMs),
      serverRecvMs: Number(t.serverRecvMs),
      imageName: t.imageName,
    })),
    latestImage: latest?.imageBytes
      ? {
          seq: latest.seq,
          name: latest.imageName,
          dataUrl: `data:image/jpeg;base64,${Buffer.from(latest.imageBytes).toString("base64")}`,
        }
      : null,
  });
}
