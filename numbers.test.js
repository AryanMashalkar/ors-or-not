import test from 'node:test';
import assert from 'node:assert/strict';
import { checkNumbers, suggest } from './numbers.js';
import { parseLabel } from './parse.js';

const G = { nacl: '2.6', kcl: '1.5', citrateSalt: '2.9', glucose: '13.5' };
const v = (...a) => checkNumbers(...a).verdict;
test('confirmed WHO sachet matches', () => assert.equal(v('grams', G, true), 'matches'));
test('unconfirmed numbers never match', () => assert.equal(v('grams', G, false), 'cannot_tell'));
test('a blank box never matches', () => assert.equal(v('grams', { ...G, kcl: '' }, true), 'cannot_tell'));
test('confirmed WHO table matches', () => assert.equal(v('litre', { sodium: '75', potassium: '20', chloride: '65', citrate: '10', glucose: '75' }, true), 'matches'));
test('ORSL drink does not match', () => assert.equal(v('drink', { sodium: '117', potassium: '79', chloride: '147', sugar: '12' }, true), 'does_not_match'));
test('camera reading g as 9 suggests only what kept its decimal point', () => {
  const t = 'Sodium Chloride IP 2.609\nPotassium Chiorice IP 1.509\nSodium Citrate IP 2900\nDextrose Anhydrous IP 13509';
  assert.deepEqual(suggest(t, parseLabel(t)).values, { nacl: 2.6, kcl: 1.5 }); // a lost decimal point is never guessed
});
test('mmol numbers typed into gram boxes give no verdict', () => assert.equal(v('grams', { nacl: '75', kcl: '20', citrateSalt: '10', glucose: '75' }, true), 'cannot_tell'));
test('gram numbers typed into mmol boxes give no verdict', () => assert.equal(v('litre', { sodium: '2.6', potassium: '1.5', chloride: '2', citrate: '2.9', glucose: '13.5' }, true), 'cannot_tell'));
test('a header that mentions concentrations picks the mmol boxes', () => {
  const t = '21.80 g of Electral in 1 Litre of water supplies electrolytes in the following concentrations';
  assert.equal(suggest(t, parseLabel(t)).type, 'litre');
});
const S = { nacl: '0.52', kcl: '0.3', citrateSalt: '0.58', glucose: '2.7' };
test('a 200 ml sachet of the WHO formula matches', () => assert.equal(v('grams200', S, true), 'matches'));
test('a small sachet entered as 1 litre gives no verdict', () => assert.equal(v('grams', S, true), 'cannot_tell'));
test('a 1 litre sachet entered as 200 ml gives no verdict', () => assert.equal(v('grams200', G, true), 'cannot_tell'));
