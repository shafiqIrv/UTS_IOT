import { NextRequest } from "next/server";
import { Client } from "pg";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sessionFilter = request.nextUrl.searchParams.get("sessionId");

  const pg = new Client({ connectionString: process.env.DATABASE_URL });
  await pg.connect();
  await pg.query("LISTEN tx_channel");

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: string) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${data}\n\n`),
        );
      };

      send("hello", JSON.stringify({ ts: Date.now() }));

      pg.on("notification", (msg) => {
        if (msg.channel !== "tx_channel" || !msg.payload) return;
        const [sid, seq, latency] = msg.payload.split(":");
        if (sessionFilter && sid !== sessionFilter) return;
        send(
          "tx",
          JSON.stringify({
            sessionId: Number(sid),
            seq: Number(seq),
            latencyMs: Number(latency),
          }),
        );
      });

      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: keepalive\n\n`));
        } catch {
          clearInterval(keepAlive);
        }
      }, 15000);

      request.signal.addEventListener("abort", async () => {
        clearInterval(keepAlive);
        try {
          await pg.end();
        } catch {}
        try {
          controller.close();
        } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
