#include <WiFiS3.h>
#include <WiFiUdp.h>
#include "WiFiSSLClient.h"
#include <NTPClient.h>
#include "RTC.h"

// Wi-Fi credentials
char ssid[] = "GIMM-Lab";
char pass[] = "34cP0WwMjdKB71";

char server[] = "three40final.onrender.com";

WiFiSSLClient client;

// NTP time setup (UTC)
WiFiUDP ntpUDP;
NTPClient timeClient(ntpUDP, "pool.ntp.org", 0, 60000);

// Define the button pins
const int buttonPins[] = { 2, 3, 4, 5, 6 };

// Define the LED pins
const int ledPins[] = { 7, 8, 9, 10, 11 };

// Words associated with each button
const char* emotions[] = {
  "Happy",
  "Sad",
  "Nervous",
  "Angry",
  "Excited"
};

int buttonState[5] = { HIGH, HIGH, HIGH, HIGH, HIGH };
int lastButtonReading[5] = { HIGH, HIGH, HIGH, HIGH, HIGH };

unsigned long lastDebounceTime[5] = { 0, 0, 0, 0, 0 };
const unsigned long debounceDelay = 50;


// Add a leading zero when needed
String twoDigits(int value) {
  if (value < 10) {
    return "0" + String(value);
  }

  return String(value);
}


// Synchronize Arduino clock with internet time
void syncClock() {

  Serial.println("Synchronizing clock...");

  timeClient.begin();

  while (!timeClient.forceUpdate()) {
    Serial.println("Time synchronization failed. Retrying...");
    delay(5);
  }

  // Get Unix timestamp from NTP server
  unsigned long epochTime = timeClient.getEpochTime();

  // Set Arduino internal RTC
  RTCTime networkTime((time_t)epochTime);
  RTC.setTime(networkTime);

  Serial.println("Clock synchronized!");

  timeClient.end();
}


// Get current date and time
String getTimestamp() {

  RTCTime currentTime;
  RTC.getTime(currentTime);

  // Format: YYYY-MM-DDTHH:MM:SSZ
  String timestamp = "";

  timestamp += String(currentTime.getYear());
  timestamp += "-";
  timestamp += twoDigits(Month2int(currentTime.getMonth()));
  timestamp += "-";
  timestamp += twoDigits(currentTime.getDayOfMonth());
  timestamp += "T";
  timestamp += twoDigits(currentTime.getHour());
  timestamp += ":";
  timestamp += twoDigits(currentTime.getMinutes());
  timestamp += ":";
  timestamp += twoDigits(currentTime.getSeconds());
  timestamp += "Z";

  return timestamp;
}


void setup() {

  Serial.begin(9600);

  // Limit server connection attempts to 1 second
client.setConnectionTimeout(30000);

  while (!Serial)
    ;

  // Initialize RTC
  RTC.begin();

  // Set up all buttons and LEDs
  for (int i = 0; i < 5; i++) {

    // Use internal pull-up resistors
    pinMode(buttonPins[i], INPUT_PULLUP);

    // Set LEDs as outputs
    pinMode(ledPins[i], OUTPUT);

    // Make sure LEDs start off
    digitalWrite(ledPins[i], HIGH);
  }

  // Connect to Wi-Fi
  Serial.println("Connecting to Wi-Fi...");

  while (WiFi.status() != WL_CONNECTED) {
    WiFi.begin(ssid, pass);
    delay(5);
  }

  Serial.println("Connected!");

  Serial.print("IP Address: ");
  Serial.println(WiFi.localIP());

  // Synchronize clock
  syncClock();

  Serial.println("Emotion buttons ready!");
}


void loop() {

  // Check each button
  for (int i = 0; i < 5; i++) {

    int reading = digitalRead(buttonPins[i]);

    // Check if button reading changed
    if (reading != lastButtonReading[i]) {
      lastDebounceTime[i] = millis();
    }

    // Wait for stable button reading
    if ((millis() - lastDebounceTime[i]) > debounceDelay) {

      if (reading != buttonState[i]) {
        buttonState[i] = reading;

        // Button pressed
        if (buttonState[i] == LOW) {

          digitalWrite(ledPins[i], LOW);
          Serial.print("Emotion selected: ");
          Serial.println(emotions[i]);

          unsigned long startTime = millis();

          sendEmotion(emotions[i]);

          unsigned long endTime = millis();

          Serial.print("Transmission took: ");
          Serial.print(endTime - startTime);
          Serial.println(" milliseconds");
        } else {
          digitalWrite(ledPins[i], HIGH);
        }
      }
    }

    lastButtonReading[i] = reading;
  }
}




void sendEmotion(const char* emotion) {

  // Check Wi-Fi connection
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Wi-Fi disconnected. Skipping transmission.");
    return;
  }

  // Get current timestamp
  String timestamp = getTimestamp();

  // Create JSON data
  String jsonData =
    "{\"emotion\":\"" + String(emotion) + "\",\"timestamp\":\"" + timestamp + "\"}";

  Serial.println("Emotion: " + String(emotion));
  Serial.println("Timestamp: " + timestamp);

  // Render HTTPS uses port 443
  int port = 443;

  Serial.println("Connecting securely to Render...");

  if (client.connect(server, port)) {

    Serial.println("Connected to Render!");

    // Send HTTP POST request over HTTPS
    client.print("POST /api/emotion HTTP/1.1\r\n");

    client.print("Host: ");
    client.print(server);
    client.print("\r\n");

    client.print("Content-Type: application/json\r\n");

    client.print("Content-Length: ");
    client.print(jsonData.length());
    client.print("\r\n");

    client.print("Connection: close\r\n");
    client.print("\r\n");

    // Send JSON body
    client.print(jsonData);

    Serial.println("Data sent:");
    Serial.println(jsonData);

    // Wait for and display server response
    unsigned long responseStart = millis();

    while (client.connected() || client.available()) {

      if (client.available()) {
        char c = client.read();
        Serial.write(c);
      }

      if (millis() - responseStart > 20000) {
        Serial.println("\nResponse timeout.");
        break;
      }
    }

    client.stop();

    Serial.println("\nConnection closed.");

  } else {

    Serial.println("HTTPS connection failed!");

    client.stop();
  }
}

