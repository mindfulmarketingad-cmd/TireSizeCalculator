import { compareTires, parseTireSize } from "../src/tire-math.js";

const WIDTHS = [135, 145, 155, 165, 175, 185, 195, 205, 215, 225, 235, 245, 255, 265, 275, 285, 295, 305, 315, 325, 335, 345, 355];
const ASPECTS = [25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90];
const RIMS = [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 22.5, 23, 24];

const POPULAR = ["225/65R17", "265/70R17", "LT265/75R16", "33x12.50R15", "275/55R20", "35x12.50R17"];

const els = {
  tabCalc: document.getElementById("tab-calc"),
  tabCompare: document.getElementById("tab-compare"),
  panelCalc: document.getElementById("panel-calc"),
  panelCompare: document.getElementById("panel-compare"),
  size: document.getElementById("size"),
  width: document.getElementById("width"),
  aspect: document.getElementById("aspect"),
  rim: document.getElementById("rim"),
  newSize: document.getElementById("new-size"),
  newWidth: document.getElementById("new-width"),
  newAspect: document.getElementById("new-aspect"),
  newRim: document.getElementById("new-rim"),
  results: document.getElementById("results"),
  visual: document.getElementById("visual"),
  shopLabel: document.getElementById("shop-label"),
  quick: document.getElementById("quick-sizes"),
  form: document.getElementById("calc-form"),
};

fillSelect(els.width, WIDTHS, "mm");
fillSelect(els.newWidth, WIDTHS, "mm");
fillSelect(els.aspect, ASPECTS, "");
fillSelect(els.newAspect, ASPECTS, "");
fillSelect(els.rim, RIMS, "in");
fillSelect(els.newRim, RIMS, "in");

POPULAR.forEach((size) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = size;
  button.addEventListener("click", () => {
    els.size.value = size;
    showTab("calc");
    render({ scroll: false });
    els.size.focus();
  });
  els.quick.appendChild(button);
});

const params = new URLSearchParams(location.search);
els.size.value = params.get("size") || "265/70R17";
els.newSize.value = params.get("new") || "275/70R17";
showTab(params.get("new") ? "compare" : "calc");

els.tabCalc.addEventListener("click", () => showTab("calc"));
els.tabCompare.addEventListener("click", () => showTab("compare"));
els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  render({ scroll: true });
});
[els.size, els.newSize].forEach((input) => {
  input.addEventListener("input", () => render({ scroll: false }));
});
wireSelects(els.width, els.aspect, els.rim, els.size);
wireSelects(els.newWidth, els.newAspect, els.newRim, els.newSize);

render({ scroll: false });

const wheelJump = document.getElementById("wheel-jump");
if (wheelJump) {
  wheelJump.addEventListener("change", () => {
    if (!wheelJump.value) return;
    const target = document.querySelector(wheelJump.value);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function fillSelect(select, values, unit) {
  const blank = document.createElement("option");
  blank.value = "";
  blank.textContent = "—";
  select.appendChild(blank);
  values.forEach((value) => {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = unit ? `${value} ${unit}` : String(value);
    select.appendChild(option);
  });
}

function wireSelects(width, aspect, rim, text) {
  [width, aspect, rim].forEach((select) => {
    select.addEventListener("change", () => {
      if (!width.value || !aspect.value || !rim.value) return;
      text.value = `${width.value}/${aspect.value}R${rim.value}`;
      render({ scroll: false });
    });
  });
}

function showTab(which) {
  const compare = which === "compare";
  els.tabCalc.setAttribute("aria-selected", String(!compare));
  els.tabCompare.setAttribute("aria-selected", String(compare));
  els.panelCompare.hidden = !compare;
  document.getElementById("size-panels").classList.toggle("is-comparing", compare);
  els.tabCalc.tabIndex = compare ? -1 : 0;
  els.tabCompare.tabIndex = compare ? 0 : -1;
  render({ scroll: false });
}

function activeMode() {
  return els.tabCompare.getAttribute("aria-selected") === "true" ? "compare" : "calc";
}

function syncSelects(text, width, aspect, rim) {
  const tire = parseTireSize(text.value);
  if (!tire || tire.format !== "metric") {
    width.value = "";
    aspect.value = "";
    rim.value = "";
    return tire;
  }
  setIfPresent(width, tire.widthMm);
  setIfPresent(aspect, tire.aspect);
  setIfPresent(rim, tire.rimIn);
  return tire;
}

function setIfPresent(select, value) {
  const next = String(value);
  select.value = [...select.options].some((option) => option.value === next) ? next : "";
}

function render({ scroll }) {
  const mode = activeMode();
  const current = syncSelects(els.size, els.width, els.aspect, els.rim);
  const next = syncSelects(els.newSize, els.newWidth, els.newAspect, els.newRim);
  const url = new URL(location.href);
  url.searchParams.set("size", els.size.value.trim());
  if (mode === "compare") url.searchParams.set("new", els.newSize.value.trim());
  else url.searchParams.delete("new");
  history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);

  if (!current) {
    els.results.innerHTML = `<p class="error" role="alert">Enter a size such as 265/70R17, P225/65R17, LT265/75R16, or 33x12.50R15.</p>`;
    els.visual.innerHTML = "";
    els.shopLabel.textContent = "Shop this size";
    return;
  }

  if (mode === "compare") {
    if (!next) {
      els.results.innerHTML = `<p class="error" role="alert">Enter a second size to compare. Try 275/70R17 or 33x12.50R15.</p>`;
      els.visual.innerHTML = "";
      return;
    }
    const cmp = compareTires(current, next);
    els.results.innerHTML = comparisonHtml(current, next, cmp);
    els.visual.innerHTML = tireSvg([
      { label: "Current", tire: current },
      { label: "New", tire: next },
    ]);
    els.shopLabel.textContent = `Shop this size (${next.display})`;
  } else {
    els.results.innerHTML = singleHtml(current);
    els.visual.innerHTML = tireSvg([{ label: current.display, tire: current }]);
    els.shopLabel.textContent = `Shop this size (${current.display})`;
  }

  if (scroll) {
    els.results.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function singleHtml(tire) {
  return `
    <h2>Results for ${escapeHtml(tire.display)}</h2>
    ${nominalNote(tire)}
    <table>
      <caption class="hint">Overall size calculated from the sidewall and rim.</caption>
      <thead><tr><th scope="col">Measurement</th><th scope="col">Inches</th><th scope="col">Millimetres</th></tr></thead>
      <tbody>
        ${row("Overall diameter", tire.diameterIn, tire.diameterMm)}
        ${row("Sidewall height", tire.sidewallIn, tire.sidewallMm)}
        ${row("Section width", tire.widthIn, tire.widthMm)}
        ${row("Circumference", tire.circumferenceIn, tire.circumferenceMm)}
        <tr><th scope="row">Revolutions per mile</th><td colspan="2">${Math.round(tire.revsPerMile)}</td></tr>
        <tr><th scope="row">Revolutions per kilometre</th><td colspan="2">${Math.round(tire.revsPerKm)}</td></tr>
      </tbody>
    </table>`;
}

function comparisonHtml(current, next, cmp) {
  const flagClass = cmp.within3Percent ? "ok" : "warn";
  const flagText = cmp.within3Percent
    ? `Within the commonly cited +/- 3% diameter guideline (${signed(cmp.diameter.pct, 1)}%).`
    : `Outside the commonly cited +/- 3% diameter guideline (${signed(cmp.diameter.pct, 1)}%). Check clearance, load index, and speed rating before you buy.`;
  return `
    <h2>${escapeHtml(current.display)} vs ${escapeHtml(next.display)}</h2>
    ${nominalNote(current)}${nominalNote(next)}
    <p class="flag ${flagClass}">${flagText}</p>
    <p class="speedo">When the speedometer reads 60 mph, the actual speed is <strong>${cmp.speedometerAt60.toFixed(1)} mph</strong>.</p>
    <table class="compare-table">
      <caption class="hint">Difference is new size minus current size.</caption>
      <thead>
        <tr>
          <th scope="col">Measurement</th>
          <th scope="col">Current</th>
          <th scope="col">New</th>
          <th scope="col">Difference</th>
          <th scope="col">%</th>
        </tr>
      </thead>
      <tbody>
        ${cmpRow("Diameter", current.diameterIn, next.diameterIn, cmp.diameter, " in")}
        ${cmpRow("Sidewall", current.sidewallIn, next.sidewallIn, cmp.sidewall, " in")}
        ${cmpRow("Section width", current.widthIn, next.widthIn, cmp.width, " in")}
        ${cmpRow("Circumference", current.circumferenceIn, next.circumferenceIn, cmp.circumference, " in")}
        ${cmpRow("Revs / mile", current.revsPerMile, next.revsPerMile, cmp.revsPerMile, "")}
        ${cmpRow("Revs / km", current.revsPerKm, next.revsPerKm, cmp.revsPerKm, "")}
      </tbody>
    </table>`;
}

function row(label, inches, mm) {
  return `<tr><th scope="row">${label}</th><td>${inches.toFixed(2)} in</td><td>${Math.round(mm)} mm</td></tr>`;
}

function cmpRow(label, a, b, delta, unit) {
  const digits = unit ? 2 : 0;
  const fmt = (n) => (unit ? n.toFixed(digits) : String(Math.round(n)));
  return `<tr>
    <th scope="row">${label}</th>
    <td data-label="Current">${fmt(a)}${unit}</td>
    <td data-label="New">${fmt(b)}${unit}</td>
    <td data-label="Difference">${signed(delta.diff, digits)}${unit}</td>
    <td data-label="%">${signed(delta.pct, 1)}%</td>
  </tr>`;
}

function nominalNote(tire) {
  if (!tire.nominal) return "";
  return `<p class="note">${escapeHtml(tire.display)} does not include an aspect ratio. Diameter uses the published nominal ${tire.diameterIn.toFixed(1)} in.</p>`;
}

function signed(n, digits) {
  const value = n.toFixed(digits);
  return n > 0 ? `+${value}` : value;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[ch]);
}

function tireSvg(items) {
  const maxD = Math.max(...items.map((item) => item.tire.diameterIn));
  const height = 430;
  const slot = 300;
  const width = slot * items.length;
  const ground = 300;
  const scale = 200 / maxD;
  const parts = items.map((item, index) => {
    const tire = item.tire;
    const cx = slot * index + slot / 2;
    const outer = (tire.diameterIn / 2) * scale;
    const rim = (tire.rimIn / 2) * scale;
    const cy = ground - outer;
    const top = cy - outer;
    const sideTop = cy - rim;
    const dimX = Math.min(cx + outer + 10, slot * index + slot - 16);
    return `
      <g>
        <circle cx="${cx}" cy="${cy}" r="${outer.toFixed(2)}" fill="#2a313c" />
        <circle cx="${cx}" cy="${cy}" r="${Math.max(rim + 4, outer - 10).toFixed(2)}" fill="#3d4654" />
        <circle cx="${cx}" cy="${cy}" r="${rim.toFixed(2)}" fill="#d5dbe3" stroke="#8b97a6" />
        <circle cx="${cx}" cy="${cy}" r="${Math.max(6, rim * 0.28).toFixed(2)}" fill="#8b97a6" />
        <line x1="${dimX.toFixed(2)}" y1="${top.toFixed(2)}" x2="${dimX.toFixed(2)}" y2="${(cy + outer).toFixed(2)}" stroke="#1457a6" stroke-width="2" />
        <line x1="${(dimX - 6).toFixed(2)}" y1="${top.toFixed(2)}" x2="${(dimX + 6).toFixed(2)}" y2="${top.toFixed(2)}" stroke="#1457a6" stroke-width="2" />
        <line x1="${(dimX - 6).toFixed(2)}" y1="${(cy + outer).toFixed(2)}" x2="${(dimX + 6).toFixed(2)}" y2="${(cy + outer).toFixed(2)}" stroke="#1457a6" stroke-width="2" />
        <line x1="${(cx - rim).toFixed(2)}" y1="${sideTop.toFixed(2)}" x2="${(cx - rim).toFixed(2)}" y2="${top.toFixed(2)}" stroke="#0b5e2c" stroke-width="2" />
        <text x="${cx}" y="${(cy + 4).toFixed(2)}" text-anchor="middle" fill="#14202b" font-size="12" font-family="Segoe UI, system-ui, sans-serif">${trimRim(tire.rimIn)} in rim</text>
        <text x="${cx}" y="${(ground + 24).toFixed(2)}" text-anchor="middle" fill="#14202b" font-size="15" font-weight="700" font-family="Segoe UI, system-ui, sans-serif">${escapeHtml(item.label)}</text>
        <text x="${cx}" y="${(ground + 44).toFixed(2)}" text-anchor="middle" fill="#3a4b5c" font-size="13" font-family="Segoe UI, system-ui, sans-serif">${escapeHtml(tire.display)}</text>
        <text x="${cx}" y="${(ground + 66).toFixed(2)}" text-anchor="middle" fill="#0c335f" font-size="13" font-family="Segoe UI, system-ui, sans-serif">${tire.diameterIn.toFixed(1)} in overall diameter</text>
        <text x="${cx}" y="${(ground + 84).toFixed(2)}" text-anchor="middle" fill="#0b5e2c" font-size="13" font-family="Segoe UI, system-ui, sans-serif">${tire.sidewallIn.toFixed(1)} in sidewall</text>
        <text x="${cx}" y="${(ground + 102).toFixed(2)}" text-anchor="middle" fill="#14202b" font-size="13" font-family="Segoe UI, system-ui, sans-serif">${trimRim(tire.rimIn)} in rim</text>
      </g>`;
  });
  const label = items.map((item) => `${item.label} ${item.tire.display}, ${item.tire.diameterIn.toFixed(1)} inch overall diameter`).join("; ");
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(label)}">
    <line x1="10" y1="${ground}" x2="${width - 10}" y2="${ground}" stroke="#c5d0dc" />
    ${parts.join("")}
  </svg>`;
}

function trimRim(n) {
  return Number.isInteger(n) ? String(n) : String(n);
}
