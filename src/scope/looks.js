// Colour sets for the microscope. A scene reads the current look when it draws.
// "phase" imitates the phase-contrast clips (grey field, dark cells with a light rim).
// "wild" follows the Wild Cultures board (dark ground, pale rose cells, rust iron).

export const LOOKS = {
  phase: {
    label: "Microscope",
    background: "#0b0b0b",
    floor: "#8c8f8a",
    floorEdge: "#5d605c",
    cell: "#1f211f",
    cellRim: "#d9dcd5",
    cellRimOpacity: 0.5,
    ironFresh: "#7a4a2c",
    ironSpent: "#5a5c58",
    halo: "#c9b48e",
    haloStrength: 0.3,
    flavin: "#c8e06a",
    flavinStrength: 0.25,
    contour: "#2c2e2b",
    ink: "#f1efe9",
  },
  wild: {
    label: "Wild Cultures",
    background: "#0b0a09",
    floor: "#1b1815",
    floorEdge: "#100e0c",
    cell: "#ecd3c8",
    cellRim: "#ecd3c8",
    cellRimOpacity: 0.12,
    ironFresh: "#c0582c",
    ironSpent: "#6f6a62",
    halo: "#c67b4e",
    haloStrength: 0.55,
    flavin: "#b9d65a",
    flavinStrength: 0.35,
    contour: "#c67b4e",
    ink: "#f3efe6",
  },
};

// Colours used when cells are coloured by what they are doing.
export const STATE_COLOURS = {
  still: "#6b6b67",
  forward: "#6fb0e0",
  reverse: "#e0a03c",
  flick: "#f4f1e8",
  feeding: "#d9533a",
};
