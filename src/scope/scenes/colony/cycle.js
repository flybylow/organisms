// Four phases from Wild Cultures (Notion: Life cycle in a clay vessel).
// Starts as a small cluster on a grain; boom is fission + swimming, capped at dish n.
// Lag / boom / shift follow sim time (the Time slider). Sleep and the empty hole
// follow wall-clock time, so they still read when the slider is at 8× or 16×.

export const LABEL = {
  lag: "Lag",
  boom: "Boom",
  shift: "Shift",
  sleep: "Death",
  hole: "Death",
};

const STORY = {
  lag: { motile: 0.02, appetite: 0.0004, flavinMake: 0.25, min: 8 },
  boom: { motile: 0.32, appetite: 0.004, flavinMake: 1, min: 16 },
  shift: { motile: 0.2, appetite: 0.012, flavinMake: 1.6, min: 8, ironEnd: 0.05 },
  sleep: { motile: 0, appetite: 0, flavinMake: 0.08, real: 3 },
  hole: { motile: 0, appetite: 0, flavinMake: 0, real: 3 },
};

export function createStory({ cells, iron, params, restock }) {
  let phase = "lag";
  let age = 0;
  let mark = performance.now();
  let lastCredit = 0;
  apply("lag");

  function apply(id) {
    phase = id;
    age = 0;
    mark = performance.now();
    lastCredit = 0;
    const s = STORY[id];
    params.motileShare = s.motile;
    params.appetite = s.appetite;
    params.flavinMake = s.flavinMake;
    if (id === "sleep") cells.sleepAll();
  }

  // One wall-clock tick per animation frame. Sim steps in the same frame share
  // the same performance.now(), so adding dt/timeScale here would stall.
  function wallTick() {
    const now = performance.now();
    // Many sim steps share one animation frame; without a gate we add the
    // frame delta over and over and sleep finishes in a blink.
    if (now - lastCredit < 8) return 0;
    const real = Math.min(0.1, (now - mark) / 1000);
    mark = now;
    lastCredit = now;
    return real;
  }

  function step(dt) {
    const ending = phase === "sleep" || phase === "hole";
    if (ending) {
      const real = wallTick();
      age += real;
      if (phase === "hole" && real > 0) cells.cull(real, 0.2, 0);
    } else {
      age += dt;
      if (phase === "boom") cells.fission(dt, 3.2);
    }

    const left = iron.remaining();
    if (!ending && cells.nLive === 0) apply("sleep");
    else if (phase === "lag" && age >= STORY.lag.min) apply("boom");
    else if (phase === "boom" && age >= STORY.boom.min) apply("shift");
    // Death waits for the fruit. A timer used to cut them off while grains were still rust.
    else if (phase === "shift" && left <= STORY.shift.ironEnd && age >= STORY.shift.min) apply("sleep");
    else if (phase === "sleep" && age >= STORY.sleep.real) apply("hole");
    else if (phase === "hole" && age >= STORY.hole.real) {
      restock();
      apply("lag");
    }
    return phase;
  }

  return {
    step,
    id: () => phase,
    label: () => LABEL[phase],
    ending: () => phase === "sleep" || phase === "hole",
  };
}
