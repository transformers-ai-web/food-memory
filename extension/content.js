(() => {
  const { restaurant, key, normalize, suggest } = FoodMemory;
  let records = {}, currentUrl = '', timer, dialogHost, editorPage;
  const samePage = (before, after) => before === after || (restaurant(before)?.id && restaurant(before)?.id === restaurant(after)?.id);
  const badges = new Map();
  const style = `:host{font:13px/1.5 system-ui,sans-serif;color:#243b32}*{box-sizing:border-box}button,input,textarea,select{font:inherit}button{cursor:pointer;border:1px solid #b7cfc1;border-radius:9px;background:#f2faf5;color:#24543c;padding:7px 10px}button:hover{background:#e4f2e8}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #408b64;outline-offset:2px}.avoid{background:#fff0eb;color:#933f2b;border-color:#efc5b8}.again{background:#e7f6eb;color:#215934}small{display:block;color:#63726b}label{display:block;margin:12px 0 4px}input,textarea,select{width:100%;padding:9px;border:1px solid #b5c8bc;border-radius:7px;background:white;color:#20392c}textarea{resize:vertical}dialog{width:min(420px,92vw);border:1px solid #d4dfd7;border-radius:18px;padding:24px;color:#20392c;background:#fffef9;box-shadow:0 20px 80px #0004}dialog::backdrop{background:#142b2259}h2{font-size:21px;margin:0 0 8px}.actions{display:flex;gap:8px;margin-top:18px;flex-wrap:wrap}.primary{background:#245b3e;color:white}.error{color:#a33122;margin-top:10px}.list{max-height:180px;overflow:auto;border:1px solid #b5c8bc;border-radius:7px;margin-top:4px;background:white}.list div{padding:8px 9px;cursor:pointer}.list div:hover,.list [aria-selected="true"]{background:#e4f2e8}.title{display:flex;align-items:center;gap:7px;margin-bottom:9px;padding-right:26px}.logo{width:22px;height:22px;flex:none}.dock.bubble{width:48px;height:48px;padding:0;border:0;border-radius:50%;float:right;background:transparent;box-shadow:0 4px 14px #0004;transition:transform .15s}.dock.bubble:hover{background:transparent;transform:scale(1.08)}.dock.bubble svg{display:block}.dock.bubble[hidden]{display:none}.minimise{position:absolute;top:12px;right:10px;width:22px;height:22px;padding:0;display:grid;place-items:center;border:0;border-radius:50%;background:transparent;color:#63726b;font-size:16px;line-height:1}.minimise[hidden]{display:none}.dock{box-shadow:0 3px 18px #0002;background:#fffef9;padding:12px;border:1px solid #d4dfd7;border-radius:12px;max-width:260px}`;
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
  // The extension's bookmark-and-bowl mark, drawn inline so no page-visible files are needed.
  const mark = '<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><rect width="100" height="100" rx="50" fill="#245b3e"/><path fill="#fff8eb" d="M29 19h42v62L50 68 29 81z"/><path fill="none" stroke="#245b3e" stroke-width="3.5" stroke-linecap="round" d="M43 28q-4 4 0 7t0 7M50 28q-4 4 0 7t0 7M57 28q-4 4 0 7t0 7"/><path fill="#245b3e" d="M35 47h30v4h-1a14 13 0 0 1-28 0h-1z"/></svg>';
  const title = node('div'); title.className = 'title';
  const logo = node('span'); logo.className = 'logo'; logo.innerHTML = mark;
  title.append(logo, node('small', 'Food Memory · 0.2.0'));
  box.append(title);
  const add = node('button', '＋ Remember a dish');
  const status = node('small');
  const memories = node('details');
  const summary = node('summary', 'Your notes here');
  const memoryList = node('div'); memoryList.style.cssText = 'max-height:220px;overflow:auto;display:grid;gap:6px;margin-top:8px';
  memories.append(summary, memoryList);
  let memorySignature = '';
  // Minimised state is remembered so the panel stays out of the way on every page.
  const minimiseKey = 'food-memory-panel-minimised';
  const minimise = node('button', '−'); minimise.className = 'minimise'; minimise.setAttribute('aria-label', 'Minimise Food Memory panel'); minimise.title = 'Minimise';
  const restore = node('button'); restore.innerHTML = mark; restore.title = 'Food Memory'; restore.className = 'dock bubble'; restore.setAttribute('aria-label', 'Show Food Memory panel'); restore.hidden = true;
  box.style.position = 'relative';
  box.append(add, status, memories, minimise); dock.shadow.append(box, restore);
  function setMinimised(value) { box.hidden = value; restore.hidden = !value; }
  minimise.addEventListener('click', () => { setMinimised(true); chrome.storage.local.set({ [minimiseKey]: true }).catch(() => {}); });
  restore.addEventListener('click', () => { setMinimised(false); chrome.storage.local.set({ [minimiseKey]: false }).catch(() => {}); });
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
    // Suggest this restaurant's saved and on-page dishes; free text still works.
    const suggestions = new Map();
    for (const record of Object.values(records)) if (record.restaurantId === context.id) suggestions.set(normalize(record.dish), record.dish);
    try {
      for (const found of FoodMemoryAdapter.detect(document, location.href, records).values()) {
        if (found.context.id === context.id && !suggestions.has(normalize(found.dish))) suggestions.set(normalize(found.dish), found.dish);
      }
    } catch (failure) { console.warn('Food Memory: dish suggestions unavailable', failure); }
    const list = node('div'); list.id = 'dishes'; list.className = 'list'; list.hidden = true; list.setAttribute('role', 'listbox');
    name.autocomplete = 'off';
    for (const [attribute, value] of [['role', 'combobox'], ['aria-autocomplete', 'list'], ['aria-controls', 'dishes'], ['aria-expanded', 'false']]) name.setAttribute(attribute, value);
    let matches = [], active = -1;
    function close() { list.hidden = true; active = -1; name.setAttribute('aria-expanded', 'false'); name.removeAttribute('aria-activedescendant'); }
    function choose(value) { name.value = value; name.dispatchEvent(new document.defaultView.Event('input')); close(); }
    function highlight(index) {
      active = index;
      [...list.children].forEach((option, i) => option.setAttribute('aria-selected', String(i === active)));
      name.setAttribute('aria-activedescendant', `dish-${active}`);
      list.children[active].scrollIntoView?.({ block: 'nearest' });
    }
    function show() {
      close();
      matches = suggest(name.value, [...suggestions.values()]);
      list.replaceChildren(...matches.map((value, i) => {
        const option = node('div', value); option.id = `dish-${i}`; option.setAttribute('role', 'option');
        option.addEventListener('mousedown', event => event.preventDefault()); // keeps focus in the field
        option.addEventListener('click', () => choose(value));
        return option;
      }));
      // Nothing left to pick once the field already holds the only match.
      if (!matches.length || (matches.length === 1 && matches[0] === name.value)) return;
      list.hidden = false; name.setAttribute('aria-expanded', 'true');
    }
    name.addEventListener('input', show);
    name.addEventListener('click', () => { if (!name.value) show(); });
    name.addEventListener('blur', close);
    name.addEventListener('keydown', event => {
      if (list.hidden) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') highlight((Math.max(active, event.key === 'ArrowDown' ? -1 : 0) + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
      else if (event.key === 'Enter' && active >= 0) choose(matches[active]);
      else if (event.key === 'Escape') close(); // closes the list, not the dialog
      else return;
      event.preventDefault();
    });
    form.append(list, node('small', 'Type to see matching dishes. Notes apply to this restaurant listing only.'));
    const preference = field('Next time', 'select', 'preference');
    for (const [value, label] of [['avoid', 'Avoid next time'], ['again', 'Order again'], ['note', 'Just a note']]) {
      const option = node('option', label); option.value = value; preference.append(option);
    }
    const note = field('Reason or variant (optional)', 'textarea', 'note'); note.maxLength = 500; note.rows = 3;
    const originalKey = dish ? key(context.id, dish) : null;
    const existing = records[originalKey];
    if (existing) { preference.value = existing.preference; note.value = existing.note; }
    // Picking an already saved dish shows its note, so saving cannot blank it unseen.
    if (!existing) {
      let touched = false;
      preference.addEventListener('change', () => { touched = true; });
      note.addEventListener('input', () => { touched = true; });
      name.addEventListener('input', () => {
        if (touched) return;
        const saved = name.value.trim() ? records[key(context.id, name.value)] : null;
        preference.value = saved?.preference || 'avoid'; note.value = saved?.note || '';
      });
    }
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
    add.hidden = !context;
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
    setMinimised(data[minimiseKey] === true);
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
