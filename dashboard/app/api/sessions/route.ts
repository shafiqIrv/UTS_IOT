import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sessions = await prisma.session.findMany({
    orderBy: { startedAt: "desc" },
    take: 20,
    select: {
      id: true,
      nTarget: true,
      tIntervalS: true,
      startedAt: true,
      finishedAt: true,
      avgLatencyMs: true,
      status: true,
      _count: { select: { transmissions: true } },
    },
  });

  return Response.json(
    sessions.map((s) => ({
      id: s.id,
      n: s.nTarget,
      tIntervalS: s.tIntervalS,
      startedAt: s.startedAt,
      finishedAt: s.finishedAt,
      avgLatencyMs: s.avgLatencyMs ? Number(s.avgLatencyMs) : null,
      status: s.status,
      received: s._count.transmissions,
    })),
  );
}
