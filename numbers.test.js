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
