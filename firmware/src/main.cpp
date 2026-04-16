#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <LittleFS.h>
#include <base64.h>
#include <time.h>

#include "config.h"

// ---------- State ----------
enum State { IDLE, RUNNING };
static State  state = IDLE;
static int    sessionId   = 0;
static int    nTarget     = 0;
static int    tIntervalS  = 4;
static int    seq         = 0;
static int    imgIndex    = 0;
static unsigned long lastSendMs = 0;

// ---------- MQTT ----------
WiFiClient   wifiClient;
PubSubClient mqtt(wifiClient);

// ---------- Helpers ----------
static uint64_t nowEpochMs() {
  struct timeval tv;
  gettimeofday(&tv, nullptr);
  return (uint64_t)tv.tv_sec * 1000ULL + tv.tv_usec / 1000ULL;
}

static void connectWifi() {
  Serial.printf("[wifi] connecting to %s", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(400);
    Serial.print(".");
  }
  Serial.printf("\n[wifi] ok, ip=%s\n", WiFi.localIP().toString().c_str());
}

static void syncNtp() {
  configTime(0, 0, NTP_SERVER);
  Serial.print("[ntp] syncing");
  time_t now = 0;
  while ((now = time(nullptr)) < 1700000000) { // sampai jelas > tahun 2023
    delay(300);
    Serial.print(".");
  }
  Serial.printf("\n[ntp] ok, epoch=%lld\n", (long long)now);
}

// ---------- MQTT callback ----------
static void onMqttMessage(char* topic, byte* payload, unsigned int len) {
  if (strcmp(topic, TOPIC_CMD) != 0) return;

  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, payload, len);
  if (err) {
    Serial.printf("[cmd] json err: %s\n", err.c_str());
    return;
  }
  const char* action = doc["action"] | "";
  if (strcmp(action, "start") != 0) return;

  sessionId  = doc["session_id"] | 0;
  nTarget    = doc["n"]          | 0;
  tIntervalS = doc["t_s"]        | 4;

  if (sessionId <= 0 || nTarget <= 0) {
    Serial.println("[cmd] invalid start payload");
    return;
  }

  seq        = 0;
  imgIndex   = 0;
  lastSendMs = 0; // supaya langsung kirim seq=1 di loop berikut
  state      = RUNNING;

  Serial.printf("[cmd] START session=%d n=%d t=%ds\n",
                sessionId, nTarget, tIntervalS);
}

static void connectMqtt() {
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(onMqttMessage);
  mqtt.setBufferSize(MQTT_MAX_PACKET_SIZE);
  mqtt.setKeepAlive(MQTT_KEEPALIVE);

  while (!mqtt.connected()) {
    Serial.printf("[mqtt] connecting to %s:%d …", MQTT_HOST, MQTT_PORT);
    if (mqtt.connect(MQTT_CLIENT_ID)) {
      Serial.println(" ok");
      mqtt.subscribe(TOPIC_CMD);
    } else {
      Serial.printf(" rc=%d, retry in 2s\n", mqtt.state());
      delay(2000);
    }
  }
}

// ---------- Image send ----------
static bool sendOneFrame() {
  const char* path = IMAGE_FILES[imgIndex];
  imgIndex = (imgIndex + 1) % IMAGE_COUNT;

  File f = LittleFS.open(path, "r");
  if (!f) {
    Serial.printf("[img] cannot open %s\n", path);
    return false;
  }
  size_t size = f.size();
  std::unique_ptr<uint8_t[]> buf(new uint8_t[size]);
  f.read(buf.get(), size);
  f.close();

  String b64 = base64::encode(buf.get(), size);

  JsonDocument doc;
  doc["session_id"] = sessionId;
  doc["seq"]        = seq;
  doc["ts_ms"]      = (double)nowEpochMs(); // ArduinoJson no uint64 native
  doc["img_name"]   = path + 1; // skip leading '/'
  doc["img_b64"]    = b64;

  String payload;
  serializeJson(doc, payload);

  bool ok = mqtt.publish(TOPIC_IMAGE, payload.c_str(), false);
  Serial.printf("[img] seq=%d size=%u b64=%u ok=%d\n",
                seq, (unsigned)size, (unsigned)b64.length(), ok ? 1 : 0);
  return ok;
}

static void sendStatusDone() {
  JsonDocument doc;
  doc["session_id"] = sessionId;
  doc["event"]      = "done";
  doc["sent"]       = seq;
  String payload;
  serializeJson(doc, payload);
  mqtt.publish(TOPIC_STATUS, payload.c_str(), false);
  Serial.printf("[status] done session=%d sent=%d\n", sessionId, seq);
}

// ---------- Arduino ----------
void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println("\n[boot] UTS IoT ESP32 firmware");

  if (!LittleFS.begin(true)) {
    Serial.println("[fs] LittleFS mount FAILED");
    while (true) delay(1000);
  }

  connectWifi();
  syncNtp();
  connectMqtt();
  Serial.println("[ready] idle, waiting for uts/cmd");
}

void loop() {
  if (!mqtt.connected()) connectMqtt();
  mqtt.loop();

  if (state != RUNNING) return;

  unsigned long now = millis();
  if (lastSendMs == 0 || now - lastSendMs >= (unsigned long)tIntervalS * 1000UL) {
    seq++;
    lastSendMs = now;
    sendOneFrame();
    if (seq >= nTarget) {
      sendStatusDone();
      state = IDLE;
    }
  }
}
