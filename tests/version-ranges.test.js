// A project's game versions as Modrinth's "Compatibility" shows them
// (src/shared/versionRanges.js)
const test = require('node:test');
const assert = require('node:assert/strict');

const { versionGroups } = require('../src/shared/versionRanges');

// newest first, as Modrinth's tag list
const ALL = [
  { version: '26w10a', type: 'snapshot', date: '2026-03-05T00:00:00Z' },
  { version: '26.1', type: 'release', date: '2026-02-01T00:00:00Z' },
  { version: '1.21.4', type: 'release', date: '2024-12-03T00:00:00Z' },
  { version: '1.21.3', type: 'release', date: '2024-10-23T00:00:00Z' },
  { version: '1.21.2', type: 'release', date: '2024-10-22T00:00:00Z' },
  { version: '1.21.1', type: 'release', date: '2024-08-08T00:00:00Z' },
  { version: '1.21', type: 'release', date: '2024-06-13T00:00:00Z' },
  { version: '1.20.6', type: 'release', date: '2024-04-29T00:00:00Z' },
  { version: '1.20.5', type: 'release', date: '2024-04-23T00:00:00Z' },
  { version: '1.20.4', type: 'release', date: '2023-12-07T00:00:00Z' },
  { version: '1.20.3', type: 'release', date: '2023-12-05T00:00:00Z' },
  { version: '1.20.2', type: 'release', date: '2023-09-21T00:00:00Z' },
  { version: '1.20.1', type: 'release', date: '2023-06-12T00:00:00Z' },
  { version: '1.20', type: 'release', date: '2023-06-07T00:00:00Z' },
  { version: '1.19.2', type: 'release', date: '2022-08-05T00:00:00Z' },
  { version: 'b1.7.3', type: 'beta', date: '2011-07-08T00:00:00Z' },
  { version: 'b1.7', type: 'beta', date: '2011-06-30T00:00:00Z' },
];
const labels = (vs) => versionGroups(vs, ALL).map((g) => g.label);

test('a whole line of releases is "major.x"', () => {
  assert.deepEqual(labels(['1.21', '1.21.1', '1.21.2', '1.21.3', '1.21.4']), ['1.21.x']);
});

test('part of a line is a range, newest first, with a gap starting another', () => {
  assert.deepEqual(labels(['1.20.1', '1.20.2', '1.20.3', '1.20.4', '1.19.2']), ['1.20.1–1.20.4', '1.19.2']);
  assert.deepEqual(labels(['1.20.1', '1.20.4']), ['1.20.4', '1.20.1']);
});

test('a snapshot newer than the newest release goes first', () => {
  assert.deepEqual(labels(['26w10a', '26.1', '1.21.4']), ['26w10a', '26.1', '1.21.4']);
});

test('old betas come together at the end', () => {
  assert.deepEqual(labels(['1.19.2', 'b1.7', 'b1.7.3']), ['1.19.2', 'b1.7–b1.7.3']);
});

test('without the full list, or with versions it does not know, nothing is lost', () => {
  assert.deepEqual(versionGroups(['1.21.4', '1.20.1'], []).map((g) => g.label), ['1.21.4', '1.20.1']);
  assert.deepEqual(labels(['27.1', '1.21.4']), ['27.1', '1.21.4']);
  assert.deepEqual(versionGroups([], ALL), []);
});
