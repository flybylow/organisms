// Builds the control panel from a scene's parameter list.
//
// A parameter is one of:
//   { key, label, type: "range", min, max, step, value, unit?, rebuild?, hint? }
//   { key, label, type: "toggle", value, rebuild?, hint? }
//   { key, label, type: "choice", options: [[value, label], ...], value, rebuild?, hint? }
//   { group: "Heading" }                       — a small heading between controls
// `rebuild: true` restarts the scene when the value changes (counts, seed, layout).

export function defaultsOf(schema) {
  const out = {};
  for (const p of schema) if (p.key) out[p.key] = p.value;
  return out;
}

export function buildPanel(root, schema, values, onChange) {
  root.replaceChildren();
  for (const p of schema) {
    if (p.group) {
      const h = document.createElement("h3");
      h.textContent = p.group;
      root.append(h);
      continue;
    }
    const row = document.createElement("label");
    row.className = `ctl ctl-${p.type}`;
    if (p.hint) row.title = p.hint;
    const name = document.createElement("span");
    name.className = "ctl-name";
    name.textContent = p.label;

    if (p.type === "range") {
      const out = document.createElement("span");
      out.className = "ctl-value";
      const input = document.createElement("input");
      input.type = "range";
      input.min = p.min;
      input.max = p.max;
      input.step = p.step ?? (p.max - p.min) / 100;
      input.value = values[p.key];
      const show = () => {
        const v = Number(input.value);
        const digits = (String(input.step).split(".")[1] || "").length;
        out.textContent = `${v.toFixed(digits)}${p.unit ? " " + p.unit : ""}`;
      };
      show();
      input.addEventListener("input", () => {
        values[p.key] = Number(input.value);
        show();
        if (!p.rebuild) onChange(p);
      });
      input.addEventListener("change", () => {
        if (p.rebuild) onChange(p);
      });
      const head = document.createElement("span");
      head.className = "ctl-head";
      head.append(name, out);
      row.append(head, input);
    } else if (p.type === "toggle") {
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = Boolean(values[p.key]);
      input.addEventListener("change", () => {
        values[p.key] = input.checked;
        onChange(p);
      });
      row.append(input, name);
    } else if (p.type === "choice") {
      const select = document.createElement("select");
      for (const [value, label] of p.options) {
        const o = document.createElement("option");
        o.value = value;
        o.textContent = label;
        select.append(o);
      }
      select.value = values[p.key];
      select.addEventListener("change", () => {
        values[p.key] = select.value;
        onChange(p);
      });
      row.append(name, select);
    }
    root.append(row);
  }
}
