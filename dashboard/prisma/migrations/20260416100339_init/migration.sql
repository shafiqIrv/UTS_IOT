-- CreateTable
CREATE TABLE "sessions" (
    "id" SERIAL NOT NULL,
    "n_target" INTEGER NOT NULL,
    "t_interval_s" INTEGER NOT NULL DEFAULT 4,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),
    "avg_latency_ms" DECIMAL(65,30),
    "status" TEXT NOT NULL DEFAULT 'running',

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transmissions" (
    "id" SERIAL NOT NULL,
    "session_id" INTEGER NOT NULL,
    "seq" INTEGER NOT NULL,
    "esp_sent_ms" BIGINT NOT NULL,
    "server_recv_ms" BIGINT NOT NULL,
    "latency_ms" INTEGER NOT NULL,
    "image_name" TEXT,
    "image_bytes" BYTEA,

    CONSTRAINT "transmissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "transmissions_session_id_seq_idx" ON "transmissions"("session_id", "seq");

-- AddForeignKey
ALTER TABLE "transmissions" ADD CONSTRAINT "transmissions_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
