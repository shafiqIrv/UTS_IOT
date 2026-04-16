import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { publishCmd } from "@/lib/mqtt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: { n?: number };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }

  const n = Number(body.n);
  if (![10, 20, 100].includes(n)) {
    return Response.json(
      { error: "n must be one of 10, 20, 100" },
      { status: 400 },
    );
  }

  const tIntervalS = 4;

  const session = await prisma.session.create({
    data: { nTarget: n, tIntervalS, status: "running" },
  });

  try {
    await publishCmd({
      action: "start",
      session_id: session.id,
      n,
      t_s: tIntervalS,
    });
  } catch (err) {
    await prisma.session.update({
      where: { id: session.id },
      data: { status: "error" },
    });
    return Response.json(
      { error: "mqtt publish failed", detail: String(err) },
      { status: 502 },
    );
  }

  return Response.json({ sessionId: session.id, n, tIntervalS });
}
