// Pure geometry shared by the browser and the Node tests.
(() => {
  'use strict';

  const {
    sin,
    cos,
    acos,
    asin,
    sqrt,
    PI
  } = Math;
  const rad = PI / 180;
  // Nominal visible limits for spherical drops in white light. The secondary
  // spectrum runs from inner red to outer violet. The third is centered on the Sun.
  const primary = 42,
    secondary = 51,
    secondaryLimit = 54.5,
    tertiary = 42;

  // Project a sightline on a vertical sheet one unit from the observer.
  // Inputs are cone radius, rotation about its axis, and solar elevation in radians.
  // Returned lateral position and height are in units of observer distance.

  function toCurtain(radius, az, a) {
    const x = cos(radius) * cos(a) + sin(radius) * cos(az) * sin(a);
    return [sin(radius) * sin(az) / x, (sin(radius) * cos(az) * cos(a) - cos(radius) * sin(a)) / x];
  }

  // k is the number of internal reflections. The caustic occurs at stationary
  // total deviation. Consecutive hits advance by pi - 2r around the drop.

  function dropletRay(k, n) {
    const i = acos(sqrt((n * n - 1) / ((k + 1) ** 2 - 1)));
    const refracted = asin(sin(i) / n);
    const sign = k === 1 ? 1 : -1;
    const u = [0, 15, 25, -20][k] * rad;
    const contacts = Array.from({
      length: k + 2
    }, (_, j) => u + sign * (PI + i + j * (PI - 2 * refracted)));
    const out = u + sign * (k * PI + 2 * i - 2 * (k + 1) * refracted);
    return {
      i,
      refracted,
      u,
      contacts,
      out
    };
  }
  const api = Object.freeze({
    primary,
    secondary,
    secondaryLimit,
    tertiary,
    toCurtain,
    dropletRay
  });
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    globalThis.RainbowOptics = api;
  }
})();
