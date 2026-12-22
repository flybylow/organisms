// Everything a person can tune in the colony dish. Units: µm, seconds.
// Values marked "measured" come from the literature (see docs/microscope.md);
// the rest are chosen to look right and are the knobs to play with.

export const PARAMS = [
  { group: "Dish" },
  { key: "count", label: "Cells", type: "range", min: 50, max: 3000, step: 50, value: 450, rebuild: true },
  { key: "grains", label: "Iron grains", type: "range", min: 0, max: 16, step: 1, value: 5, rebuild: true,
    hint: "Click the dish to drop more grains." },
  { key: "seed", label: "Seed", type: "range", min: 1, max: 99, step: 1, value: 7, rebuild: true },
  { key: "timeScale", label: "Time", type: "range", min: 0.25, max: 16, step: 0.25, value: 1, unit: "×" },

  { group: "Swimming" },
  { key: "motileShare", label: "How readily they swim", type: "range", min: 0, max: 1, step: 0.01, value: 0.06,
    hint: "How often a charged cell near iron starts a run. At a given moment only a share of cells by a mineral are moving (measured 0–35%). They get tired and rest; others take over. It is not a trait for life." },
  { key: "vMin", label: "Cruise speed", type: "range", min: 2, max: 40, step: 1, value: 16, unit: "µm/s",
    hint: "Speed of a swimming cell far from iron (measured ≈ 16 µm/s)." },
  { key: "vMax", label: "Speed near iron", type: "range", min: 10, max: 100, step: 1, value: 55, unit: "µm/s",
    hint: "Top speed right next to iron (measured 40–80 µm/s)." },
  { key: "reversal", label: "Reversals", type: "range", min: 0.1, max: 3, step: 0.05, value: 0.7, unit: "/s",
    hint: "How often a running cell backs up, with no change in iron." },
  { key: "memory", label: "Memory", type: "range", min: 0.2, max: 5, step: 0.1, value: 1.5, unit: "s",
    hint: "How far back a cell compares: iron now against iron this long ago." },
  { key: "sensitivity", label: "Iron sense", type: "range", min: 0, max: 20, step: 0.5, value: 8,
    hint: "How strongly rising iron makes a cell keep going instead of reversing." },
  { key: "jiggle", label: "Jiggle", type: "range", min: 0, max: 6, step: 0.1, value: 1.5,
    hint: "Brownian motion. 1 = true size for a 2.5 µm rod; the default is a bit stronger so it reads." },
  { key: "bump", label: "Line up on bump", type: "range", min: 0, max: 10, step: 0.5, value: 3,
    hint: "How much two touching rods turn toward each other's direction." },

  { group: "Energy" },
  { key: "stamina", label: "Stamina", type: "range", min: 1, max: 40, step: 1, value: 10, unit: "s",
    hint: "How long a full cell can swim with no iron before it stops." },
  { key: "wake", label: "Wake level", type: "range", min: 0.05, max: 0.9, step: 0.05, value: 0.3,
    hint: "Energy a still cell needs before it starts swimming." },
  { key: "appetite", label: "Appetite", type: "range", min: 0, max: 0.02, step: 0.0005, value: 0.002,
    hint: "How fast a feeding cell uses up a grain." },

  { group: "Iron and flavins" },
  { key: "reach", label: "Iron reach", type: "range", min: 5, max: 150, step: 1, value: 30, unit: "µm",
    hint: "How far a grain's pull reaches (measured: within ~200 µm)." },
  { key: "flavinBoost", label: "Flavin boost", type: "range", min: 0, max: 5, step: 0.1, value: 1,
    hint: "How much the cells' own flavins stretch the reach of a grain." },
  { key: "flavinMake", label: "Flavin release", type: "range", min: 0, max: 3, step: 0.1, value: 1 },
  { key: "flavinFade", label: "Flavin fade", type: "range", min: 0.02, max: 1, step: 0.01, value: 0.15, unit: "/s" },

  { group: "Show" },
  { key: "look", label: "Look", type: "choice", options: [["phase", "Microscope"], ["wild", "Wild Cultures"]], value: "phase" },
  { key: "showHalo", label: "Iron halo", type: "toggle", value: true },
  { key: "showContours", label: "Halo as rings", type: "toggle", value: false },
  { key: "showFlavin", label: "Flavin cloud", type: "toggle", value: true },
  { key: "showStates", label: "Colour by state", type: "toggle", value: false },
];
