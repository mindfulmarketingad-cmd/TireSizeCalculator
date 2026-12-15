import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MM_PER_INCH,
  compareTires,
  formatChartDiameter,
  parseTireSize,
} from "./tire-math.js";

function metricDiameter(widthMm, aspect, rimIn) {
  return rimIn + (2 * (widthMm * aspect / 100)) / MM_PER_INCH;
}

test("265/70R17 matches the diameter formula exactly", () => {
  const tire = parseTireSize("265/70R17");
  const expected = metricDiameter(265, 70, 17);
  assert.equal(tire.diameterIn, expected);
  assert.equal(tire.diameterIn, 17 + 371 / 25.4);
  assert.equal(tire.sidewallMm, 185.5);
  assert.equal(tire.widthMm, 265);
  assert.equal(tire.rimIn, 17);
  assert.equal(tire.display, "265/70R17");
});

test("225/65R17 is the familiar 28.5 inch overall diameter", () => {
  const tire = parseTireSize("225/65R17");
  assert.equal(tire.diameterIn, metricDiameter(225, 65, 17));
  assert.equal(formatChartDiameter(tire.diameterIn), '28.5"');
});

test("P and LT prefixes do not change dimensions", () => {
  const plain = parseTireSize("225/65R17");
  const pMetric = parseTireSize("p225/65r17");
  assert.equal(pMetric.diameterIn, plain.diameterIn);
  assert.equal(pMetric.widthMm, plain.widthMm);
  assert.equal(pMetric.sidewallMm, plain.sidewallMm);
  assert.equal(pMetric.prefix, "P");
  assert.equal(pMetric.display, "P225/65R17");

  const lt = parseTireSize("LT265/75R16");
  const base = parseTireSize("265/75R16");
  assert.equal(lt.diameterIn, base.diameterIn);
  assert.equal(lt.diameterIn, metricDiameter(265, 75, 16));
  assert.equal(lt.prefix, "LT");
  assert.equal(lt.display, "LT265/75R16");
});

test("flotation 33x12.50R15 uses overall diameter, width, and rim", () => {
  const tire = parseTireSize("33x12.50R15");
  assert.equal(tire.format, "flotation");
  assert.equal(tire.diameterIn, 33);
  assert.equal(tire.widthIn, 12.5);
  assert.equal(tire.rimIn, 15);
  assert.equal(tire.sidewallIn, 9);
  assert.equal(tire.display, "33x12.50R15");
  assert.ok(Math.abs(tire.diameterMm - 33 * 25.4) < 1e-10);
});

test("33X12.5-15 is accepted as the same flotation size", () => {
  const tire = parseTireSize("33X12.5-15");
  assert.equal(tire.diameterIn, 33);
  assert.equal(tire.widthIn, 12.5);
  assert.equal(tire.rimIn, 15);
});

test("11R22.5 uses the published 41.5 inch overall diameter", () => {
  const tire = parseTireSize("11R22.5");
  assert.equal(tire.format, "numeric");
  assert.equal(tire.diameterIn, 41.5);
  assert.equal(tire.widthIn, 11);
  assert.equal(tire.rimIn, 22.5);
  assert.equal(tire.sidewallIn, (41.5 - 22.5) / 2);
  assert.equal(tire.nominal, true);
});

test("commercial metric 295/75R22.5 follows the same formula", () => {
  const tire = parseTireSize("295/75R22.5");
  assert.equal(tire.diameterIn, metricDiameter(295, 75, 22.5));
  assert.equal(tire.rimIn, 22.5);
  assert.equal(tire.widthMm, 295);
});

test("circumference and revolutions are derived from diameter", () => {
  const tire = parseTireSize("265/70R17");
  const circumferenceIn = Math.PI * tire.diameterIn;
  const circumferenceMm = Math.PI * tire.diameterMm;
  assert.ok(Math.abs(tire.circumferenceIn - circumferenceIn) < 1e-10);
  assert.ok(Math.abs(tire.circumferenceMm - circumferenceMm) < 1e-9);
  assert.ok(Math.abs(tire.revsPerMile - 63360 / circumferenceIn) < 1e-10);
  assert.ok(Math.abs(tire.revsPerKm - 1_000_000 / circumferenceMm) < 1e-8);
});

test("compare reports difference, percent, the 3% guideline, and speedometer error", () => {
  const current = parseTireSize("265/70R17");
  const next = parseTireSize("275/70R17");
  const cmp = compareTires(current, next);
  const pct = ((next.diameterIn - current.diameterIn) / current.diameterIn) * 100;
  assert.ok(Math.abs(cmp.diameter.pct - pct) < 1e-10);
  assert.ok(Math.abs(cmp.diameter.diff - (next.diameterIn - current.diameterIn)) < 1e-12);
  assert.equal(cmp.within3Percent, true);
  assert.ok(pct > 0 && pct < 3);
  assert.ok(Math.abs(cmp.speedometerAt60 - 60 * (next.diameterIn / current.diameterIn)) < 1e-10);

  const bigger = parseTireSize("285/70R17");
  const outside = compareTires(current, bigger);
  const outsidePct = ((bigger.diameterIn - current.diameterIn) / current.diameterIn) * 100;
  assert.ok(outsidePct > 3);
  assert.equal(outside.within3Percent, false);
});

test("whitespace is ignored and junk is rejected", () => {
  assert.equal(parseTireSize("  lt265 / 75 r16 ").display, "LT265/75R16");
  assert.equal(parseTireSize(""), null);
  assert.equal(parseTireSize("abc"), null);
  assert.equal(parseTireSize("33x12.50R40"), null);
  assert.equal(parseTireSize("12R22.5"), null);
});
