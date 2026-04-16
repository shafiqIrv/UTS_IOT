# UTS IoT — Shafiq Irvansyah | 13522003

Sistem IoT dengan ESP32 yang mengirim gambar (sudah tersimpan di
flash/LittleFS sebagai simulasi kamera) ke Dashboard via **MQTT → broker → ingester → Postgres → dashboard**.

Parameter dari NIM `…003`:

| Param | Nilai |
| --- | --- |
| Interval T | 3 + 1 =  4 detik |
| Jumlah N | 10, 20, 100 (dipilih dari dashboard) |

## Arsitektur

```
[ESP32]  ──publish──▶  [Mosquitto]  ──subscribe──▶  [ingest.ts]
                             ▲                           │
                             │publish uts/cmd            │Prisma
                             │                           ▼
                      [Next.js API]  ◀──Prisma──▶  [Postgres]
                             ▲                           │
                      [Browser dashboard]  ◀──SSE────────┘
                                        (pg LISTEN tx_channel)
```

## Requirements
- **Node.js 20+**
- **PostgreSQL** (installer atau Docker) — server di `localhost:5432`
- **Mosquitto** MQTT broker — `choco install mosquitto` (Windows) atau
  `docker run -it -p 1883:1883 eclipse-mosquitto`
- **PlatformIO** extension di VS Code (untuk firmware ESP32)

Notes Mosquitto Windows:
- Setelah install, edit `C:\Program Files\mosquitto\mosquitto.conf`
  dan tambahkan:
  ```
  listener 1883
  allow_anonymous true
  ```
- Jalankan service: `net start mosquitto` atau
  `"C:\Program Files\mosquitto\mosquitto.exe" -c mosquitto.conf -v`.

## Setup database

1. Buat database:
   ```bash
   createdb -U postgres uts_iot
   ```
   atau via `psql`: `CREATE DATABASE uts_iot;`.

2. Copy `dashboard/.env.example` → `dashboard/.env` dan sesuaikan
   `DATABASE_URL` jika user/password Postgres berbeda.

3. Dari folder `dashboard/`:
   ```bash
   npm install
   npm run db:migrate -- --name init   # buat tabel sessions + transmissions
   npm run db:trigger                  # pasang trigger NOTIFY untuk SSE
   ```

   Kalau `psql` tidak ada di PATH, pasang trigger manual dengan paste isi
   [prisma/sql/notify_trigger.sql](dashboard/prisma/sql/notify_trigger.sql)
   ke Postgres client (DBeaver, pgAdmin, dll.).

4. Cek dengan `npm run db:studio` — browser buka Prisma Studio.

## Setup firmware

1. Masuk ke folder `firmware/`.
2. Taruh 3 JPEG (`img1.jpg`, `img2.jpg`, `img3.jpg`) di
   [firmware/data/](firmware/data/) — lihat
   [firmware/data/README.md](firmware/data/README.md).
3. Edit `firmware/src/config.h`:
   - `WIFI_SSID`, `WIFI_PASSWORD` — jaringan laptop broker Mosquitto.
   - `MQTT_HOST` — IP laptop di LAN (cek `ipconfig`, misal `192.168.1.10`).
4. Colok ESP32 via USB, lalu dari `firmware/`:
   ```bash
   pio run -t uploadfs   # upload JPEG ke LittleFS (sekali saja)
   pio run -t upload     # flash firmware
   pio device monitor    # lihat log serial
   ```
5. Di serial monitor akan muncul:
   ```
   [wifi] ok, ip=...
   [ntp] ok, epoch=...
   [mqtt] connecting ... ok
   [ready] idle, waiting for uts/cmd
   ```

## Run dashboard + ingester

Buka **2 terminal** di folder `dashboard/`:

```bash
# Terminal 1 — Next.js dashboard
npm run dev

# Terminal 2 — MQTT ingester (subscribe + simpan ke Postgres)
npm run ingest
```

Buka browser: http://localhost:3000

## Struktur

```
UTS_IOT/
├── firmware/         # ESP32 PlatformIO project
│   ├── platformio.ini
│   ├── src/
│   │   ├── main.cpp  # WiFi + MQTT + NTP + LittleFS + kirim frame
│   │   └── config.h  # WiFi & broker config
│   └── data/         # JPEG sumber untuk LittleFS
├── dashboard/        # Next.js 16 + Prisma 6 + ingester
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── sql/notify_trigger.sql
│   ├── lib/          # prisma client singleton + mqtt helper
│   ├── scripts/ingest.ts   # standalone MQTT subscriber
│   ├── app/          # chalkboard UI + API routes (start, stream, sessions)
│   └── components/   # ChalkCard, ControlPanel, LatencyChart, ImagePreview…
└── .gitignore
```
