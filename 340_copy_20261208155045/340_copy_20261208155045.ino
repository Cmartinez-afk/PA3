#include <WiFiS3.h>
#include <WiFiUdp.h>
#include <NTPClient.h>
#include "RTC.h"

// Wi-Fi credentials
char ssid[] = "GIMM-Lab";
char pass[] = "34cP0WwMjdKB71";

// Server information
char server[] = "54.218.85.247";

WiFiClient client;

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
  client.setConnectionTimeout(1000);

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

  // Check Wi-Fi connection without getting stuck reconnecting
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Wi-Fi disconnected. Skipping transmission.");
    return;
  }

  // Get current date and time
  String timestamp = getTimestamp();

  // Create JSON data
  String jsonData =
    "{\"emotion\":\"" + String(emotion) + "\",\"timestamp\":\"" + timestamp + "\"}";

  Serial.print("Emotion: ");
  Serial.println(emotion);

  Serial.print("Timestamp: ");
  Serial.println(timestamp);

  int port = 3000;

  Serial.println("Connecting to server...");

  if (client.connect(server, port)) {

    Serial.println("Connected!");

    // Send HTTP POST request
    client.println("POST /api/emotion HTTP/1.1");
    client.println("Host: 54.218.85.247");
    client.println("Content-Type: application/json");

    client.print("Content-Length: ");
    client.println(jsonData.length());

    client.println("Connection: close");
    client.println();

    // Send JSON data
    client.println(jsonData);

    Serial.println("Data sent successfully!");
    Serial.println(jsonData);

    // Close connection without waiting for server response
    client.stop();

    Serial.println("Connection closed.");

  } else {

    Serial.println("Connection failed.");

    client.stop();
  }
}
