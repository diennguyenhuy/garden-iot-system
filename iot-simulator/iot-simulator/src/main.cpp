#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

static const char* WIFI_SSID = "Wokwi-GUEST";
static const char* WIFI_PASSWORD = "";

static const char* MQTT_BROKER = "broker.hivemq.com";
static const uint16_t MQTT_PORT = 1883;
static const char* TOPIC_PREFIX = "garden-iot-yootek-diennguyen";
static const char* DEVICE_ID = "esp32-demo-01";

static const uint8_t DHT_PIN = 15;
static const uint8_t DHT_TYPE = DHT22;
static const uint8_t LED_RED_PIN = 25;
static const uint8_t LED_YELLOW_PIN = 26;
static const uint8_t LED_GREEN_PIN = 27;

static const unsigned long TELEMETRY_INTERVAL_MS = 5000;

DHT dht(DHT_PIN, DHT_TYPE);
WiFiClient wifiClient;
PubSubClient mqttClient(wifiClient);

String telemetryTopic;
String commandTopic;
unsigned long lastTelemetryAt = 0;

void applyLedState(uint8_t pin, const char* name, JsonVariantConst state) {
  if (state.isNull()) return;
  const char* value = state.as<const char*>();
  if (!value) return;

  if (strcmp(value, "ON") == 0) {
    digitalWrite(pin, HIGH);
    Serial.printf("[LED] %s -> ON\n", name);
  } else if (strcmp(value, "OFF") == 0) {
    digitalWrite(pin, LOW);
    Serial.printf("[LED] %s -> OFF\n", name);
  }
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  Serial.printf("[MQTT] Message arrived on [%s] (%u bytes)\n", topic, length);

  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) {
    Serial.printf("[MQTT] JSON parse failed: %s\n", err.c_str());
    return;
  }

  JsonObjectConst leds = doc["leds"];
  if (leds.isNull()) {
    Serial.println("[MQTT] Command missing 'leds' object");
    return;
  }

  applyLedState(LED_RED_PIN, "RED", leds["red"]);
  applyLedState(LED_YELLOW_PIN, "YELLOW", leds["yellow"]);
  applyLedState(LED_GREEN_PIN, "GREEN", leds["green"]);
}

void connectWiFi() {
  Serial.printf("[WiFi] Connecting to %s", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD, 6); // channel 6 giúp kết nối nhanh trên Wokwi
  while (WiFi.status() != WL_CONNECTED) {
    delay(250);
    Serial.print(".");
  }
  Serial.printf("\n[WiFi] Connected! IP: %s\n", WiFi.localIP().toString().c_str());
}

void ensureMqttConnected() {
  while (!mqttClient.connected()) {
    String clientId = String("wokwi-") + DEVICE_ID + "-" + String(random(0xffff), HEX);
    Serial.printf("[MQTT] Connecting to %s:%u as %s...\n", MQTT_BROKER, MQTT_PORT, clientId.c_str());

    if (mqttClient.connect(clientId.c_str())) {
      Serial.println("[MQTT] Connected!");
      mqttClient.subscribe(commandTopic.c_str(), 1);
      Serial.printf("[MQTT] Subscribed to %s\n", commandTopic.c_str());
    } else {
      Serial.printf("[MQTT] Connect failed (rc=%d), retrying in 3s...\n", mqttClient.state());
      delay(3000);
    }
  }
}

void publishTelemetry() {
  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();

  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("[DHT22] Failed to read sensor!");
    return;
  }

  JsonDocument doc;
  doc["temperature"] = roundf(temperature * 100.0f) / 100.0f;
  doc["humidity"] = roundf(humidity * 100.0f) / 100.0f;

  char buffer[128];
  size_t len = serializeJson(doc, buffer, sizeof(buffer));

  bool ok = mqttClient.publish(telemetryTopic.c_str(), buffer, len);
  Serial.printf("[MQTT] Publish %s -> %s (%s)\n", telemetryTopic.c_str(), buffer, ok ? "OK" : "FAIL");
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_RED_PIN, OUTPUT);
  pinMode(LED_YELLOW_PIN, OUTPUT);
  pinMode(LED_GREEN_PIN, OUTPUT);
  digitalWrite(LED_RED_PIN, LOW);
  digitalWrite(LED_YELLOW_PIN, LOW);
  digitalWrite(LED_GREEN_PIN, LOW);

  dht.begin();

  telemetryTopic = String(TOPIC_PREFIX) + "/devices/" + DEVICE_ID + "/telemetry";
  commandTopic = String(TOPIC_PREFIX) + "/devices/" + DEVICE_ID + "/commands";

  connectWiFi();

  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setBufferSize(512); // Quan trọng: đủ lớn để nhận JSON command từ backend
  mqttClient.setCallback(onMqttMessage);
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }
  if (!mqttClient.connected()) {
    ensureMqttConnected();
  }
  mqttClient.loop();

  unsigned long now = millis();
  if (now - lastTelemetryAt >= TELEMETRY_INTERVAL_MS) {
    lastTelemetryAt = now;
    publishTelemetry();
  }
}