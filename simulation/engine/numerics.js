// Internal binary64 primitives, v1.1 §§4,6. Inputs here have already been validated.
export function agm(y) {
  let x = 1;
  for (let i = 0; i < 64; i++) {
    [x, y] = [(x + y) / 2, Math.sqrt(x * y)];
    if (Math.abs(x - y) <= 8 * Number.EPSILON * Math.max(x, y)) return x;
  }
  return NaN; // caller maps failure to NUMERICAL_FAILURE
}

export function ellipticRatio(k) {
  return agm(k) / agm(Math.sqrt((1 - k) * (1 + k)));
}

export function sinhRatio(a, b) {
  return Math.exp(a - b) * (-Math.expm1(-2 * a)) / (-Math.expm1(-2 * b));
}

// Positive finite IEEE-754 values have the same ordering as unsigned ranks.
// P is nondecreasing, Q nonincreasing. Each search needs fewer than 64 halvings.
export function boundaries([min, max], P, Q) {
  if (!P(max) || !Q(min)) return null;
  const view = new DataView(new ArrayBuffer(8));
  function rank(x) {
    view.setFloat64(0, x);
    return view.getBigUint64(0);
  }
  function value(n) {
    view.setBigUint64(0, n);
    return view.getFloat64(0);
  }
  function search(first) {
    let a = rank(min), b = rank(max);
    while (a < b) {
      const m = (a + b + (first ? 0n : 1n)) >> 1n;
      if (first ? P(value(m)) : !Q(value(m))) b = first ? m : m - 1n;
      else a = first ? m + 1n : m;
    }
    return value(a);
  }
  const lo = search(true), hi = search(false);
  return lo <= hi ? [lo, hi] : null;
}

// §6. Candidate.r is signed. Never use it to rank solutions.
export const rootTolerance = 1e-9;
export function preferred(a,b) {
  const x = Math.abs(a.r), y = Math.abs(b.r);
  return x < y || (x === y && a.d < b.d) ? a : b;
}
export function interiorAccepted(candidate, bracketWidth) {
  return candidate.r === 0 ||
    (Math.abs(candidate.r) <= rootTolerance && bracketWidth <= 1e-10);
}
