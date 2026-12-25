# Dial — potentiometer into the colony

24 Dec 2026. Porcelain dial on the Petri table is a **10 kΩ linear pot**, not an encoder. Absolute position, survives reboot.

ESP32-S3 shows up as a USB gamepad. Chrome Gamepad API on `/scope/?install=1` maps that axis to **Zoom**. Admin sheet shows `dial —` or `dial on`. No extra chrome on the dish.

## Wire

3.3 V only.

| Pot | Board |
| --- | --- |
| left | GND |
| wiper | GPIO 7 |
| right | 3V3 |

Sketch: `firmware/dial/dial.ino`. Board **ESP32S3 Dev Module** (Heltec profile locks Hardware CDC, no gamepad). **Tools → USB Mode → USB-OTG (TinyUSB)**. That is the `USBHIDGamepad does not name a type` error. USB CDC On Boot enabled. Heltec hardware: Flash 8MB. Stepper S3: Flash 16MB.

Heltec WiFi LoRa 32 V3 is already in the house. If the board is a classic ESP32 (no native USB HID), stop — that is BLE, not this sketch.

## Serial

Close the monitor before upload. After TinyUSB the port name changes: pick the new `usbmodem`, 115200. You should see `raw … x …` while you turn the pot. If raw stays 0 or 4095, the wiper is not on GPIO 7.

## Page

Chrome on `/scope/?install=1`. Admin shows `dial —` until the pad is seen, then the axis. Open the browser console for `[dial] connected`. Chrome only lists a gamepad after a button press; the sketch clicks button 0 on boot. Tap the page once, then turn the pot.
