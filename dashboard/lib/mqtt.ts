import mqtt, { MqttClient } from "mqtt";

type GlobalWithMqtt = typeof globalThis & { __mqttClient?: MqttClient };
const g = globalThis as GlobalWithMqtt;

export function getMqttClient(): MqttClient {
  if (g.__mqttClient && g.__mqttClient.connected) {
    return g.__mqttClient;
  }
  const url = process.env.MQTT_URL ?? "mqtt://localhost:1883";
  const client = mqtt.connect(url, {
    clientId: `uts-dashboard-${Math.random().toString(16).slice(2, 10)}`,
    reconnectPeriod: 2000,
  });
  g.__mqttClient = client;
  return client;
}

export function publishCmd(payload: object): Promise<void> {
  const topic = process.env.MQTT_CMD_TOPIC ?? "uts/cmd";
  const client = getMqttClient();
  return new Promise((resolve, reject) => {
    const send = () => {
      client.publish(topic, JSON.stringify(payload), { qos: 1 }, (err) => {
        if (err) reject(err);
        else resolve();
      });
    };
    if (client.connected) send();
    else client.once("connect", send);
  });
}
