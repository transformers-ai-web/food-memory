const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');
async function start(url, options = {}) {
  const { document } = parseHTML('<html><body>' + (options.markup || '<main></main>') + '</body></html>');
  const createElement = document.createElement.bind(document);
  document.createElement = tag => {
    const el = createElement(tag);
    if (tag === 'dialog') {
      el.showModal = () => el.setAttribute('open', '');
      el.close = () => el.dispatchEvent(new document.defaultView.Event('close'));
    }
    return el;
  };
  const timers = [];
  let interval;
  const context = vm.createContext({
    document, location: { href: url }, URL, console,
    window: { getSelection: () => '' },
    MutationObserver: class { observe() {} },
    setTimeout: callback => { timers.push(callback); return timers.length; },
    clearTimeout() {}, setInterval: callback => { interval = callback; },
    chrome: { storage: {
      local: {
        get: () => options.storageFailure ? Promise.reject(new Error('storage')) : Promise.resolve({ ...options.stored }),
        set: async data => { Object.assign(options.stored ||= {}, data); }
      },
      onChanged: { addListener() {} }
    } }
  });
  for (const file of ['core.js', 'adapter.js']) vm.runInContext(fs.readFileSync('extension/' + file, 'utf8'), context);
  if (options.adapterFailure) context.FoodMemoryAdapter.detect = () => { throw new Error('test adapter failure'); };
  vm.runInContext(fs.readFileSync('extension/content.js', 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  return { document, context, tick: () => { interval(); while (timers.length) timers.shift()(); } };
}
test('actual search URL enables the dock, inline reminder, and manual editor', async () => {
  const markup = fs.readFileSync('tests/fixtures/swiggy-search-details.html', 'utf8');
  const app = await start('https://www.swiggy.com/city/bangalore/up-wala-marathalli-brookefield-rest700771/search?hideHeader=false&query=cha', { markup: '<main>' + markup + '</main>' });
  const inline = app.document.querySelector('main food-memory-ui');
  assert.ok(inline);
  assert.match(inline.shadowRoot.querySelector('button').textContent, /Remember this dish/);
  const dock = [...app.document.body.children].find(el => el.tagName.toLowerCase() === 'food-memory-ui');
  const manual = dock.shadowRoot.querySelector('button');
  assert.equal(manual.disabled, false);
  manual.dispatchEvent(new app.document.defaultView.Event('click', { bubbles: true }));
  assert.ok([...app.document.querySelectorAll('food-memory-ui')].some(el => el.shadowRoot.querySelector('dialog[open]')));
});
test('panel stays visible on main search and checkout without guessing a restaurant', async () => {
  for (const path of ['/search', '/checkout', '/']) {
    const { document } = await start('https://www.swiggy.com' + path);
    const panel = document.querySelector('food-memory-ui');
    assert.ok(panel?.isConnected);
    assert.match(panel.shadowRoot.textContent || panel.shadowRoot.innerHTML, /Open a restaurant menu/);
    assert.equal(panel.shadowRoot.querySelector('button').hidden, true);
  }
});
test('adapter exception cannot hide the panel or prevent manual saving', async () => {
  const { document } = await start('https://www.swiggy.com/city/bangalore/test-rest123', { adapterFailure: true });
  const panel = document.querySelector('food-memory-ui');
  assert.ok(panel?.isConnected);
  assert.equal(panel.shadowRoot.querySelector('button').hidden, false);
  assert.match(panel.shadowRoot.innerHTML, /Automatic detection unavailable/);
});
test('panel recovers if the site removes it and remains visible after navigation', async () => {
  const app = await start('https://www.swiggy.com/city/bangalore/test-rest123');
  app.document.querySelector('food-memory-ui').remove();
  app.context.location.href = 'https://www.swiggy.com/search';
  app.tick();
  assert.ok(app.document.querySelector('food-memory-ui')?.isConnected);
});
test('storage failure leaves a visible recovery message', async () => {
  const { document } = await start('https://www.swiggy.com/search', { storageFailure: true });
  assert.match(document.querySelector('food-memory-ui').shadowRoot.innerHTML, /Storage unavailable/);
});
test('Swiggy Add does not open the editor or cancel the cart click', async () => {
  const app = await start('https://www.swiggy.com/city/bangalore/test-rest123', {
    markup: '<article><h3>Paneer Biryani</h3><span>₹200</span><button id="swiggy-add">Add</button></article>'
  });
  const button = app.document.querySelector('#swiggy-add');
  let cartClicks = 0;
  button.addEventListener('click', () => cartClicks++);
  const event = new app.document.defaultView.Event('click', { bubbles: true, cancelable: true });
  button.dispatchEvent(event);
  app.tick();
  const dialog = [...app.document.querySelectorAll('food-memory-ui')].map(el => el.shadowRoot.querySelector('dialog')).find(Boolean);
  assert.equal(dialog, undefined);
  assert.equal(cartClicks, 1);
  assert.equal(event.defaultPrevented, false);
});
test('quantity increases do not reopen the editor', async () => {
  const app = await start('https://www.swiggy.com/city/bangalore/test-rest123', {
    markup: '<article><h3>Paneer Biryani</h3><span>₹200</span><button>+</button></article>'
  });
  app.document.querySelector('button').dispatchEvent(new app.document.defaultView.Event('click', { bubbles: true }));
  app.tick();
  assert.equal([...app.document.querySelectorAll('food-memory-ui')].some(el => el.shadowRoot.querySelector('dialog')), false);
});
test('search Add with nested divs does not open editor', async () => {
  const app = await start('https://www.swiggy.com/city/bangalore/test-rest123?query=paneer', {
    markup: '<article role="button"><h3>Paneer Biryani</h3><span>₹200</span><div><span>Add</span><span id="plus">+</span></div></article>'
  });
  app.document.querySelector('#plus').dispatchEvent(new app.document.defaultView.Event('click', { bubbles: true }));
  app.tick();
  const dialog = [...app.document.querySelectorAll('food-memory-ui')].map(el => el.shadowRoot.querySelector('dialog')).find(Boolean);
  assert.equal(dialog, undefined);
});
test('Remember button opens editor and search query changes keep it open', async () => {
  const app = await start('https://www.swiggy.com/city/bangalore/test-rest123?query=paneer', {
    markup: '<article><h3>Paneer Biryani</h3><span>₹200</span><button>Add</button></article>'
  });
  app.document.querySelector('article food-memory-ui').shadowRoot.querySelector('button').click();
  app.context.location.href = 'https://www.swiggy.com/city/bangalore/test-rest123';
  app.tick();
  assert.ok([...app.document.querySelectorAll('food-memory-ui')].some(el => el.shadowRoot.querySelector('dialog[open]')));
  app.context.location.href = 'https://www.swiggy.com/city/bangalore/other-rest456';
  app.tick();
  assert.equal([...app.document.querySelectorAll('food-memory-ui')].some(el => el.shadowRoot.querySelector('dialog')), false);
});
test('disabled Add and add-address buttons never open a dish editor', async () => {
  const app = await start('https://www.swiggy.com/city/bangalore/test-rest123', {
    markup: '<button disabled><span id="disabled">Add</span></button><button id="address">Add address</button>'
  });
  for (const id of ['disabled', 'address']) app.document.getElementById(id).dispatchEvent(new app.document.defaultView.Event('click', { bubbles: true }));
  app.tick();
  assert.equal([...app.document.querySelectorAll('food-memory-ui')].some(el => el.shadowRoot.querySelector('dialog')), false);
});
test('search results receive inline Remember buttons without any saved notes or Add click', async () => {
  const app = await start('https://www.swiggy.com/city/bangalore/up-wala-rest123?query=chap', {
    markup: ['Soya Tandoori Chaap', 'Soya Malai Chaap'].map(dish => `<article><div><div>${dish}</div><span>₹239</span><p>Delhi Ki Special Soya Chaap</p></div><div><button>ADD</button><span>Customisable</span></div></article>`).join('')
  });
  const buttons = [...app.document.querySelectorAll('article food-memory-ui')].map(el => el.shadowRoot.querySelector('button'));
  assert.equal(buttons.length, 2);
  assert.ok(buttons.every(button => button.textContent.includes('Remember this dish')));
});
test('user numeric-price search markup gets Remember directly below the dish title', async () => {
  const details = fs.readFileSync('tests/fixtures/swiggy-search-details.html', 'utf8');
  const app = await start('https://www.swiggy.com/city/bangalore/up-wala-rest123?query=chap', { markup: '<article>' + details + '<button>ADD</button></article>' });
  const title = [...app.document.querySelectorAll('div[aria-hidden="true"]')].find(el => el.textContent === 'Soya Malai Chaap');
  assert.equal(title.nextElementSibling.tagName.toLowerCase(), 'food-memory-ui');
  assert.match(title.nextElementSibling.shadowRoot.querySelector('button').textContent, /Remember this dish/);
});
test('switching from supplied main-menu h3 to search div keeps an inline button', async () => {
  const search = fs.readFileSync('tests/fixtures/swiggy-search-details.html', 'utf8');
  const main = search.replace('<div aria-hidden="true" class="sc-dlfnOL hJCbXn sc-fbkfui iCCMct">Soya Malai Chaap</div>', '<h3 aria-hidden="true" class="sc-dlfnOL hJCbXn sc-fbkfui iCCMct">Soya Malai Chaap</h3>');
  const app = await start('https://www.swiggy.com/city/bangalore/up-wala-rest123', { markup: '<main>' + main + '</main>' });
  assert.ok(app.document.querySelector('main food-memory-ui'));
  app.document.querySelector('main').innerHTML = search;
  app.context.location.href += '?query=chap';
  app.tick();
  const ui = app.document.querySelector('main food-memory-ui');
  assert.ok(ui);
  assert.match(ui.shadowRoot.querySelector('button').textContent, /Remember this dish/);
});
test('manual editor suggests the dishes on this menu', async () => {
  const app = await start('https://www.swiggy.com/city/bangalore/test-rest123', {
    markup: ['Paneer Noodles', 'Butter Noodles'].map(dish => `<article><h3>${dish}</h3><span>₹235</span><button>Add</button></article>`).join('')
  });
  const dock = [...app.document.body.children].find(el => el.tagName.toLowerCase() === 'food-memory-ui');
  dock.shadowRoot.querySelector('button').click();
  const dialog = [...app.document.querySelectorAll('food-memory-ui')].map(el => el.shadowRoot.querySelector('dialog')).find(Boolean);
  const field = dialog.querySelector('#dish');
  const offered = () => [...dialog.querySelectorAll('[role="option"]')].map(option => option.textContent);
  const press = key => { const event = new app.document.defaultView.Event('keydown', { cancelable: true }); event.key = key; field.dispatchEvent(event); };
  field.value = 'nudles';
  field.dispatchEvent(new app.document.defaultView.Event('input'));
  assert.deepEqual(offered(), ['Paneer Noodles', 'Butter Noodles']);
  press('ArrowDown'); press('ArrowDown'); press('Enter');
  assert.equal(field.value, 'Butter Noodles');
  assert.equal(dialog.querySelector('#dishes').hidden, true);
});
test('panel can be minimised and stays minimised on the next page load', async () => {
  const stored = {};
  const parts = app => {
    const shadow = app.document.querySelector('food-memory-ui').shadowRoot;
    return { box: shadow.querySelector('div.dock'), minimise: shadow.querySelector('[title="Minimise"]'), restore: shadow.querySelector('button.dock') };
  };
  const first = parts(await start('https://www.swiggy.com/city/bangalore/test-rest123', { stored }));
  first.minimise.click();
  assert.equal(first.box.hidden, true);
  assert.equal(first.restore.hidden, false);
  const next = parts(await start('https://www.swiggy.com/city/bangalore/test-rest123', { stored }));
  assert.equal(next.box.hidden, true);
  next.restore.click();
  assert.equal(next.box.hidden, false);
  assert.equal(next.restore.hidden, true);
});
