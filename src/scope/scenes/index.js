// All microscope scenes. Add a new one by making a folder next to `colony/`
// that exports the same shape, then list it here.
//
// A scene module exports:
//   id, title, subtitle, about (short text for the info box), dishRadius (µm),
//   params: parameter list for the panel (see panel.js),
//   create({ stage, params, rng, look }) → {
//     step(dt), draw(), setLook(look), stats() → [[label, value], ...],
//     legend() → [[colour, label], ...] (optional), pointer(point, event) (optional), dispose()
//   }

import colony from "./colony/index.js";

export const SCENES = [colony];

export function findScene(id) {
  return SCENES.find((s) => s.id === id) ?? SCENES[0];
}
