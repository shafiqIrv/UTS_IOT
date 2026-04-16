import "dotenv/config";
import mqtt from "mqtt";
import { prisma } from "../lib/prisma";

type ImageMsg = {
  session_id: number;
  seq: number;
  ts_ms: number;
  img_name?: string;
  img_b64: string;
};

type StatusMsg = {
  session_id: number;
  event: "start" | "done";
  sent?: number;
};

const MQTT_URL = process.env.MQTT_URL ?? "mqtt://localhost:1883";
const IMAGE_TOPIC = process.env.MQTT_IMAGE_TOPIC ?? "uts/image";
const STATUS_TOPIC = process.env.MQTT_STATUS_TOPIC ?? "uts/status";

console.log(`[ingest] connecting to ${MQTT_URL}`);
const client = mqtt.connect(MQTT_URL, { clientId: "uts-ingester" });

client.on("connect", () => {
  console.log("[ingest] connected, subscribing to topics");
  client.subscribe([IMAGE_TOPIC, STATUS_TOPIC], (err) => {
    if (err) console.error("[ingest] subscribe error:", err);
  });
});

client.on("error", (err) => console.error("[ingest] mqtt error:", err));

client.on("message", async (topic, payload) => {
  const receivedMs = Date.now();
  try {
    if (topic === IMAGE_TOPIC) {
      const msg = JSON.parse(payload.toString()) as ImageMsg;
      const latency = receivedMs - msg.ts_ms;
      await prisma.transmission.create({
        data: {
          sessionId: msg.session_id,
          seq: msg.seq,
          espSentMs: BigInt(msg.ts_ms),
          serverRecvMs: BigInt(receivedMs),
          latencyMs: latency,
          imageName: msg.img_name ?? null,
          imageBytes: Buffer.from(msg.img_b64, "base64"),
        },
      });
      console.log(
        `[ingest] session=${msg.session_id} seq=${msg.seq} latency=${latency}ms`
      );
    } else if (topic === STATUS_TOPIC) {
      const msg = JSON.parse(payload.toString()) as StatusMsg;
      if (msg.event === "done") {
        const agg = await prisma.transmission.aggregate({
          where: { sessionId: msg.session_id },
          _avg: { latencyMs: true },
        });
        await prisma.session.update({
          where: { id: msg.session_id },
          data: {
            status: "done",
            finishedAt: new Date(),
            avgLatencyMs: agg._avg.latencyMs ?? 0,
          },
        });
        console.log(
          `[ingest] session=${msg.session_id} done, avg=${agg._avg.latencyMs}ms`
        );
      }
    }
  } catch (err) {
    console.error("[ingest] handler error:", err);
  }
});

const shutdown = async () => {
  console.log("\n[ingest] shutting down");
  client.end();
  await prisma.$disconnect();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
