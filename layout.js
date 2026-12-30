// Line-level clean-up before parsing: pack details and two-column tables.

// A line is ignored only when the WHOLE line is one of these. Anything else on it keeps it.
const BRANDS = 'electral|walyte|punarjal|prolyte';
const CITIES = 'mumbai|pune|delhi|new delhi|bengaluru|bangalore|chennai|hyderabad|kolkata|ahmedabad|nagpur|nashik|indore';
const DATE = '(?:(?:\\d{1,2}[/.-])?\\d{1,2}[/.-]\\d{2,4}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[ ./-]{0,2}\\d{2,4})';
const PACK_DETAILS = [
  `(?:${BRANDS})(?: (?:powder|ors))?`,
  '(?:mrp|m\\.r\\.p\\.?) ?:? ?(?:rs\\.?|₹|inr)? ?\\d+(?:\\.\\d{1,2})?(?: ?/-)?(?: ?\\(?incl(?:\\.|usive)? (?:of )?all taxes\\)?)?',
  '(?:batch|b\\.) ?(?:no|number)?\\.? ?:? ?[a-z0-9/-]*\\d[a-z0-9/-]*',
  `(?:mfg|mfd|exp|expiry|use before|best before)\\.? ?(?:date|dt)?\\.? ?:? ?${DATE}`,
  'net (?:wt|weight|contents?|qty|quantity|vol|volume)\\.? ?:? ?\\d+(?:\\.\\d+)? ?(?:g|gm|ml|l)',
  'store (?:in a cool(?:,| and)? dry place|below \\d+ ?° ?c)(?:,? (?:away|protected) from (?:direct )?(?:sun)?light)?',
  'protect from (?:direct )?(?:moisture|sunlight|light|heat)(?: and (?:moisture|sunlight|light|heat))?',
  'keep (?:out of (?:the )?reach|away from) (?:of )?children',
  `(?:marketed|manufactured|mktd\\.?|mfd\\.?)(?: (?:and|&) marketed)? by ?:? ?(?:[a-z&.]+ ){1,4}?(?:(?:pvt\\.?|private) )?(?:ltd|limited|laboratories|pharmaceuticals)\\.?(?:, ?(?:${CITIES}))?(?: ?-? ?\\d{6})?`,
].map((p) => new RegExp(`^${p}\\.?$`));

// Ignored lines become ";" so that text above and below is not joined.
export const dropPackDetails = (text) => text.split('\n')
  .map((line) => (PACK_DETAILS.some((re) => re.test(line.trim().replace(/\s+/g, ' '))) ? ';' : line))
  .join('\n');

const PER_100 = 'per ?100 ?ml';
const PER_SERVE = 'per serv(?:e|ing)(?: size)?[ (]*(\\d+) ?ml\\)?';
const HEADER = new RegExp(`^(?:(?:nutrients?|nutrition(?:al)? (?:information|facts)) )?(?:(${PER_100}) ${PER_SERVE}|${PER_SERVE} ${PER_100})$`);
const ROW = /^([a-z][a-z ]*?) ?(?:\((mg|g|mmol|meq|kcal|kj)\))? (\d+(?:\.\d+)?) ?(mg|g|mmol|meq|kcal|kj)? (\d+(?:\.\d+)?) ?(mg|g|mmol|meq|kcal|kj)?$/;
const cells = (line) => line.replace(/\|/g, ' ').replace(/ \d+(?:\.\d+)? ?%\*?(?= |$)/g, '').replace(/\s+/g, ' ').trim();

// True when the two printed columns agree, allowing for rounding.
function agrees(per100, perServe, serveMl) {
  const step = (s) => 10 ** -(s.split('.')[1]?.length ?? 0);
  const factor = serveMl / 100;
  const slack = (step(per100) * factor + step(perServe)) / 2;
  return Math.abs(Number(perServe) - Number(per100) * factor) <= Math.max(slack, 0.02 * Number(perServe)) + 1e-9;
}

// Rewrites a "per 100 ml | per serve N ml" table to its per 100 ml column.
export function readColumns(text) {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => HEADER.test(cells(l)));
  if (at < 0) return { text, doubt: null };
  const head = cells(lines[at]).match(HEADER);
  const first = Boolean(head[1]); // is per 100 ml the first column?
  const serveMl = Number(head[2] ?? head[3]);
  let doubt = null;
  lines[at] = 'per 100 ml';
  for (let i = at + 1; i < lines.length; i++) {
    const line = cells(lines[i]);
    const row = line.match(ROW);
    if (!row) {
      // A row with one number could belong to either column.
      if (/^[a-z][a-z ]*(?:\((?:mg|g|mmol|meq)\))? ?\d/.test(line)) doubt = 'A table row does not fill both columns.';
      continue;
    }
    const [, name, headUnit, a, unitA, b, unitB] = row;
    const [per100, perServe] = first ? [a, b] : [b, a];
    const unit = headUnit ?? unitA ?? unitB ?? '';
    if ((unitA && unitA !== unit) || (unitB && unitB !== unit) || !agrees(per100, perServe, serveMl)) {
      doubt = 'The two table columns do not agree.';
    }
    lines[i] = unit === 'kcal' || unit === 'kj' ? `${per100} ${unit}` : `${name} ${per100} ${unit}`;
  }
  return { text: lines.join('\n'), doubt };
}

// "Concentration in mmol/litre" heading followed by rows without units.
const LITRE_HEAD = /^[a-z ]{0,40}?m(?:mol|eq|osmol) ?\/ ?(?:l|litre|liter)\.?$/;
const BARE_ROW = /^((?:sodium|potassium|chloride|citrate|dextrose|glucose)[ .:…]*?) ?(\d+(?:\.\d+)?)$/;

export function readLitreTable(text) {
  const lines = text.split('\n').map((l) => l.trim().replace(/\s+/g, ' '));
  let inTable = false;
  let found = false;
  const out = lines.map((line) => {
    if (LITRE_HEAD.test(line)) {
      inTable = found = true;
      return 'per litre';
    }
    const row = inTable && line.match(BARE_ROW);
    if (row) return `${row[1]} ${row[2]} mmol`;
    inTable = false;
    return line;
  });
  return { text: out.join('\n'), found };
}
