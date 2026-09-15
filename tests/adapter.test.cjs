const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseHTML } = require('linkedom');
const fs = require('node:fs');
require('../extension/core.js');
const { detect } = require('../extension/adapter.js');
const url = 'https://www.swiggy.com/city/bangalore/example-rest123';
const records = { saved: { dish: 'Paneer Biryani', restaurantId: '123' } };
function documentFor(markup) { return parseHTML('<html><body>' + markup + '</body></html>').document; }
test('reminder target survives Add changing to quantity controls', () => {
  const document = documentFor('<article><h3>Paneer Biryani</h3><span>₹200</span><button>Add</button></article>');
  assert.equal(detect(document, url, records).size, 1);
  document.querySelector('button').textContent = '+';
  assert.equal(detect(document, url, records).size, 1);
});
test('saved dish in a plain-text search result is detected after adding', () => {
  const document = documentFor('<article><div><span>Paneer Biryani</span></div><span>₹200</span><button aria-label="Decrease quantity">−</button><span>1</span><button>+</button></article>');
  assert.equal(detect(document, url + '?query=paneer', records).size, 1);
});
test('nested heading text produces only one reminder', () => {
  const document = documentFor('<article><h3><span>Paneer Biryani</span></h3><span>₹200</span><button>Add</button></article>');
  assert.equal(detect(document, url, records).size, 1);
});
test('global search uses each result restaurant, never a previously visited restaurant', () => {
  const document = documentFor('<article><a href="https://www.swiggy.com/city/bangalore/other-rest456">Restaurant</a><h3>Paneer Biryani</h3><span>₹200</span><button>Add</button></article>');
  const results = [...detect(document, 'https://www.swiggy.com/search', records).values()];
  assert.equal(results.length, 1);
  assert.equal(results[0].context.id, '456');
});
test('unattributed search/cart rows are skipped instead of attaching the wrong note', () => {
  const document = documentFor('<article><span>Paneer Biryani</span><span>₹200</span><button>+</button></article>');
  assert.equal(detect(document, 'https://www.swiggy.com/checkout', records).size, 0);
});
test('new dish gets its own identity and no control means no card', () => {
  const document = documentFor('<article><span>Paneer Biryani Large</span><span>₹200</span><button>Add</button></article><article><h3>Paneer Biryani</h3><span>₹200</span></article>');
  const results = [...detect(document, url, records).values()];
  assert.equal(results.length, 1);
  assert.equal(results[0].dish, 'Paneer Biryani Large');
});
test('unsaved search dishes with plain text titles each get a target before Add', () => {
  const document = documentFor('<nav>Home / Bangalore / UP Wala</nav>' + ['Soya Tandoori Chaap', 'Soya Malai Chaap'].map(dish => `<article><div><div><span>${dish}</span></div><span>₹239</span><p>3.9 (57)</p><p>Delhi Ki Special Soya Chaap Is Now at UP Wala</p></div><div><img><div>ADD</div><span>Customisable</span></div></article>`).join(''));
  const results = [...detect(document, url + '?query=chap', {}).values()];
  assert.deepEqual(results.map(result => result.dish), ['Soya Tandoori Chaap', 'Soya Malai Chaap']);
});
test('highlighted search words are kept in one full title', () => {
  const document = documentFor('<article><div><span>Soya Tandoori </span><mark>Chaap</mark></div><span>₹239</span><button>ADD</button></article>');
  assert.deepEqual([...detect(document, url, {}).values()].map(result => result.dish), ['Soya Tandoori Chaap']);
});
test('user search markup with numeric-only price is detected and survives inline insertion', () => {
  const details = fs.readFileSync('tests/fixtures/swiggy-search-details.html', 'utf8');
  // User supplied the details column; sibling Add column is a fixture assumption.
  const document = documentFor('<article>' + details + '<div><button>ADD</button></div></article>');
  const first = detect(document, url, {});
  assert.deepEqual([...first.values()].map(result => result.dish), ['Soya Malai Chaap']);
  const title = [...first.keys()][0];
  title.insertAdjacentElement('afterend', document.createElement('food-memory-ui'));
  assert.equal(detect(document, url, {}).size, 1);
  document.querySelector('button').textContent = '+';
  assert.equal(detect(document, url, {}).size, 1);
});
test('both supplied details columns work without assuming an Add sibling', () => {
  const search = fs.readFileSync('tests/fixtures/swiggy-search-details.html', 'utf8');
  const main = search.replace('<div aria-hidden="true" class="sc-dlfnOL hJCbXn sc-fbkfui iCCMct">Soya Malai Chaap</div>', '<h3 aria-hidden="true" class="sc-dlfnOL hJCbXn sc-fbkfui iCCMct">Soya Malai Chaap</h3>');
  for (const markup of [main, search]) {
    const document = documentFor(markup);
    const results = detect(document, url, {});
    assert.deepEqual([...results.values()].map(item => item.dish), ['Soya Malai Chaap']);
    [...results.keys()][0].insertAdjacentElement('afterend', document.createElement('food-memory-ui'));
    assert.equal(detect(document, url, {}).size, 1);
    assert.equal(detect(document, 'https://www.swiggy.com/search', {}).size, 0);
  }
});
