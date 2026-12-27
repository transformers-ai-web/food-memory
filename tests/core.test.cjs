const { test } = require('node:test');
const assert = require('node:assert/strict');
const { restaurant, key, parseBackup, suggest } = require('../extension/core.js');
test('actual restaurant search URL resolves to the same restaurant and canonical menu URL', () => {
  const menu = 'https://www.swiggy.com/city/bangalore/up-wala-marathalli-brookefield-rest700771';
  const search = menu + '/search?hideHeader=false&query=cha';
  assert.deepEqual(restaurant(search), restaurant(menu));
  assert.equal(restaurant(search).id, '700771');
  assert.equal(restaurant(search).url, menu);
  assert.deepEqual(restaurant(menu + '/search/'), restaurant(menu));
  assert.equal(restaurant(menu + '/unrecognised'), null);
});
test('restaurant identity survives slug changes and tracking parameters', () => {
  assert.equal(restaurant('https://www.swiggy.com/city/bangalore/example-rest123?source=search').id, '123');
  assert.equal(restaurant('https://www.swiggy.com/city/bangalore/renamed-rest123').id, '123');
});
test('unsupported and non-menu pages never borrow a restaurant identity', () => {
  for (const url of ['https://www.swiggy.com/checkout', 'https://www.swiggy.com/search?rest123', 'https://evil.test/a-rest123', 'https://www.swiggy.com/city/bangalore', 'invalid']) assert.equal(restaurant(url), null);
});
test('same dish at different restaurant branches never shares a key', () => {
  assert.notEqual(key('123', 'Paneer Biryani'), key('456', 'Paneer Biryani'));
});
test('formatting differences match but variants and similar dishes do not', () => {
  assert.equal(key('123', ' Paneer   Biryani '), key('123', 'paneer biryani'));
  assert.notEqual(key('123', 'Paneer Biryani'), key('123', 'Paneer Biryani (Large)'));
  assert.notEqual(key('123', 'Chicken Biryani'), key('123', 'Chicken Dum Biryani'));
  assert.throws(() => key('123', ' '));
});
const memory = { restaurantId: '123', restaurant: 'example', url: 'https://www.swiggy.com/city/x/example-rest123', dish: 'Paneer Biryani', preference: 'avoid', note: 'too oily', updatedAt: '2026-01-02T00:00:00.000Z' };
const backup = (...memories) => JSON.stringify({ version: 1, memories });
test('an export reads back under the same storage key', () => {
  assert.deepEqual(parseBackup(backup(memory)), { [key('123', 'Paneer Biryani')]: memory });
});
test('duplicate entries in a backup keep the newest', () => {
  const newer = { ...memory, note: 'better now', updatedAt: '2026-02-01T00:00:00.000Z' };
  for (const list of [[memory, newer], [newer, memory]]) assert.equal(Object.values(parseBackup(backup(...list)))[0].note, 'better now');
});
test('invalid or unsafe backups are rejected whole', () => {
  for (const bad of [{ url: 'javascript:alert(1)' }, { restaurantId: '456' }, { preference: 'x' }, { dish: ' ' }, { note: 'a'.repeat(501) }, { updatedAt: 'soon' }]) assert.throws(() => parseBackup(backup(memory, { ...memory, ...bad })));
  for (const text of ['not json', '{}', JSON.stringify({ version: 2, memories: [] }), backup(null)]) assert.throws(() => parseBackup(text));
});
test('dish suggestions tolerate typos without matching unrelated dishes', () => {
  const names = ['Butter Noodles', 'Paneer Noodles', 'Veg Fried Rice', 'Paneer Tikka'];
  assert.deepEqual(suggest('nudles', names), ['Butter Noodles', 'Paneer Noodles']);
  assert.deepEqual(suggest('panner tika', names), ['Paneer Tikka']);
  assert.deepEqual(suggest('buter', names), ['Butter Noodles']);
  assert.deepEqual(suggest('frid rise', names), ['Veg Fried Rice']);
  assert.deepEqual(suggest('pizza', names), []);
  assert.deepEqual(suggest('', names), names);
});
