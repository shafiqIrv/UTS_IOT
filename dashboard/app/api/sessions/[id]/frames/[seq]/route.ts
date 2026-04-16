import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; seq: string }> },
) {
  const { id, seq } = await params;
  const sessionId = Number(id);
  const seqNum = Number(seq);
  if (!Number.isFinite(sessionId) || !Number.isFinite(seqNum)) {
    return Response.json({ error: "invalid params" }, { status: 400 });
  }

  const tx = await prisma.transmission.findFirst({
    where: { sessionId, seq: seqNum },
    select: { seq: true, imageName: true, imageBytes: true, latencyMs: true },
  });

  if (!tx || !tx.imageBytes) {
    return Response.json({ error: "not found" }, { status: 404 });
  }

  return Response.json({
    seq: tx.seq,
    name: tx.imageName,
    latencyMs: tx.latencyMs,
    dataUrl: `data:image/jpeg;base64,${Buffer.from(tx.imageBytes).toString("base64")}`,
  });
}
