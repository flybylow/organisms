// USB HID pot (ESP32-S3 firmware/dial) as a gamepad axis → Zoom.
// Chrome only exposes a pad after a button press on the device.

export function startDial({ onZoom, onStatus, min = 1, max = 8 }) {
  let last = null;
  let logged = false;

  const pads = () => [...(navigator.getGamepads?.() || [])].filter(Boolean);

  function connected() {
    return pads().some((p) => p.axes && p.axes.length);
  }

  function report() {
    const pad = pads().find((p) => p.axes && p.axes.length);
    onStatus?.(!!pad, pad);
  }

  window.addEventListener("gamepadconnected", (e) => {
    console.log("[dial] connected", e.gamepad.id, "axes", e.gamepad.axes);
    logged = true;
    report();
  });
  window.addEventListener("gamepaddisconnected", (e) => {
    console.log("[dial] disconnected", e.gamepad.id);
    logged = false;
    last = null;
    report();
  });
  document.addEventListener("pointerdown", report);

  function tick() {
    const pad = pads().find((p) => p.axes && p.axes.length);
    if (pad) {
      if (!logged) {
        console.log("[dial] pad", pad.id, "axes", [...pad.axes]);
        logged = true;
      }
      const a = pad.axes[0];
      if (Number.isFinite(a)) {
        const z = min + ((a + 1) / 2) * (max - min);
        if (last === null || Math.abs(z - last) >= 0.05) {
          last = z;
          onZoom(z);
          report();
        }
      }
    }
    requestAnimationFrame(tick);
  }

  report();
  requestAnimationFrame(tick);
}
