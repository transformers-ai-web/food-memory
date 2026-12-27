let entries = [];
const list = document.querySelector('#entries'), status = document.querySelector('#status');
function element(tag, text) { const node = document.createElement(tag); node.textContent = text; return node; }
function render() {
  const query = document.querySelector('#search').value.toLowerCase(); list.replaceChildren();
  const filtered = entries.filter(([, value]) => [value.dish, value.restaurant, value.note].join(' ').toLowerCase().includes(query));
  status.textContent = entries.length ? `${filtered.length} memories` : 'No memories yet. Start with a dish on Swiggy.';
  for (const [key, value] of filtered) {
    const card = element('article', ''); const title = element('h2', value.dish);
    const restaurant = element('a', value.restaurant); restaurant.href = value.url; restaurant.target = '_blank'; restaurant.rel = 'noopener noreferrer';
    const preference = element('p', (value.preference === 'avoid' ? 'Avoid next time' : value.preference === 'again' ? 'Order again' : 'Note') + (value.note ? ' · ' + value.note : '')); preference.className = value.preference;
    const remove = element('button', 'Delete'); remove.setAttribute('aria-label', 'Delete memory for ' + value.dish);
    remove.onclick = async () => { try { await chrome.storage.local.remove(key); await load(); } catch { status.textContent = 'Could not delete this memory.'; } };
    card.append(title, restaurant, preference, element('small', new Date(value.updatedAt).toLocaleDateString() + ' '), remove); list.append(card);
  }
}
async function load() {
  try { const data = await chrome.storage.local.get(null); entries = Object.entries(data).filter(([key]) => key.startsWith('food-memory:')).sort((a,b) => b[1].updatedAt.localeCompare(a[1].updatedAt)); render(); }
  catch { status.textContent = 'Could not load your memories. Reopen the extension.'; }
}
document.querySelector('#search').oninput = render;
document.querySelector('#export').onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, memories: entries.map(([, value]) => value) }, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = 'food-memory.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const file = document.querySelector('#file'), result = document.querySelector('#result');
document.querySelector('#import').onclick = () => file.click();
file.onchange = async () => {
  const chosen = file.files[0];
  if (!chosen) return;
  try {
    const incoming = FoodMemory.parseBackup(await chosen.text());
    const current = await chrome.storage.local.get(Object.keys(incoming));
    // Never replace a note with an older or equally old copy.
    const newer = Object.fromEntries(Object.entries(incoming).filter(([key, value]) => !current[key] || current[key].updatedAt < value.updatedAt));
    await chrome.storage.local.set(newer);
    result.textContent = `Imported ${Object.keys(newer).length}, skipped ${Object.keys(incoming).length - Object.keys(newer).length} already up to date.`;
  } catch { result.textContent = 'Could not import. Choose an unedited Food Memory export file.'; }
  finally { file.value = ''; }
};
chrome.storage.onChanged.addListener(load);
load();
