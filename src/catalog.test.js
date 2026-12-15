import assert from "node:assert/strict";
import { test } from "node:test";
import { RIM_CHARTS } from "./catalog.js";
import { formatChartDiameter, parseTireSize } from "./tire-math.js";

test("every catalog size parses and chart diameters come from the formula", () => {
  assert.ok(RIM_CHARTS.length >= 13);
  const commercial = RIM_CHARTS.find((group) => group.rim === "22.5");
  assert.equal(commercial.commercial, true);
  assert.ok(commercial.sizes.includes("295/75R22.5"));
  assert.ok(commercial.sizes.includes("11R22.5"));

  for (const group of RIM_CHARTS) {
    for (const size of group.sizes) {
      const tire = parseTireSize(size);
      assert.ok(tire, size);
      assert.equal(formatChartDiameter(tire.diameterIn).endsWith('"'), true);
    }
  }

  assert.equal(formatChartDiameter(parseTireSize("225/65R17").diameterIn), '28.5"');
  assert.equal(formatChartDiameter(parseTireSize("155/80R13").diameterIn), '22.8"');
  assert.equal(formatChartDiameter(parseTireSize("11R22.5").diameterIn), '41.5"');
});
