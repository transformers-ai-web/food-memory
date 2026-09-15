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
  const api = { normalize, restaurant, key };
  root.FoodMemory = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
