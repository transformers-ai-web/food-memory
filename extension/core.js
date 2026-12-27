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
  const api = { normalize, restaurant, key, parseBackup };
  root.FoodMemory = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
