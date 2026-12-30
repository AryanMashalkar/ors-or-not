// Published label values run through the checker. `node benchmark.js` prints the README table.
import { checkNumbers } from './numbers.js';

const SACHET_1L = { nacl: 2.6, kcl: 1.5, citrateSalt: 2.9, glucose: 13.5 };
const SACHET_200 = { nacl: 0.52, kcl: 0.3, citrateSalt: 0.58, glucose: 2.7 };
const OFF = 'https://world.openfoodfacts.org/product/';
const ABBOTT = 'https://www.abbottnutrition.com/our-products/';
const COKE = 'https://www.coca-cola.com/au/en/brands/powerade/products/';
// Drinks: sodium, potassium, chloride in mg and sugar in g, per 100 ml.
const drink = (sodium, potassium, chloride, sugar) => ({ sodium, potassium, chloride, sugar });

export const ROWS = [
  ['Electral ORS, 21.8 g', 'grams', SACHET_1L, 'matches', `[pack photo](${OFF}8902346012353)`],
  ['Electral ORS, 4.4 g', 'grams200', SACHET_200, 'matches', '[1mg](https://www.1mg.com/otc/electral-powder-4.40gm-each-assorted-otc1105785)'],
  ['Prolyte ORS, 21 g', 'grams', SACHET_1L, 'matches', `[pack photo](${OFF}8901117250352)`],
  ['Oralyte ORS, 21 g', 'grams', SACHET_1L, 'matches', `[pack photo](${OFF}8904250603962)`],
  ['UNICEF ORS, 200 ml sachet', 'grams200', SACHET_200, 'matches', '[UNICEF Supply](https://supply.unicef.org/s1561145.html)'],
  ['ORSL Plus Orange drink', 'drink', drink(117, 79, 147, 12), 'does_not_match', `[pack photo](${OFF}8901012350041)`],
  ['Pedialyte (US)', 'drink', drink(69, 39, 70, 0), 'does_not_match', `[Abbott](${ABBOTT}pedialyte-electrolyte-water-drink), per 1 L`],
  ['Pedialyte Sport liquid (US)', 'drink', drink(138, 132, 194, 1.4), 'does_not_match', `[Abbott](${ABBOTT}pedialyte-sport-liquid), per 1 L`],
  ['Pedialyte Sport powder (US)', 'drink', drink(137.4, 126.8, 194.5, 1.48), 'does_not_match', `[Abbott](${ABBOTT}pedialyte-sport-powder), 1 packet in 473 ml`],
  ['Powerade (Australia)', 'drink', drink(29, 33, '', 5.8), 'does_not_match', `[Coca-Cola](${COKE}powerade), no chloride listed`],
  ['Powerade Zero Sugar (Australia)', 'drink', drink(42, 34, '', 0), 'does_not_match', `[Coca-Cola](${COKE}powerade-zero), no chloride listed`],
];

export const run = ([, type, values]) => checkNumbers(type, values, true).verdict;

if (process.argv[1]?.endsWith('benchmark.js')) {
  console.log('| Product | Expected | App | Result | Source |\n|---|---|---|---|---|');
  const say = (v) => v.replaceAll('_', ' ');
  for (const row of ROWS) {
    console.log(`| ${row[0]} | ${say(row[3])} | ${say(run(row))} | ${run(row) === row[3] ? 'pass' : 'FAIL'} | ${row[4]} |`);
  }
}
