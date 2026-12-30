// Numbers the person typed or confirmed from the packet. The photo only suggests them.
import { check } from './check.js';

export const FIELDS = {
  grams: ['nacl', 'kcl', 'citrateSalt', 'glucose'], // one sachet in 1 litre
  litre: ['sodium', 'potassium', 'chloride', 'citrate', 'glucose'], // mmol per litre
  drink: ['sodium', 'potassium', 'chloride', 'sugar'], // mg (sugar g) per 100 ml
};
export const NAMES = { nacl: 'Sodium chloride', kcl: 'Potassium chloride', citrateSalt: 'Sodium citrate', glucose: 'Glucose / dextrose' };

// A 1 litre sachet never holds this many grams; a WHO-style mmol table never has numbers this small.
function wrongBoxes(type, amounts) {
  const v = (k) => amounts[k]?.v;
  if (type === 'grams' && (['nacl', 'kcl', 'citrateSalt'].some((k) => v(k) >= 9) || v('glucose') >= 60)) {
    return 'These look like mmol per litre numbers, not grams. Change the list above the boxes to "Table in mmol per litre".';
  }
  if (type === 'litre' && v('sodium') > 0 && v('sodium') < 10 && v('glucose') > 0 && v('glucose') < 25) {
    return 'These look like grams, not mmol per litre. Change the list above the boxes to "Sachet in grams".';
  }
  return null;
}

export function checkNumbers(type, values, confirmed, read = {}) {
  const amounts = {};
  for (const key of FIELDS[type]) {
    const v = Number(String(values[key] ?? '').trim() || NaN);
    if (!(v >= 0 && Number.isFinite(v))) continue;
    const unit = type === 'litre' ? 'mmol' : type === 'grams' || key === 'sugar' ? 'g' : 'mg';
    amounts[key] = key === 'glucose' ? { v, unit, form: 'anhydrous' } : { v, unit };
  }
  const mixedUp = wrongBoxes(type, amounts);
  if (mixedUp) {
    return check({ notes: [mixedUp], orsTerm: read.orsTerm ?? null, usesOrsTerm: Boolean(read.usesOrsTerm) });
  }
  return check({
    basisMl: type === 'drink' ? 100 : 1000,
    amounts,
    sugarPresent: type === 'drink' ? amounts.sugar?.v > 0 : Boolean(read.sugarPresent),
    otherSalts: Boolean(read.otherSalts),
    usesOrsTerm: Boolean(read.usesOrsTerm),
    orsTerm: read.orsTerm ?? null,
    unrecognised: !confirmed,
    notes: confirmed ? [] : ['The numbers have not been confirmed against the packet.'],
  });
}

// Forgiving reading of sachet weights: the camera often reads "2.60 g" as "2.609".
const GRAMS = {
  nacl: /sod\w{0,4}\s*ch\w{2,6}e[^\d\n]{0,40}(\d\.\d{1,2})/i,
  kcl: /potas\w{0,5}\s*ch\w{2,6}e[^\d\n]{0,40}(\d\.\d{1,2})/i,
  citrateSalt: /sod\w{0,4}\s*c[il]tr\w{0,3}[^\d\n]{0,40}(\d\.\d{1,2})/i,
  glucose: /(?:dextrose|glucose)[^\d\n]{0,40}(\d{2}\.\d{1,2})/i,
};

export function suggest(text, parsed) {
  const grams = {};
  for (const [key, re] of Object.entries(GRAMS)) {
    const m = String(text).match(re);
    if (m) grams[key] = Number(m[1]);
  }
  if (Object.keys(grams).length >= 2) return { type: 'grams', values: grams };
  const a = parsed.amounts;
  const type = a.sodium?.unit === 'mg' ? 'drink' : a.sodium?.unit === 'mmol' || a.potassium?.unit === 'mmol' ? 'litre' : null;
  if (!type) return { type: /m(?:mol|osmol|eq)|concentrations/i.test(text) && !Object.keys(grams).length ? 'litre' : 'grams', values: grams };
  const values = {};
  for (const key of FIELDS[type]) {
    const x = a[key];
    if (x && x.unit === (type === 'litre' ? 'mmol' : key === 'sugar' ? 'g' : 'mg')) values[key] = x.v;
  }
  return { type, values };
}
