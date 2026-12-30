import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLabel, check, message, complaintDraft } from './index.js';

const run = (text) => check(parseLabel(text));
const WHO = `ORS - Oral Rehydration Salts. Each sachet (20.5 g) contains:
Sodium Chloride IP 2.6 g
Dextrose (Anhydrous) IP 13.5 g
Potassium Chloride IP 1.5 g
Sodium Citrate IP 2.9 g
Dissolve the contents in 1 litre of drinking water.`;
const DRINK = `ORS drink. Per 100 ml: Sugar 9 g, Sodium 40 mg, Potassium 20 mg`;

test('WHO sachet matches', () => {
  const r = run(WHO);
  assert.equal(r.verdict, 'matches', r.reasons.join(' '));
  assert.deepEqual(r.missing, []);
  assert.equal(r.perLitre.sodium, 74.1);
  assert.equal(r.perLitre.glucose, 74.9);
});

test('declared electrolytes per litre match', () => {
  const r = run('Sodium 75 mmol/L, Chloride 65 mmol/L, Glucose anhydrous 75 mmol/L, Potassium 20 mEq/L, Citrate 10 mmol/L. Osmolarity 245 mOsm/L');
  assert.equal(r.verdict, 'matches', r.reasons.join(' '));
});

test('sugary drink does not match, with or without the word ORS', () => {
  assert.equal(run(DRINK).verdict, 'does_not_match');
  assert.equal(run(DRINK.replace('ORS', 'Energy')).verdict, 'does_not_match');
});

test('missing volume cannot be judged', () => {
  const r = run(WHO.replace(/Dissolve.*$/, 'Dissolve in water.'));
  assert.equal(r.verdict, 'cannot_tell');
  assert.equal(r.missing.length, 5);
});

test('OCR noise leaves values missing', () => {
  for (const bad of ['l3.5 g', '13. 5 g', '13,5 g', '13.5 9', '1 3.5 g', '13.S g']) {
    const r = run(WHO.replace('13.5 g', bad));
    assert.equal(r.verdict, 'cannot_tell', bad);
    assert.ok(r.missing.includes('glucose'), bad);
  }
  for (const bad of ['in 2OO ml', 'in 2 00 ml', 'in l litre']) {
    assert.equal(run(WHO.replace('in 1 litre', bad)).verdict, 'cannot_tell', bad);
  }
  assert.ok(run(WHO.replace('2.6 g', '26 g')).missing.includes('sodium'), 'lost decimal point');
});

test('conflicting bases are not guessed', () => {
  assert.equal(parseLabel(`${WHO}\nSodium 7.5 mmol per 100 ml`).basisMl, null);
  assert.equal(parseLabel('Per 100 g: sugar 80 g. Mix in 200 ml water').basisMl, null);
});

test('unstated glucose form and unknown sugar never produce a match', () => {
  assert.equal(run(WHO.replace('(Anhydrous) ', '')).verdict, 'cannot_tell');
  assert.equal(run(`${WHO}\nSucrose 5 g`).verdict, 'cannot_tell');
  assert.equal(run(`${WHO}\nContains sugar`).verdict, 'cannot_tell');
  assert.equal(run('Per 200 ml: sucrose 5 g').verdict, 'cannot_tell');
  assert.equal(run('Per 200 ml: sucrose 8 g').verdict, 'does_not_match');
});

test('messages and complaint draft', () => {
  const bad = run(DRINK);
  for (const lang of ['en', 'hi', 'mr']) {
    for (const verdict of ['matches', 'does_not_match', 'cannot_tell']) {
      assert.ok(message({ verdict }, lang));
      assert.doesNotMatch(message({ verdict }, lang), /safe/i);
    }
  }
  const draft = complaintDraft(bad, { product: 'X', shop: 'Y', date: '2026-01-01' });
  assert.match(draft, /90 g per litre/);
  assert.doesNotMatch(draft, /safe|fraud|illegal|mislead/i);
  assert.equal(complaintDraft(run(DRINK.replace('ORS', 'Energy')), {}), null);
  assert.equal(complaintDraft(run(WHO), {}), null);
});

const verdict = (text) => run(text).verdict;

test('other sugars and sweeteners block a match', () => {
  for (const x of ['Fructose', 'HFCS', 'Invert syrup', 'Maltodextrin', 'Jaggery', 'Honey', 'Sucralose', 'Glucose syrup']) {
    assert.equal(verdict(`${WHO}\n${x} 5 g`), 'cannot_tell', x);
    assert.equal(verdict(`${WHO}\nContains ${x}`), 'cannot_tell', x);
  }
});

test('Hindi and Marathi ingredient lines block a match', () => {
  for (const x of ['चीनी 20 g', 'साखर २० ग्रॅम', 'गुड़']) assert.equal(verdict(`${WHO}\n${x}`), 'cannot_tell', x);
});

test('extra salts block a match', () => {
  for (const x of ['Magnesium Sulphate', 'Sodium Acid Phosphate', 'Sodium Hydrogen Carbonate', 'Ammonium Molybdate']) {
    assert.equal(verdict(`${WHO}\n${x} 0.5 g`), 'cannot_tell', x);
  }
});

test('energy basis is not applied to the sachet', () => {
  const text = `${WHO.replace(/20.5 g|2.6 g|13.5 g|1.5 g|2.9 g/g, (q) => `${Number.parseFloat(q) / 5} g`)
    .replace(/Dissolve.*$/, 'Dissolve in one glass of water (200ml).')} Energy 11 kcal per 100 ml`;
  assert.equal(parseLabel(text).basisMl, 200);
  assert.equal(verdict(text), 'matches');
  assert.equal(verdict(text.replace('(200ml)', '')), 'cannot_tell');
});

test('amount-before-name lists are not shifted', () => {
  const list = '2.6 g Sodium Chloride 1.5 g Potassium Chloride 2.9 g Sodium Citrate 13.5 g Dextrose Anhydrous';
  for (const t of [list, list.replace(/ (?=\d)/g, ', ')]) assert.equal(verdict(`${t}\nDissolve in 1 litre of water.`), 'cannot_tell');
});

test('total and added sugars are both kept', () => {
  assert.equal(verdict('ORS drink. Per 100 ml: Total Sugars 9 g / Added Sugars 8 g'), 'does_not_match');
  assert.equal(verdict(`${WHO}\nAdded sugar 5 g`), 'cannot_tell');
});

test('percent column and unit-in-header are read', () => {
  for (const x of ['Total Sugars 9.0 g 18%', 'Sugar (g) 9.0']) assert.equal(verdict(`Per 100 ml\n${x}`), 'does_not_match', x);
});

test('name and amount on two lines are not dropped', () => {
  assert.equal(parseLabel('Sodium\n300 mg').amounts.sodium.v, 300);
  assert.notEqual(verdict(`${WHO}\nSodium\n300 mg`), 'matches');
  assert.equal(verdict(`${WHO}\n300 mg`), 'cannot_tell');
});

test('ORS term: disclaimers, variants, draft wording', () => {
  const no = run(DRINK.replace('ORS drink.', 'This is not an ORS.'));
  assert.equal(no.usesOrsTerm, false);
  assert.equal(complaintDraft(no), null);
  for (const x of ['ORSL', 'O.R.S.', 'ओआरएस']) assert.ok(complaintDraft(run(DRINK.replace('ORS', x))), x);
  assert.match(complaintDraft(run(DRINK)), /label contains the letters "ORS"/);
});

const SALTS = `Sodium Chloride IP 2.6 g
Dextrose (Anhydrous) IP 13.5 g
Potassium Chloride IP 1.5 g
Sodium Citrate IP 2.9 g`;
const SACHET = `Each 20.5 g sachet contains:
${SALTS}
Pour the entire contents into 1 litre of clean drinking water. Stir well until dissolved.
The reconstituted solution gives:
Sodium 75 mmol
Chloride 65 mmol
Glucose anhydrous 75 mmol
Potassium 20 mmol
Citrate 10 mmol
Total osmolarity 245 mOsm/L
Use within 24 hours.`;
const is = (expected, text) => {
  const r = run(text);
  assert.equal(r.verdict, expected, `${text}\n${r.reasons.join(' ')}`);
};

test('whole pack-detail lines are ignored', () => {
  const pack = `Electral\n${WHO}\nMRP Rs. 22.00\nBatch No. AB1234\nExp. 12/2027`;
  is('matches', pack);
  is('matches', `${pack}\nMfg. Date: Jan 2026\nNet Wt. 21.8 g\nStore in a cool, dry place.\nStore below 30°C\nMarketed by: FDC Limited, Mumbai`);
  for (const x of ['MRP Rs. 22.00 with jaggery', 'Batch No. jaggery', 'Exp. 12/2027 Sucralose', 'Electral Honey', 'Jaggery', 'Marketed by: FDC Ltd, Honey', 'Store in a cool, dry place with stevia']) {
    is('cannot_tell', `${pack}\n${x}`);
  }
});

test('sachet wording with g and mmol declarations', () => {
  is('matches', SACHET);
  is('cannot_tell', SACHET.replace('Glucose anhydrous 75', 'Glucose anhydrous 90'));
  is('cannot_tell', SACHET.replace('Sodium 75', 'Sodium 90'));
  is('cannot_tell', `${SACHET}\nDextrose 20 g`);
  is('cannot_tell', `${SACHET}\nContains jaggery`);
  is('cannot_tell', SACHET.replace('1 litre', '200 ml'));
});

test('more volume bases', () => {
  for (const text of ['ORS\nEach 200 ml contains:\nSugar 20 g', 'ORS\nServing size: 200 ml\nSugars 18g', 'ORS\nNutrition Facts (100ml)\nSugars 9 g']) {
    assert.ok(parseLabel(text).basisMl, text);
    assert.equal(parseLabel(text).unrecognised, false, text);
    is('does_not_match', text);
  }
});

test('tables', () => {
  is('does_not_match', 'ORS drink\nPer 100 ml\nTotal Sugars (g) | 9.0 | 18%');
  const two = 'ORS drink\nNutrient Per 100ml Per serve 200ml\nSugar (g) 9 18';
  is('does_not_match', two);
  assert.ok(run(two).reasons.includes('Sugar is 90 g per litre; more than 38 g per litre does not match.'));
  is('does_not_match', 'ORS drink\nNutrient | Per serve 200ml | Per 100ml\nEnergy (kcal) | 72 | 36\nSugar (g) | 18 | 9');
  is('cannot_tell', two.replace('9 18', '9 30'));
  is('cannot_tell', two.replace('9 18', '9'));
});

test('concentrates, dilution and lost decimals give no verdict', () => {
  is('cannot_tell', 'ORS concentrate\nPer 100 ml: Sugar 40 g');
  is('cannot_tell', 'ORS syrup. Per 100 ml: Sugar 40 g\nDilute 1 part with 4 parts water.');
  for (const [a, b] of [['2.6 g', '26 g'], ['13.5 g', '135 g'], ['1.5 g', '15 g'], ['2.9 g', '29 g']]) {
    is('cannot_tell', `ORS. Each sachet contains:\n${SALTS.replace(a, b)}\nDissolve the contents in 1 litre of drinking water.`);
  }
  is('does_not_match', 'ORS drink. Do not dilute. Per 100 ml: Sugar 9 g, contains apple juice concentrate');
});

const W = `${SALTS}\nDissolve the contents in 1 litre of drinking water.`;

test('two sachets per litre is never a mismatch', () => {
  const text = 'Each sachet contains\nNaCl 1.3 g\nDextrose Anhydrous 6.75 g\nKCl 0.75 g\nSodium Citrate 1.45 g\nDissolve 2 sachets in 1 litre of water.';
  assert.notEqual(verdict(text), 'does_not_match');
});

test('mmol/L basis does not apply to sachet grams', () => {
  is('cannot_tell', 'Each sachet contains:\nDextrose Anhydrous 2.7 g\nAdd to 200 ml water.\nElectrolytes: Sodium 75 mmol/L, Potassium 20 mmol/L');
});

test('dilution gives no verdict', () => {
  is('cannot_tell', 'Per 100 ml: Sodium 863 mg, Glucose 6.75 g\nDilute 1 part with 4 parts water.');
});

test('uncertain serving or volume choice is never a mismatch', () => {
  is('cannot_tell', 'Per serving: Sugar 9 g\nDissolve in 1 litre of water.');
  is('cannot_tell', 'Each sachet contains:\nSugar 9 g\nDissolve in 200 ml or 1 litre of water.');
});

test('out of range or contradicting osmolarity blocks a match', () => {
  for (const o of [900, 311, 205]) assert.notEqual(verdict(`${W}\nOsmolarity ${o} mOsm/L`), 'matches', String(o));
  is('matches', `${W}\nOsmolarity 245 mOsm/L`);
});

test('sachet weight, storage line and ltr are understood', () => {
  const text = `Each sachet of 21.8 g contains:\n${W}\nStore in a cool dry place. Use within 24 hours.`;
  is('matches', text);
  is('matches', text.replace('1 litre', '1 ltr'));
  is('cannot_tell', text.replace('dry place', 'dry place with stevia'));
});

test('per-weight basis cannot be judged', () => {
  is('cannot_tell', 'Each 100g contains: Dextrose 66 g\nDissolve one sachet in 1 litre of water.');
});

test('common direction lines still match', () => {
  for (const line of ['Dissolve 1 sachet in 1 litre of water.', 'Dissolve the contents in one litre of boiled and cooled water.', 'Directions: Dissolve the contents in 1 litre of water.']) {
    is('matches', `${SALTS}\n${line}`);
  }
});

test('glucose may fall short of sodium only by label rounding', () => {
  const text = 'Each 200 ml contains: Sodium 15 mEq, Potassium 4 mEq, Chloride 13 mEq, Citrate 6 mEq, Dextrose anhydrous 2.7 g';
  is('matches', text);
  is('cannot_tell', text.replace('2.7 g', '2.65 g'));
});

// Typed from real packets (Open Food Facts photos 8902346012353, 8901117250352).
test('real label: electral', () => assert.equal(check(parseLabel("ORAL REHYDRATION SALTS I.P.\nORS BASED ON W.H.O. FORMULA\nContents : 21.80 g\n21.80 g of Electral in 1 Litre of water supplies electrolytes in the following concentrations\nELECTROLYTES mOsmol / Litre\nSodium 75\nPotassium 20\nChloride 65\nCitrate 10\nDextrose 75\nTotal Osmolarity 245\nCOMPOSITION\nEach sachet (21.80 g) contains\nSodium Chloride I.P. 2.60 g\nPotassium Chloride I.P. 1.50 g\nSodium Citrate I.P. 2.90 g\nDextrose Anhydrous I.P. 13.50 g\nExcipients q.s")).verdict, 'matches'));
test('real label: prolyte', () => assert.equal(check(parseLabel("Oral Rehydration Salts IP\nComposition: Each 21 gm pack contains:\nSodium Chloride IP 2.6 g\nPotassium Chloride IP 1.5 g\nSodium Citrate IP 2.9 g\nDextrose IP (anhydrous) 13.5 g\nExcipients q.s.\nConcentration in mmol/litre\nSodium 75.0\nPotassium 20.0\nChloride 65.0\nCitrate 10.0\nDextrose 75.0\nTotal Osmolarity (mOsmol) 245")).verdict, 'matches'));
test('real label: orsl', () => assert.equal(check(parseLabel("ORSL PLUS ELECTROLYTE DRINK\nServing Size: 1 Serve of 200ml\nNutritional Information Per 100 ml (Approx.)\nEnergy 50 kcal\nTotal Carbohydrates 12 g\nof which Total Sugars 12 g\nof which Added Sugars 11 g\nSodium 117 mg\nPotassium 79 mg\nChloride 147 mg\nDO NOT USE DURING DIARRHEA.")).verdict, 'does_not_match'));
test('per-litre table that disagrees with the sachet grams is not approved', () => {
  const t = 'Each 4.2 g sachet contains\nSodium Chloride 0.52 g\nPotassium Chloride 0.3 g\nSodium Citrate 0.58 g\nDextrose Anhydrous 2.7 g\nConcentration in mmol/litre\nSodium 75\nPotassium 20\nChloride 65\nCitrate 10\nDextrose 75';
  assert.notEqual(check(parseLabel(t)).verdict, 'matches');
});

test("a mentor's typed label: comma before dihydrate, older WHO formula", () => {
  const text = 'Sodium chloride 3.5g\nPotassium chloride 1.5g\nTrisodium Citrate, dihydrate 2.9g\nGlucose Anhydrous 20.0g';
  assert.equal(parseLabel(text).amounts.citrateSalt.v, 2.9);
  const r = check(parseLabel(`Dissolve in 1 litre of water\n${text}`));
  assert.equal(r.verdict, 'does_not_match');
  assert.match(r.reasons.join(), /older WHO standard formula/);
});
