import test from 'node:test';
import assert from 'node:assert/strict';
import { ROWS, run } from './benchmark.js';

for (const row of ROWS) test(`published label: ${row[0]}`, () => assert.equal(run(row), row[3]));
