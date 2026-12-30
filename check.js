export const MM = {
  nacl: 58.44, kcl: 74.55, citrateSalt: 294.1, anhydrous: 180.16, monohydrate: 198.17,
  sodium: 22.99, potassium: 39.1, chloride: 35.45, citrate: 189.1,
};
const RANGES = { sodium: [60, 90], glucose: [60, 111], potassium: [15, 25], citrate: [8, 12], chloride: [50, 80] };
const PARTS = Object.keys(RANGES);
const TOTAL = [200, 310];
const SUGAR_LIMIT = 38; // g per litre, any sugar
const MARGIN = 0.02; // "clearly" out of range means more than 2% outside
const ROUNDING = 0.01; // label rounding allowed between glucose and sodium
const MAX_SALT = 20; // g/L; above this a lost decimal point is likely
const MAX_SUGAR = 700; // g/L
const WHO_GRAMS = { nacl: 2.6, kcl: 1.5, citrateSalt: 2.9, glucose: 13.5 }; // per litre

const round = (x) => Math.round(x * 10) / 10;
const show = ([lo, hi]) => (round(lo) === round(hi) ? `${round(lo)}` : `${round(lo)}-${round(hi)}`);

// All values below are [low, high] per litre.
export function check(values) {
  const { basisMl, amounts = {}, sugarPresent = false, otherSalts = false, usesOrsTerm = false, orsTerm = null, unrecognised = false, doubtful = false, notes = [], osmolarity = [] } = values ?? {};
  const reasons = [...notes];
  const perLitre = {};
  const result = (verdict) => ({
    verdict,
    reasons,
    perLitre: Object.fromEntries(Object.entries(perLitre).map(([k, [lo, hi]]) => [k, lo === hi ? round(lo) : [round(lo), round(hi)]])),
    missing: PARTS.filter((p) => !perLitre[p]),
    usesOrsTerm,
    orsTerm,
  });
  if (!(basisMl > 0 && Number.isFinite(basisMl))) return result('cannot_tell');

  const factor = 1000 / basisMl;
  const perL = (key) => {
    const a = amounts[key];
    if (!a || !(a.v >= 0 && Number.isFinite(a.v))) return null;
    return { v: a.v * factor, unit: a.unit, form: a.form };
  };
  const grams = ({ v, unit }) => (unit === 'mg' ? v / 1000 : v);
  const salt = (key) => {
    const a = perL(key);
    if (!a || (a.unit !== 'g' && a.unit !== 'mg')) return null;
    if (grams(a) > MAX_SALT) {
      reasons.push(`The amount for ${key} is implausibly high; it may be misread.`);
      return null;
    }
    return (grams(a) / MM[key]) * 1000;
  };
  const ion = (key) => {
    const a = perL(key);
    if (!a) return null;
    let mmol;
    if (a.unit === 'mmol') mmol = a.v;
    else if (a.unit === 'meq') mmol = key === 'citrate' ? a.v / 3 : a.v;
    else mmol = (grams(a) * 1000) / MM[key];
    if (mmol > 1000) {
      reasons.push(`The amount for ${key} is implausibly high; it may be misread.`);
      return null;
    }
    return mmol;
  };

  // About ten times the WHO amount looks like a lost decimal point.
  let lostDecimal = false;
  for (const [key, who] of Object.entries(WHO_GRAMS)) {
    const a = perL(key);
    if (!a) continue;
    const mass = a.unit === 'mmol' ? (a.v * MM.anhydrous) / 1000 : grams(a);
    if (mass / who >= 9 && mass / who <= 11.1) {
      lostDecimal = true;
      reasons.push(`The amount for ${key} is about ten times the WHO amount; a decimal point may be lost.`);
    }
  }

  let disagrees = false;
  const nacl = salt('nacl');
  const kcl = salt('kcl');
  const cit = salt('citrateSalt');
  const derived = otherSalts ? {} : {
    sodium: nacl !== null && cit !== null ? nacl + 3 * cit : null,
    chloride: nacl !== null && kcl !== null ? nacl + kcl : null,
    potassium: kcl,
    citrate: cit,
  };
  for (const key of ['sodium', 'chloride', 'potassium', 'citrate']) {
    const declared = ion(key);
    const made = derived[key] ?? null;
    if (declared !== null && made !== null && Math.abs(declared - made) > 0.1 * Math.max(declared, made)) {
      reasons.push(`The stated ${key} does not agree with the listed ingredients.`);
      disagrees = true;
      continue;
    }
    const v = declared ?? made;
    if (v !== null) perLitre[key] = [v, v];
  }

  let glucoseG = 0;
  const g = perL('glucose');
  if (g && (g.unit === 'mmol' || g.unit === 'g' || g.unit === 'mg')) {
    const mono = g.form === 'monohydrate';
    const anhydrous = g.form === 'anhydrous';
    const mass = g.unit === 'mmol' ? (g.v * MM.anhydrous) / 1000 : grams(g);
    if (mass > MAX_SUGAR) reasons.push('The amount for glucose is implausibly high; it may be misread.');
    else {
      glucoseG = mass;
      perLitre.glucose = g.unit === 'mmol' ? [g.v, g.v] : [
        (mass / (anhydrous ? MM.anhydrous : MM.monohydrate)) * 1000,
        (mass / (mono ? MM.monohydrate : MM.anhydrous)) * 1000,
      ];
    }
  }

  const [total, sucrose, added] = ['sugar', 'sucrose', 'addedSugar'].map((key) => {
    const a = perL(key);
    const mass = a ? grams(a) : 0;
    return mass > MAX_SUGAR ? 0 : mass;
  });
  const sugarG = Math.max(total, added, glucoseG + sucrose);
  // A "sugars" line no bigger than the glucose is taken to be that glucose.
  const extraSugar = sucrose > 0 || added > 0 || (sugarPresent && !(total > 0 && glucoseG > 0 && total <= glucoseG * 1.05));

  let failed = false;
  let passed = 0;
  if (sugarG > SUGAR_LIMIT) {
    failed = true;
    reasons.push(`Sugar is ${round(sugarG)} g per litre; more than ${SUGAR_LIMIT} g per litre does not match.`);
  }
  for (const part of PARTS) {
    const value = perLitre[part];
    if (!value) continue;
    let [min, max] = RANGES[part];
    let minHigh = min;
    if (part === 'glucose' && perLitre.sodium) [min, minHigh] = perLitre.sodium;
    const slack = part === 'glucose' && perLitre.sodium ? ROUNDING : 0;
    const [lo, hi] = value;
    const range = part === 'glucose' ? `at least the sodium level and at most ${max}` : `${min}-${max}`;
    if (hi < min * (1 - MARGIN) || lo > max * (1 + MARGIN)) {
      failed = true;
      reasons.push(`${part} is ${show(value)} mmol/L; WHO range is ${range}.`);
    } else if (lo >= minHigh * (1 - slack) - 1e-9 && hi <= max + 1e-9) passed++;
    else reasons.push(`${part} is ${show(value)} mmol/L, too close to the limit or uncertain (WHO range ${range}).`);
  }

  const known = PARTS.filter((p) => perLitre[p]);
  const sum = [0, 1].map((i) => known.reduce((s, p) => s + perLitre[p][i], 0));
  const complete = known.length === PARTS.length;
  let totalOk = false;
  if (sum[0] > TOTAL[1] * (1 + MARGIN) || (complete && !extraSugar && sum[1] < TOTAL[0] * (1 - MARGIN))) {
    failed = true;
    reasons.push(`Total of the listed substances is ${show(sum)} mmol/L; WHO range is ${TOTAL.join('-')}.`);
  } else totalOk = complete && sum[0] >= TOTAL[0] && sum[1] <= TOTAL[1];

  // The pre-2002 WHO standard formula sits on the limits, so name it instead of saying "too close".
  const older = { sodium: 90, potassium: 20, chloride: 80, citrate: 10, glucose: 111 };
  if (complete && !extraSugar && !otherSalts && PARTS.every((p) => perLitre[p].every((v) => Math.abs(v - older[p]) <= 1))) {
    failed = true;
    reasons.length = 0;
    reasons.push('This is the older WHO standard formula (about 311 mOsm/L). WHO now recommends the reduced-osmolarity formula (245 mOsm/L).');
  }

  if (doubtful || lostDecimal || disagrees) return result('cannot_tell');
  if (failed) return result('does_not_match');
  if (extraSugar) reasons.push('Sugar other than glucose, or of unstated type, is listed.');
  if (otherSalts) reasons.push('Salts outside the WHO formula are listed.');
  // A stated osmolarity must be in range and agree with the amounts.
  const osmolarityOk = osmolarity.every((o) => o >= TOTAL[0] && o <= TOTAL[1] && !(complete && Math.abs(o - (sum[0] + sum[1]) / 2) > 0.1 * o));
  if (!osmolarityOk) reasons.push('The stated osmolarity is out of range or does not agree with the amounts.');
  const missing = PARTS.filter((p) => !perLitre[p]);
  if (missing.length) reasons.push(`Not known from the label: ${missing.join(', ')}.`);
  return result(passed === PARTS.length && totalOk && !extraSugar && !otherSalts && !unrecognised && osmolarityOk ? 'matches' : 'cannot_tell');
}
