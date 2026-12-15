/**
 * Tire size math shared by the calculator, the charts, and the tests.
 *
 * Metric overall diameter (inches):
 *   rim + 2 * (widthMm * aspect / 100) / 25.4
 *
 * P, LT, ST, T, and C prefixes are service types. They do not change the geometry.
 * Flotation sizes such as 33x12.50R15 give overall diameter, section width, and rim directly.
 * Numeric commercial sizes such as 11R22.5 omit aspect ratio, so overall diameter
 * comes from the published nominal value in NUMERIC_OVERALL_DIAMETER_IN.
 */

export const MM_PER_INCH = 25.4;
export const INCHES_PER_MILE = 63360;
export const MM_PER_KM = 1_000_000;

/** Nominal overall diameters (inches) for numeric sizes that do not encode aspect ratio. */
export const NUMERIC_OVERALL_DIAMETER_IN = {
  "11R22.5": 41.5,
};

export function parseTireSize(input) {
  if (input == null) return null;
  const raw = String(input).trim();
  if (!raw) return null;
  const s = raw.toUpperCase().replace(/\s+/g, "");

  const flotation = s.match(/^(\d+(?:\.\d+)?)X(\d+(?:\.\d+)?)[R-](\d+(?:\.\d+)?)$/);
  if (flotation) {
    const diameterIn = Number(flotation[1]);
    const widthIn = Number(flotation[2]);
    const rimIn = Number(flotation[3]);
    if (!(diameterIn > rimIn) || !(widthIn > 0) || !(rimIn > 0)) return null;
    const sidewallIn = (diameterIn - rimIn) / 2;
    return finish({
      format: "flotation",
      prefix: "",
      display: `${trimNum(diameterIn)}x${widthIn.toFixed(2)}R${trimNum(rimIn)}`,
      widthMm: widthIn * MM_PER_INCH,
      widthIn,
      aspect: null,
      rimIn,
      sidewallIn,
      sidewallMm: sidewallIn * MM_PER_INCH,
      diameterIn,
      diameterMm: diameterIn * MM_PER_INCH,
    });
  }

  const metric = s.match(/^(P|LT|ST|T|C)?(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)[RDB-](\d+(?:\.\d+)?)$/);
  if (metric) {
    const prefix = metric[1] || "";
    const widthMm = Number(metric[2]);
    const aspect = Number(metric[3]);
    const rimIn = Number(metric[4]);
    if (!(widthMm > 0) || !(aspect > 0) || !(rimIn > 0)) return null;
    const sidewallMm = (widthMm * aspect) / 100;
    const diameterIn = rimIn + (2 * sidewallMm) / MM_PER_INCH;
    const diameterMm = rimIn * MM_PER_INCH + 2 * sidewallMm;
    return finish({
      format: "metric",
      prefix,
      display: `${prefix}${trimNum(widthMm)}/${trimNum(aspect)}R${trimNum(rimIn)}`,
      widthMm,
      widthIn: widthMm / MM_PER_INCH,
      aspect,
      rimIn,
      sidewallMm,
      sidewallIn: sidewallMm / MM_PER_INCH,
      diameterIn,
      diameterMm,
    });
  }

  const numeric = s.match(/^(\d+(?:\.\d+)?)[R-](\d+(?:\.\d+)?)$/);
  if (numeric) {
    const widthIn = Number(numeric[1]);
    const rimIn = Number(numeric[2]);
    const key = `${trimNum(widthIn)}R${trimNum(rimIn)}`;
    const diameterIn = NUMERIC_OVERALL_DIAMETER_IN[key];
    if (diameterIn == null || !(diameterIn > rimIn) || !(widthIn > 0)) return null;
    const sidewallIn = (diameterIn - rimIn) / 2;
    return finish({
      format: "numeric",
      prefix: "",
      display: key,
      widthMm: widthIn * MM_PER_INCH,
      widthIn,
      aspect: null,
      rimIn,
      sidewallIn,
      sidewallMm: sidewallIn * MM_PER_INCH,
      diameterIn,
      diameterMm: diameterIn * MM_PER_INCH,
      nominal: true,
    });
  }

  return null;
}

function finish(partial) {
  const circumferenceIn = Math.PI * partial.diameterIn;
  const circumferenceMm = Math.PI * partial.diameterMm;
  return {
    ...partial,
    circumferenceIn,
    circumferenceMm,
    revsPerMile: INCHES_PER_MILE / circumferenceIn,
    revsPerKm: MM_PER_KM / circumferenceMm,
  };
}

export function compareTires(current, next) {
  const diameter = delta(current.diameterIn, next.diameterIn);
  return {
    diameter,
    sidewall: delta(current.sidewallIn, next.sidewallIn),
    width: delta(current.widthIn, next.widthIn),
    circumference: delta(current.circumferenceIn, next.circumferenceIn),
    revsPerMile: delta(current.revsPerMile, next.revsPerMile),
    revsPerKm: delta(current.revsPerKm, next.revsPerKm),
    within3Percent: Math.abs(diameter.pct) <= 3 + 1e-9,
    speedometerAt60: 60 * (next.diameterIn / current.diameterIn),
  };
}

function delta(base, value) {
  return {
    diff: value - base,
    pct: base === 0 ? null : ((value - base) / base) * 100,
  };
}

export function trimNum(n) {
  return String(Number(n.toFixed(4)));
}

export function formatIn(n, digits = 2) {
  return `${n.toFixed(digits)} in`;
}

export function formatMm(n) {
  return `${Math.round(n)} mm`;
}

export function formatChartDiameter(diameterIn) {
  return `${diameterIn.toFixed(1)}"`;
}
