(() => {
  const { restaurant, key, normalize } = FoodMemory;
  let records = {}, currentUrl = '', timer, dialogHost, editorPage;
  const samePage = (before, after) => before === after || (restaurant(before)?.id && restaurant(before)?.id === restaurant(after)?.id);
  const badges = new Map();
  const style = `:host{font:13px/1.5 system-ui,sans-serif;color:#243b32}*{box-sizing:border-box}button,input,textarea,select{font:inherit}button{cursor:pointer;border:1px solid #b7cfc1;border-radius:9px;background:#f2faf5;color:#24543c;padding:7px 10px}button:hover{background:#e4f2e8}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #408b64;outline-offset:2px}.avoid{background:#fff0eb;color:#933f2b;border-color:#efc5b8}.again{background:#e7f6eb;color:#215934}small{display:block;color:#63726b}label{display:block;margin:12px 0 4px}input,textarea,select{width:100%;padding:9px;border:1px solid #b5c8bc;border-radius:7px;background:white;color:#20392c}textarea{resize:vertical}dialog{width:min(420px,92vw);border:1px solid #d4dfd7;border-radius:18px;padding:24px;color:#20392c;background:#fffef9;box-shadow:0 20px 80px #0004}dialog::backdrop{background:#142b2259}h2{font-size:21px;margin:0 0 8px}.actions{display:flex;gap:8px;margin-top:18px;flex-wrap:wrap}.primary{background:#245b3e;color:white}.error{color:#a33122;margin-top:10px}.dock{box-shadow:0 3px 18px #0002;background:#fffef9;padding:12px;border:1px solid #d4dfd7;border-radius:12px;max-width:260px}`;
  function host() {
    const el = document.createElement('food-memory-ui');
    const shadow = el.attachShadow({ mode: 'open' });
    const css = document.createElement('style'); css.textContent = style; shadow.append(css);
    return { el, shadow };
  }
  function node(tag, text) { const el = document.createElement(tag); if (text) el.textContent = text; return el; }
  const dock = host();
  dock.el.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483646';
  const box = node('div'); box.className = 'dock';
  box.append(node('small', 'Food Memory · 0.1.9'));
  const add = node('button', '＋ Remember a dish');
  const status = node('small');
  const memories = node('details');
  const summary = node('summary', 'Your notes here');
  const memoryList = node('div'); memoryList.style.cssText = 'max-height:220px;overflow:auto;display:grid;gap:6px;margin-top:8px';
  memories.append(summary, memoryList);
  let memorySignature = '';
  box.append(add, status, memories); dock.shadow.append(box);
  status.textContent = 'Loading your memories…';
  document.body.append(dock.el);
  add.addEventListener('click', () => edit(window.getSelection()?.toString().trim().slice(0, 160) || ''));
  function edit(dish, selectedContext) {
    const context = selectedContext || restaurant(location.href);
    const editorUrl = location.href;
    editorPage = editorUrl;
    if (!context) return;
    dialogHost?.remove();
    const ui = host(); dialogHost = ui.el;
    const dialog = node('dialog');
    const heading = node('h2', 'Remember this dish'); heading.id = 'title';
    dialog.setAttribute('aria-labelledby', 'title');
    const form = node('form');
    form.append(heading, node('small', context.label));
    function field(label, tag, id) {
      const caption = node('label', label); caption.htmlFor = id;
      const input = node(tag); input.id = id; form.append(caption, input); return input;
    }
    const name = field('Exact dish name', 'input', 'dish'); name.value = dish; name.required = true; name.maxLength = 160;
    form.append(node('small', 'Confirm the dish name. Notes apply to this restaurant listing only.'));
    const preference = field('Next time', 'select', 'preference');
    for (const [value, label] of [['avoid', 'Avoid next time'], ['again', 'Order again'], ['note', 'Just a note']]) {
      const option = node('option', label); option.value = value; preference.append(option);
    }
    const note = field('Reason or variant (optional)', 'textarea', 'note'); note.maxLength = 500; note.rows = 3;
    const originalKey = dish ? key(context.id, dish) : null;
    const existing = records[originalKey];
    if (existing) { preference.value = existing.preference; note.value = existing.note; }
    form.append(node('small', 'Variant notes appear at dish level. Saved only in this browser.'));
    const actions = node('div'); actions.className = 'actions';
    const save = node('button', 'Save memory'); save.type = 'submit'; save.className = 'primary';
    const cancel = node('button', 'Cancel'); cancel.type = 'button'; cancel.onclick = () => dialog.close();
    actions.append(save, cancel);
    const error = node('div'); error.className = 'error'; error.setAttribute('role', 'alert');
    if (existing) {
      const remove = node('button', 'Delete'); remove.type = 'button';
      remove.onclick = async () => { try { await chrome.storage.local.remove(originalKey); dialog.close(); } catch { error.textContent = 'Could not delete. Try again.'; } };
      actions.append(remove);
    }
    form.append(actions, error); dialog.append(form); ui.shadow.append(dialog); document.body.append(ui.el);
    dialog.addEventListener('close', () => ui.el.remove());
    form.onsubmit = async event => {
      event.preventDefault();
      if (!samePage(editorUrl, location.href)) { error.textContent = 'Page changed. Close this and try again.'; return; }
      if (!name.value.trim()) { error.textContent = 'Enter a dish name.'; return; }
      save.disabled = true;
      try {
        const entryKey = key(context.id, name.value);
        await chrome.storage.local.set({ [entryKey]: { restaurantId: context.id, restaurant: context.label, url: context.url, dish: name.value.trim(), preference: preference.value, note: note.value.trim(), updatedAt: new Date().toISOString() } });
        // Renaming creates a separate memory so it cannot silently overwrite/delete another dish.
        dialog.close();
      } catch { error.textContent = 'Could not save. Reload the page and try again.'; }
      finally { save.disabled = false; }
    };
    dialog.showModal(); name.focus();
  }
  function scan() {
    const context = restaurant(location.href);
    if (currentUrl !== location.href) {
      currentUrl = location.href;
      for (const ui of badges.values()) ui.el.remove();
      badges.clear();
      if (editorPage && !samePage(editorPage, location.href)) dialogHost?.remove();
    }
    // Keep the panel alive independently of page recognition and card parsing.
    if (!dock.el.isConnected) document.body.append(dock.el);
    add.disabled = !context;
    memories.hidden = !context;
    let candidates = new Map();
    let detectionFailed = false;
    try { candidates = FoodMemoryAdapter.detect(document, location.href, records); }
    catch (error) { detectionFailed = true; console.warn('Food Memory: menu detection failed', error); }
    for (const [heading, ui] of badges) {
      if (!candidates.has(heading) || ui.dish !== candidates.get(heading).dish || ui.restaurantId !== candidates.get(heading).context.id || !ui.el.isConnected) { ui.el.remove(); badges.delete(heading); }
    }
    for (const [heading, { dish, context: dishContext }] of candidates) {
      let ui = badges.get(heading);
      if (!ui) {
        ui = host(); ui.dish = dish; ui.restaurantId = dishContext.id; ui.button = node('button'); ui.button.onclick = () => edit(dish, dishContext);
        ui.el.style.cssText = 'display:block;margin:7px 0'; ui.shadow.append(ui.button);
        heading.insertAdjacentElement('afterend', ui.el); badges.set(heading, ui);
      }
      const saved = records[key(dishContext.id, dish)];
      const label = saved ? `${saved.preference === 'avoid' ? 'Avoid next time' : saved.preference === 'again' ? 'Order again' : 'Your note'}${saved.note ? ' · ' + saved.note : ''} · ${new Date(saved.updatedAt).toLocaleDateString()}` : '＋ Remember this dish';
      if (ui.button.textContent !== label) ui.button.textContent = label;
      ui.button.className = saved?.preference || '';
      ui.button.setAttribute('aria-label', `${label} — ${dish}. Click to edit.`);
    }
    if (!context) {
      const message = detectionFailed ? 'Menu detection unavailable. Open a restaurant menu to save a note.' : 'Open a restaurant menu to save a note. Search reminders appear when a result identifies its restaurant.';
      if (status.textContent !== message) status.textContent = message;
      return;
    }
    const restaurantMemories = Object.values(records).filter(record => record.restaurantId === context.id);
    const count = restaurantMemories.length;
    const signature = JSON.stringify([context.id, restaurantMemories]);
    if (signature !== memorySignature) {
      memorySignature = signature;
      memoryList.replaceChildren();
      for (const saved of restaurantMemories) {
        const button = node('button', `${saved.dish} · ${saved.preference === 'avoid' ? 'Avoid' : saved.preference === 'again' ? 'Order again' : 'Note'}${saved.note ? ' · ' + saved.note : ''}`);
        button.className = saved.preference;
        button.onclick = () => edit(saved.dish);
        memoryList.append(button);
      }
      if (!count) memoryList.append(node('small', 'No dishes saved for this restaurant yet.'));
    }
    const message = candidates.size ? `${count} saved here · ${candidates.size} dishes detected` : `${count} saved here · Select a dish name, then tap above. Automatic detection unavailable.`;
    if (status.textContent !== message) status.textContent = message;
  }
  function schedule() { if (!timer) timer = setTimeout(() => { timer = null; scan(); }, 250); }
  chrome.storage.local.get(null).then(data => {
    records = Object.fromEntries(Object.entries(data).filter(([k]) => k.startsWith('food-memory:')));
    scan();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, characterData: true });
    // Covers history.pushState navigation without injecting into Swiggy's JavaScript world.
    setInterval(() => { if (currentUrl !== location.href || !dock.el.isConnected) schedule(); }, 800);
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      for (const [k, change] of Object.entries(changes)) if (k.startsWith('food-memory:')) {
        if (change.newValue) records[k] = change.newValue; else delete records[k];
      }
      schedule();
    });
  }).catch(() => { status.textContent = 'Storage unavailable. Reload this page.'; document.body.append(dock.el); });
})();
