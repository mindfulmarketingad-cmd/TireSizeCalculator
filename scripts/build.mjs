import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { DIAMETER_BANDS, RIM_CHARTS } from "../src/catalog.js";
import { SITE_URL } from "../src/site.js";
import { formatChartDiameter, parseTireSize } from "../src/tire-math.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tests = spawnSync(process.execPath, ["--test", "src/tire-math.test.js", "src/catalog.test.js"], { cwd: root, stdio: "inherit" });
if (tests.status !== 0) process.exit(tests.status ?? 1);

const charts = renderCharts();
const htmlPath = join(root, "index.html");
let html = readFileSync(htmlPath, "utf8");
if (!html.includes("<!-- CHARTS:START -->") || !html.includes("<!-- CHARTS:END -->")) {
  throw new Error("Chart markers missing from index.html");
}
html = html.replace(/<!-- CHARTS:START -->[\s\S]*?<!-- CHARTS:END -->/, `<!-- CHARTS:START -->\n${charts}\n    <!-- CHARTS:END -->`);
writeFileSync(htmlPath, html);
const base = SITE_URL.replace(/\/$/, "");
const stamped = html.replaceAll("__SITE_URL__", base);

const dist = join(root, "dist");
mkdirSync(dist, { recursive: true });
mkdirSync(join(dist, "css"), { recursive: true });
mkdirSync(join(dist, "js"), { recursive: true });
mkdirSync(join(dist, "src"), { recursive: true });
writeFileSync(join(dist, "index.html"), stamped);
copyFileSync(join(root, "css/styles.css"), join(dist, "css/styles.css"));
copyFileSync(join(root, "js/app.js"), join(dist, "js/app.js"));
copyFileSync(join(root, "src/tire-math.js"), join(dist, "src/tire-math.js"));
mkdirSync(join(root, "public"), { recursive: true });
for (const file of ["ads.txt", "robots.txt", "favicon.svg", "sitemap.xml"]) {
  const source = join(root, "public", file);
  if (existsSync(source)) copyFileSync(source, join(dist, file));
}
writeFileSync(join(dist, "sitemap.xml"), sitemap(SITE_URL));
writeFileSync(join(root, "public/sitemap.xml"), sitemap(SITE_URL));
writeFileSync(join(dist, "robots.txt"), robots(SITE_URL));
writeFileSync(join(root, "public/robots.txt"), robots(SITE_URL));
console.log("Built dist/ and refreshed charts.");

function renderCharts() {
  const parsed = [];
  const rimBlocks = RIM_CHARTS.map((group) => {
    const items = group.sizes.map((size) => {
      const tire = parseTireSize(size);
      if (!tire) throw new Error(`Unparsed catalog size: ${size}`);
      parsed.push(tire);
      const href = `./?size=${encodeURIComponent(tire.display)}#calculator`;
      return `<li><a href="${href}">${escapeHtml(tire.display)}<span>${formatChartDiameter(tire.diameterIn)}</span></a></li>`;
    });
    const title = group.commercial ? `${group.rim}" commercial` : `${group.rim}" rims`;
    return `<section class="chart-block" id="rim-${group.rim.replace(".", "-")}" aria-labelledby="rim-label-${group.rim.replace(".", "-")}">
      <h3 class="rim-head" id="rim-label-${group.rim.replace(".", "-")}">${title}</h3>
      <ul class="chart-list">${items.join("")}</ul>
    </section>`;
  }).join("\n");

  const options = RIM_CHARTS.map((group) => {
    const id = `rim-${group.rim.replace(".", "-")}`;
    const label = group.commercial ? `${group.rim} inch commercial` : `${group.rim} inch rims`;
    return `<option value="#${id}">${label}</option>`;
  }).join("");

  const diameterBlocks = DIAMETER_BANDS.map((band) => {
    const hits = parsed
      .filter((tire) => tire.diameterIn >= band.min && tire.diameterIn < band.max)
      .sort((a, b) => a.diameterIn - b.diameterIn || a.display.localeCompare(b.display));
    if (!hits.length) return "";
    const items = hits.map((tire) => {
      const href = `./?size=${encodeURIComponent(tire.display)}#calculator`;
      return `<li><a href="${href}">${escapeHtml(tire.display)}<span>${formatChartDiameter(tire.diameterIn)}</span></a></li>`;
    });
    return `<section class="chart-block" id="diameter-${band.label}" aria-labelledby="diameter-label-${band.label}">
      <h3 class="rim-head" id="diameter-label-${band.label}">About ${band.label}" overall</h3>
      <ul class="chart-list">${items.join("")}</ul>
    </section>`;
  }).join("\n");

  return `<section id="charts-by-wheel">
      <h2>Tire size charts by wheel size</h2>
      <p>Each diameter is calculated with the same formula as the calculator. Choose a size to open it above.</p>
      <div class="wheel-jump">
        <label for="wheel-jump">Jump to a wheel size</label>
        <select id="wheel-jump">
          <option value="">Choose a rim</option>
          ${options}
        </select>
      </div>
      ${rimBlocks}
    </section>
    <section id="charts-by-diameter">
      <h2>Tire size chart by diameter</h2>
      <p>These groups collect catalog sizes whose calculated overall diameter falls near 28, 29, 30, 31, 32, 33, 34, 35, or 37 inches. A 265/70R17 is 31.6 inches and sits with the 31 inch group. A 33x12.50R15 is exactly 33 inches.</p>
      ${diameterBlocks}
    </section>`;
}

function robots(siteUrl) {
  const base = siteUrl.replace(/\/$/, "");
  return `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`;
}

function sitemap(siteUrl) {
  const base = siteUrl.replace(/\/$/, "");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${base}/</loc>
  </url>
</urlset>
`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[ch]);
}
