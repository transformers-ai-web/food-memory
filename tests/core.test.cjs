const { test } = require('node:test');
const assert = require('node:assert/strict');
const { restaurant, key } = require('../extension/core.js');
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
