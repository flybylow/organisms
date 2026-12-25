// Porcelain dial: 10k linear pot -> ESP32-S3 USB HID gamepad, one axis.
// Chrome Gamepad API on /scope/?install=1 maps that axis to Zoom.
//
// Tools (ESP32S3 Dev Module, not Heltec):
//   USB Mode         = USB-OTG (TinyUSB)
//   USB CDC On Boot  = Enabled
// Close Serial Monitor before upload. After upload, pick the new usbmodem
// port, 115200. Chrome needs a gamepad button: this sketch clicks button 0
// on boot so the page can see the stick.
//
// Wire 3.3 V: left GND, wiper GPIO 7, right 3V3.

#ifndef ARDUINO_USB_MODE
#error Native USB needed. Tools > Board > ESP32S3 Dev Module.
#elif ARDUINO_USB_MODE == 1
#error Tools > USB Mode > USB-OTG (TinyUSB). Hardware CDC has no gamepad.
#else

#include "USB.h"
#include "USBHIDGamepad.h"

const int POT_PIN = 7;
const int SEND_MS = 50;

USBHIDGamepad gamepad;

void setup() {
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);
  pinMode(POT_PIN, INPUT);

  USB.manufacturerName("Wild Cultures");
  USB.productName("Organisms dial");
  gamepad.begin();
  USB.begin();
  Serial.begin(115200);

  delay(800);
  gamepad.pressButton(0);
  delay(40);
  gamepad.releaseButton(0);
  Serial.println("dial: USB HID + Serial. Turn the pot. raw should move.");
}

void loop() {
  int raw = analogRead(POT_PIN);
  int x = map(raw, 0, 4095, -127, 127);
  gamepad.leftStick(x, 0);

  static uint32_t last = 0;
  uint32_t now = millis();
  if (now - last >= 250) {
    last = now;
    Serial.printf("raw %d  x %d\n", raw, x);
  }
  delay(SEND_MS);
}

#endif
