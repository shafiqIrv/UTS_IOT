#pragma once

// Ganti sesuai jaringan WiFi laptop (tempat Mosquitto broker jalan).
#define WIFI_SSID     "iPhone (7)"
#define WIFI_PASSWORD "pamparampampam"

// IP laptop di LAN (cek via `ipconfig`). Contoh: "192.168.1.10".
#define MQTT_HOST "172.20.10.2"
#define MQTT_PORT 1883

#define MQTT_CLIENT_ID    "esp32-uts-003"
#define TOPIC_CMD         "uts/cmd"
#define TOPIC_IMAGE       "uts/image"
#define TOPIC_STATUS      "uts/status"

// NTP server — pool.ntp.org cukup untuk akurasi ~10ms di LAN.
#define NTP_SERVER "pool.ntp.org"

// Daftar file JPEG di LittleFS. ESP akan rotasi round-robin.
#define IMAGE_COUNT 3
static const char* IMAGE_FILES[IMAGE_COUNT] = {
  "/img1.jpg",
  "/img2.jpg",
  "/img3.jpg",
};
