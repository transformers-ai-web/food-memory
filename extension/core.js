(function (root) {
  const normalize = value => String(value).normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  function restaurant(url) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname !== 'www.swiggy.com' || parsed.protocol !== 'https:') return null;
      const match = parsed.pathname.match(/\/([^/]+)-rest(\d+)(?:\/search)?\/?$/);
      if (!match) return null;
      return { id: match[2], label: match[1].replace(/-/g, ' '), url: parsed.origin + parsed.pathname.replace(/\/search\/?$/, '').replace(/\/$/, '') };
    } catch { return null; }
  }
  function key(id, dish) {
    if (!/^\d+$/.test(id) || !normalize(dish)) throw new Error('Restaurant and dish are required');
    return 'food-memory:' + JSON.stringify([id, normalize(dish)]);
  }
  // Reads an exported file. Any invalid entry rejects the whole file.
  function parseBackup(text) {
    const data = JSON.parse(text);
    if (data?.version !== 1 || !Array.isArray(data.memories)) throw new Error('Not a Food Memory export');
    const entries = {};
    for (const item of data.memories) {
      const { restaurantId, restaurant: label, url, dish, preference, note, updatedAt } = item || {};
      const context = restaurant(url);
      if (![restaurantId, label, url, dish, preference, note, updatedAt].every(value => typeof value === 'string')
        || context?.id !== restaurantId || dish.trim().length > 160 || note.length > 500 || label.length > 300
        || !['avoid', 'again', 'note'].includes(preference) || Number.isNaN(Date.parse(updatedAt))) throw new Error('Invalid memory');
      const entryKey = key(restaurantId, dish);
      const entry = { restaurantId, restaurant: label, url: context.url, dish: dish.trim(), preference, note, updatedAt: new Date(updatedAt).toISOString() };
      if (!entries[entryKey] || entries[entryKey].updatedAt < entry.updatedAt) entries[entryKey] = entry;
    }
    return entries;
  }
  // Fewest edits to turn the typed word into the start of a dish word.
  function typos(typed, word) {
    let row = Array.from({ length: word.length + 1 }, (_, j) => j);
    for (let i = 1; i <= typed.length; i++) {
      const next = [i];
      for (let j = 1; j <= word.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (typed[i - 1] === word[j - 1] ? 0 : 1));
      row = next;
    }
    return Math.min(...row);
  }
  // Dishes matching what was typed, closest first. Only suggests; never changes a name or key.
  function suggest(query, names, limit = 8) {
    const typed = normalize(query).split(' ').filter(Boolean);
    return names.map(name => {
      const text = normalize(name), words = text.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
      let score = 0;
      if (!text.includes(typed.join(' '))) for (const part of typed) {
        if (text.includes(part)) continue;
        const best = Math.min(...words.map(word => typos(part, word)));
        // Short words get less leeway so they do not match everything.
        if (best > (part.length < 3 ? 0 : part.length < 6 ? 1 : 2)) return null;
        score += best;
      }
      return { name, score };
    }).filter(Boolean).sort((a, b) => a.score - b.score).slice(0, limit).map(match => match.name);
  }
  const api = { normalize, restaurant, key, parseBackup, suggest };
  root.FoodMemory = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
