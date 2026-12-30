// Conservative label parser: anything doubtful is left missing, with a note.
import { MM } from './check.js';
import { dropPackDetails, readColumns, readLitreTable } from './layout.js';

const NAMES = [
  ['nacl', 'sodium\\s+chloride|\\bnacl\\b'],
  ['kcl', 'potassium\\s+chloride|\\bkcl\\b'],
  ['otherCitrate', '(?:potassium|monosodium|disodium)\\s+(?:(?:dihydrogen|hydrogen)\\s+)?citrate'],
  ['citrateSalt', '(?:tri[\\s-]?)?sodium\\s+citrate'],
  ['otherSalt', '(?:sodium|potassium|magnesium|calcium|zinc)\\s+(?:(?:acid|hydrogen|dihydrogen)\\s+)?(?:bicarbonate|carbonate|sulphate|sulfate|benzoate|lactate|acetate|phosphate|sorbate|saccharin|gluconate|chloride)'],
  ['sugar', 'glucose\\s+syrup|liquid\\s+glucose'],
  ['glucose', '(?:anhydrous\\s+)?\\b(?:glucose|dextrose)\\b'],
  ['sucrose', '\\bsucrose\\b'],
  ['addedSugar', '\\badded\\s+sugars?\\b'],
  ['sugar', '(?:\\btotal\\s+)?\\bsugars?\\b'],
  ['sodium', '\\bsodium\\b'],
  ['potassium', '\\bpotassium\\b'],
  ['chloride', '\\bchloride\\b'],
  ['citrate', '\\bcitrate\\b'],
];
const NAME_RE = new RegExp(NAMES.map(([, p]) => `(${p})`).join('|'), 'g');
const FILLER = /^(?:[\s:=\-–.()[\]*+]|\b(?:i|p|ip|bp|usp|anhydrous|monohydrate|dihydrate|ions?|content)\b)*$/;
const QTY = /^(\d+(?:\.\d+)?)\s*(mmol|meq|mg|gms?|grams?|g)(?![a-z0-9])/;
const PREPARE = '\\b(?:dissolve[ds]?|mix(?:ed)?|reconstitute[ds]?|pour(?:ed)?|empty)\\b';
const VOL = '(\\d+(?:\\.\\d+)?|one|a)?\\s*(ml|millilit(?:re|er)s?|lit(?:re|er)s?|ltr|l)(?![a-z0-9])';
const BASIS_RES = [
  new RegExp(`(?:\\bper\\b|/)\\s*${VOL}`, 'g'),
  new RegExp(`\\bper\\s+serv(?:ing|e)\\s*(?:size)?\\s*[(:of]*\\s*${VOL}`, 'g'),
  new RegExp(`\\beach\\s+(?=\\d)${VOL}`, 'g'),
  new RegExp(`\\bserving\\s+size\\s*[(:=-]*\\s*${VOL}`, 'g'),
  new RegExp(`\\bnutrition(?:al)?\\s+(?:facts|information)\\s*[(:]*\\s*(?=\\d)${VOL}`, 'g'),
  new RegExp(`${PREPARE}[^.;]{0,60}?\\bin(?:to)?\\s+(?=\\d|one\\b|a\\b)${VOL}`, 'g'),
  // "dissolve in one glass of water (200 ml)"
  new RegExp(`${PREPARE}[^.;]{0,60}?\\bglass(?:ful)?\\b[^.;\\d]{0,30}?${VOL}`, 'g'),
];
const DISSOLVE = 5; // BASIS_RES from this index on are preparation instructions

// Allow-list of label wording that is understood besides ingredient amounts. Anything else blocks 'matches'.
const KNOWN = [
  /\b\d+(?:\.\d+)? ?g of [a-z]+ in (?:1|one) ?(?:litre|liter|l) of water supplies(?: electrolytes)?(?: in the following concentrations)?\b/g,
  /\bors based on w\.? ?h\.? ?o\.? ?formula\b/g,
  /\boral rehydration salts?(?: i\.p\.?)?/g,
  /\bcontents ?: ?\d+(?:\.\d+)? ?g\b/g,
  /\b(?:each )?\d+(?:\.\d+)? ?gm? pack(?: contains)? ?:?/g,
  /\bexcipients[ .…]*q\.? ?s\.?/g,
  /\btotal osmolarity ?(?:\(mosmol\))? ?\d+(?:\.\d+)?(?![.\d]| ?mosm)/g,
  /\b(?:dissolve|pour|empty) (?:(?:the )?(?:entire )?(?:contents? )?(?:of (?:the |one |a |1 )?sachet )?|(?:the |one |a |1 )?sachet )in(?:to)? (?:(?:\d+(?:\.\d+)?|one|a) ?(?:ml|litre|liter|ltr|l)\b(?: of)?(?: (?:clean|drinking|potable|boiled(?: and cooled)?|cooled))* water|(?:one|a|1) glass(?:ful)? of (?:(?:clean|drinking|potable) )?water ?\( ?\d+ ?ml ?\))/g,
  /\b(?:each )?(?:\d+(?:\.\d+)? ?g )?sachet(?: of \d+(?:\.\d+)? ?g\b)?(?: ?\( ?\d+(?:\.\d+)? ?g ?\))?(?: contains)?\b/g,
  /\bstore in a cool,? (?:and )?dry place\b/g,
  /\bdirections(?: for use)? ?:/g,
  /\beach \d+(?:\.\d+)? ?(?:ml|litre|liter|l)(?: contains)?\b/g,
  /\b(?:serving size|nutrition(?:al)? (?:information|facts)) ?[(:=-]* ?\d+(?:\.\d+)? ?(?:ml|litre|liter|l)\b/g,
  /\b(?:(?:to (?:get|obtain|make) (?:a )?|the )?(?:reconstituted |prepared )?solution )?(?:which )?(?:gives|provides)\b/g,
  /\b(?:stir|mix) well(?: until dissolved)?\b/g,
  /\b(?:use (?:the solution )?within|discard (?:any )?(?:unused|remaining) solution after) 24 (?:hours|hrs)\b/g,
  /(?:\bper|\/) ?(?:\d+(?:\.\d+)?)? ?(?:ml|litre|liter|ltr|l)\b/g,
  /\b(?:total )?osmolarity ?:? ?\d+(?:\.\d+)? ?mosm(?:ol)?(?: ?\/ ?(?:l|litre|liter))?\b/g,
  /\b(?:energy ?:? ?)?\d+(?:\.\d+)? ?(?:kcal|kj)\b/g,
  /\b(?:oral rehydration salts?|o\.r\.s\.?|ors|who|formula|reduced osmolarity|composition|contains|nutrition(?:al)? (?:information|facts)|ingredients|ip|bp|usp)(?![a-z])/g,
];
const understood = (rest) => !/[\p{L}\p{N}%]/u.test(KNOWN.reduce((s, re) => s.replace(re, ' '), rest.replace(/\s+/g, ' ')));

const TERM = /\bors(?:l\b|\b)|\bo\.\s*r\.\s*s\b|ओ\.?\s*आर\.?\s*एस\.?|oral\s+rehydration/;
const TERM_SRC = `(?:${TERM.source})\\.?`;
const DISCLAIMERS = [
  new RegExp(`\\b(?:not|no|nor|substitute (?:for|of)|replacement for)\\s+(?:an?\\s+)?(?:who[\\s-]*)?(?:formula(?:ted)?\\s+|based\\s+)?(?:${TERM_SRC})`, 'g'),
  new RegExp(`(?:${TERM_SRC})\\s*(?:घोल\\s*)?(?:नहीं|नाही)`, 'g'),
];

function readQuantity(chunk) {
  const at = chunk.search(/\d/);
  if (at < 0) return { none: true };
  const before = chunk.slice(0, at);
  // A letter glued to the digit (l3.5) or odd words in between mean we cannot trust it.
  if (!FILLER.test(before) || /[a-z]$|\d\.\s*$|(?:^|\s)\.$/.test(before)) return { bad: true };
  const m = chunk.slice(at).match(QTY);
  if (!m) return { bad: true };
  const rest = chunk.slice(at + m[0].length);
  if (/^\s*[([]?\s*\d/.test(rest) || /\d\s*(?:mmol|meq|mg|g)\b/.test(rest)) return { bad: true };
  const unit = m[2].startsWith('g') ? 'g' : m[2];
  return { v: Number(m[1]), unit, end: at + m[0].length };
}

const isSugar = (key) => key === 'sugar' || key === 'addedSugar' || key === 'sucrose';

// Are two declarations of one substance the same amount?
function sameAmount(key, a, b) {
  const grams = (x) => (x.unit === 'mg' ? x.v / 1000 : x.v);
  const molar = (x) => x.unit === 'mmol' || x.unit === 'meq';
  const near = (x, y) => Math.abs(x - y) <= 0.02 * Math.max(x, y);
  const forms = [a.form, b.form].filter((f) => f && f !== 'unstated');
  if (new Set(forms).size > 1) return false;
  if (molar(a) === molar(b)) {
    if (!molar(a)) return near(grams(a), grams(b));
    return a.unit === b.unit ? near(a.v, b.v) : key !== 'citrate' && near(a.v, b.v);
  }
  const [mol, mass] = molar(a) ? [a, b] : [b, a];
  const mmol = key === 'citrate' && mol.unit === 'meq' ? mol.v / 3 : mol.v;
  const weights = key !== 'glucose' ? [MM[key]] : forms.length ? [MM[forms[0]]] : [MM.anhydrous, MM.monohydrate];
  return weights.some((w) => w && near((grams(mass) * 1000) / w, mmol));
}

// Keeps the mmol figure (it does not depend on the form) and any stated form.
function merge(old, next) {
  const kept = next.unit === 'mmol' ? next : old;
  const form = [old.form, next.form].find((f) => f && f !== 'unstated') ?? old.form;
  return form ? { ...kept, form } : kept;
}

const DILUTION = /(?<!\bnot |\bneed to )\bdilut(?:e|ed|ion|ing)\b|(?<!\b(?:juice|fruit|from) )\bconcentrate\b|\bparts? (?:of )?water\b/;

// Wording that leaves it unclear how much water the listed amounts go into.
const COUNT = /\b(?:sachets|packets|pouches)\b|\b(?:two|three|four|five|half|quarter|(?!1\b)\d+(?:\.\d+)?)\s+(?:(?:of )?(?:an?|the)\s+)?(?:sachet|packet|pouch)\b/;
const SERVING = /\b(?:per|each)\s+(?:serving|serve|scoop(?:ful)?|(?:table|tea)?spoon(?:ful)?)\b(?!\s*(?:size)?\s*[(:of]*\s*\d+\s*ml)/;
const EITHER = /\d\s*(?:ml|l|ltr|lit(?:re|er)s?)\b[^.;\n]{0,15}\bor\s+\d/;

// massAmounts: a "mmol/L" figure says nothing about the volume for gram amounts.
function findBasis(text, notes, massAmounts, litreTable) {
  let t = text.replace(/mosm(?:ol)?\s*\/\s*(?:l\b|lit(?:re|er))/g, 'mosm');
  if (massAmounts && !litreTable) t = t.replace(/\b(mmol|meq)\s*\/\s*(?:l\b|ltr\b|lit(?:re|er)s?\b)/g, '$1');
  // "each 20.5 g sachet" is a sachet weight, not a per-weight basis.
  if (/(?:\bper\b|\/)\s*\d*\s*(?:g|gm|grams?)\b/.test(t) || /\b(?:each|every)\s+\d+(?:\.\d+)?\s*(?:g|gm|grams?)\b(?!\s*(?:sachet|packet|pouch|pack\b))/.test(t)) {
    notes.push('Amounts are given per weight, so the volume basis is unclear.');
    return null;
  }
  const found = new Set();
  let prepared = false;
  // A volume attached to an energy figure says nothing about the other amounts.
  const own = t.replace(/\d+(?:\.\d+)?\s*(?:kcal|kj)\s*(?:(?:per|\/)\s*\d*\s*ml)?/g, ' ');
  for (const [i, re] of BASIS_RES.entries()) {
    for (const m of own.matchAll(re)) {
      if (i >= DISSOLVE) prepared = true;
      // "2 00 ml" or "1. 5 l": the number was split, so do not use it.
      const numAt = m[1] ? m.index + m[0].lastIndexOf(m[1]) : -1;
      if (m[1] && /\d[\s.,]+$/.test(own.slice(0, numAt))) {
        notes.push('The volume number is unclear.');
        return null;
      }
      const n = !m[1] || m[1] === 'one' || m[1] === 'a' ? 1 : Number(m[1]);
      found.add(m[2].startsWith('m') ? n : n * 1000);
    }
  }
  const columns = /\bper\s+(?:serv(?:ing|e)|sachet|pack)\b/.test(t) && /\bper\s+100\s*ml/.test(t);
  if (!prepared && /\bsachet\b/.test(t) && /\b(?:dissolve|mix|reconstitute|pour|empty)/.test(t)) {
    notes.push('The preparation volume could not be read.');
    return null;
  }
  if (!prepared && massAmounts && !litreTable && /\b(?:sachet|packet|pouch)\b/.test(t)) {
    notes.push('The preparation volume could not be read.');
    return null;
  }
  if (found.size === 1 && !columns) {
    const [ml] = found;
    if (ml > 0) return ml;
  }
  notes.push(found.size > 1 || columns ? 'The label gives more than one volume basis.' : 'No readable volume basis was found. Add the line from the pack, for example "dissolve in 1 litre of water".');
  return null;
}

export function parseLabel(text) {
  const notes = [];
  const whole = String(text ?? '').normalize('NFKC').toLowerCase();
  const table = readColumns(dropPackDetails(whole));
  const litre = readLitreTable(table.text);
  const clean = litre.text
    // "sugars (g) | 9.0 | 18%": join the name to its value and drop the % cell.
    .replace(/\|[ \t]*\d+(?:\.\d+)?[ \t]*%\*?[ \t]*(?=\||$)/gm, '')
    .replace(/(?<=[a-z)])[ \t]*\|[ \t]*(?=\d)/g, ' ')
    .replace(/\b(\d),(000\s*ml)\b/g, '$1$2')
    // "Trisodium citrate, dihydrate": the comma must not split the name from its amount.
    .replace(/\b(citrate|chloride|glucose|dextrose)\s*,\s*(?=(?:dihydrate|anhydrous|monohydrate)\b)/g, '$1 ')
    // "9 g 18%": drop the daily-value column.
    .replace(/(\d\s*(?:mg|g|mmol|meq)\b)\s*\(?\s*\d+(?:\.\d+)?\s*%(?:\s*(?:rda|dv)\b)?\*?\s*\)?/g, '$1')
    // "sugar (g) 9.0" -> "sugar 9.0 g"
    .replace(/\(\s*(mg|g|mmol|meq)\s*\)\s*[:=-]?\s*(\d+(?:\.\d+)?)(?![.\d])/g, ' $2 $1')
    // a name alone on one line with its amount alone on the next
    .replace(/(\b(?:sodium|potassium|chloride|citrate|glucose|dextrose|sucrose|sugars?)\b[^\d\n]*)\n\s*(?=\d+(?:\.\d+)?\s*(?:mmol|meq|mg|g)\s*(?:\n|$))/g, '$1 ');
  const amounts = {};
  const spoiled = new Set();
  let sugarPresent = false;
  let otherSalts = false;
  let unrecognised = false;
  let doubtful = false; // contradictory or unreliable: no verdict either way
  const doubt = (note) => {
    doubtful = true;
    notes.push(note);
  };
  if (table.doubt) doubt(table.doubt);
  if (DILUTION.test(clean)) doubt('The label looks like a concentrate or needs dilution.');

  for (const line of clean.split(/[\n;|]|,(?!\d)/)) {
    const hits = [...line.matchAll(NAME_RE)];
    // "2.6 g sodium chloride 1.5 g ...": pairing names with the following amount would shift values.
    const amountFirst = hits.length > 0 && /\d\s*(?:mmol|meq|mg|gms?|grams?|g)\s*(?:of\s+)?$/.test(line.slice(0, hits[0].index));
    let rest = line;
    hits.forEach((hit, i) => {
      const key = NAMES[hit.slice(1).findIndex((g) => g !== undefined)][0];
      const chunk = line.slice(hit.index + hit[0].length, hits[i + 1]?.index ?? line.length);
      if (isSugar(key)) {
        if (/^[\s-]*free\b/.test(chunk) || /\b(?:no|zero)\s+(?:added\s+)?$/.test(line.slice(0, hit.index))) return;
      }
      const q = readQuantity(chunk);
      if (key === 'otherSalt' || key === 'otherCitrate') {
        otherSalts = true;
        notes.push(`Label lists ${hit[0]}, which is not part of the WHO formula.`);
        return;
      }
      if (isSugar(key)) {
        if (q.v !== 0) sugarPresent = true;
      }
      if (q.none) return;
      const saltKey = ['nacl', 'kcl', 'citrateSalt'].includes(key);
      const unitOk = q.bad || (saltKey || isSugar(key) ? q.unit === 'g' || q.unit === 'mg' : true);
      const anhydrousSalt = key === 'citrateSalt' && /anhydrous/.test(chunk);
      if (amountFirst || q.bad || !unitOk || anhydrousSalt) {
        spoiled.add(key);
        notes.push(`Could not read a clear number and unit for ${hit[0]}.`);
        return;
      }
      const amount = { v: q.v, unit: q.unit };
      if (key === 'glucose') {
        const words = hit[0] + chunk;
        amount.form = /anhydrous/.test(words) ? 'anhydrous' : /monohydrate/.test(words) ? 'monohydrate' : 'unstated';
      }
      // Blank out what was read; syrups stay, as they are not the WHO sugar.
      if (!/syrup|liquid/.test(hit[0])) {
        const end = hit.index + hit[0].length + q.end;
        rest = rest.slice(0, hit.index) + ' '.repeat(end - hit.index) + rest.slice(end);
      }
      const old = amounts[key];
      if (old && !sameAmount(key, old, amount)) {
        spoiled.add(key);
        doubt(`Label shows two different amounts for ${hit[0]}.`);
      }
      amounts[key] = old ? merge(old, amount) : amount;
    });
    if (!understood(rest)) unrecognised = true;
  }
  for (const key of spoiled) delete amounts[key];

  const claims = DISCLAIMERS.reduce((s, re) => s.replace(re, ' '), whole);
  const term = claims.match(TERM)?.[0];
  if (unrecognised || spoiled.size) notes.push('Some of the label wording or amounts were not understood.');

  if (COUNT.test(clean)) doubt('It is unclear how many sachets are used.');
  if (SERVING.test(clean)) doubt('The serving size is unclear.');
  if (EITHER.test(clean)) doubt('The label gives a choice of volumes.');
  const massAmounts = Object.values(amounts).some((a) => a.unit === 'g' || a.unit === 'mg');
  const basisMl = findBasis(clean, notes, massAmounts, litre.found);
  const molar = Object.values(amounts).some((a) => a.unit === 'mmol' || a.unit === 'meq');
  if (molar && basisMl && basisMl !== 1000 && new RegExp(PREPARE).test(clean)) {
    doubt('It is unclear whether the mmol figures are per litre or per preparation.');
  }

  const osmolarity = [...clean.matchAll(/osmol[ai]lity[^\d\n]{0,30}(\d+(?:\.\d+)?)|osmolarity[^\d\n]{0,30}(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*mosm/g)]
    .map((m) => Number(m[1] ?? m[2] ?? m[3]));

  return {
    osmolarity,
    doubtful,
    unrecognised: unrecognised || spoiled.size > 0,
    orsTerm: !term ? null : /oral/.test(term) ? 'the words "oral rehydration"' : /ओ/.test(term) ? `the letters "${term}"` : 'the letters "ORS"',
    basisMl,
    amounts,
    sugarPresent,
    otherSalts,
    usesOrsTerm: Boolean(term),
    notes,
  };
}
