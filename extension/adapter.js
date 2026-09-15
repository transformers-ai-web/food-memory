(function (root) {
  const { restaurant, normalize } = root.FoodMemory;
  function addControl(target) {
    let el = target?.nodeType === 1 ? target : target?.parentElement;
    if (el?.closest('food-memory-ui')) return null;
    for (let depth = 0; el && depth < 6; depth++, el = el.parentElement) {
      if (el.matches('body,html')) break;
      if (el.closest('[disabled],[aria-disabled="true"]')) return null;
      const text = normalize(el.textContent).replace(/[+＋]/g, '').trim();
      const label = normalize(el.getAttribute('aria-label') || '');
      // Search results may use nested divs, a decorative +, or an SVG
      // inside Add. Find the smallest labelled control, not the whole card.
      if (text === 'add' || /^(add|add item|add to cart|add item to cart)$/.test(label)) return el;
      if (el.matches('button') || el.textContent.length > 100) break;
    }
    return null;
  }
  function controls(card) {
    return [...card.querySelectorAll('button,[role="button"],div,span')].some(button => {
      const text = button.textContent.trim();
      const label = button.getAttribute('aria-label') || '';
      return addControl(button) || /^(\+|−|–|-)$|^(increase|decrease)\b/i.test(text) || /\b(increase|decrease|quantity)\b/i.test(label);
    });
  }
  function linkedRestaurant(card) {
    const links = [...card.querySelectorAll('a[href]')];
    const enclosing = card.closest('a[href]');
    if (enclosing) links.push(enclosing);
    const contexts = links.map(link => restaurant(link.href)).filter(Boolean);
    const ids = new Set(contexts.map(context => context.id));
    return ids.size === 1 ? contexts[0] : null;
  }
  function detect(document, url, records) {
    const pageContext = restaurant(url);
    const candidates = new Map();
    const names = new Set(Object.values(records).map(record => normalize(record.dish)));
    const headings = 'h2,h3,h4,h5,[role="heading"]';
    // Saved names can be plain spans/divs in search and cart rows. Require an
    // exact leaf-text match; never infer a new dish name from arbitrary text.
    const targets = [...document.querySelectorAll(headings)];
    const numericPriceTitles = new Map();
    // Observed Swiggy search structure: diet icon, plain title div, then a
    // nested numeric price. The visible currency symbol is absent from text.
    for (const title of document.querySelectorAll('div[aria-hidden="true"],h3[aria-hidden="true"]')) {
      if (title.children.length || !/\p{L}/u.test(title.textContent) || title.textContent.length > 160) continue;
      const diet = title.previousElementSibling;
      let price = title.nextElementSibling;
      while (price?.matches('food-memory-ui')) price = price.nextElementSibling;
      const dietUse = diet?.querySelector('svg use');
      const icon = dietUse?.getAttribute('xlink:href') || dietUse?.getAttribute('href') || '';
      if (!/#(?:vegVeg|nonVeg|nonveg|vegNonVeg)\d*$/i.test(icon) || !price || !/^\d[\d,]*(?:\.\d{1,2})?$/.test(price.textContent.trim())) continue;
      numericPriceTitles.set(title, price);
      targets.push(title);
    }
    // Search can render NEW dish names as ordinary div/span text, not
    // headings. Find a compact single-price/Add row, then the title immediately
    // before its price. This does not require an existing saved memory.
    const pricePattern = /^(?:₹\s*\d[\d,]*(?:\.\d{1,2})?|\d[\d,]*(?:\.\d{1,2})?\s*rupees)$/i;
    const leafText = el => ![...el.children].some(child => normalize(child.textContent) === normalize(el.textContent));
    const prices = [...document.querySelectorAll('span,div,p,b,strong,h2,h3,h4')].filter(el => pricePattern.test(el.textContent.trim()) && leafText(el));
    for (const price of prices) {
      let card = price.parentElement;
      for (let depth = 0; card && card !== document.body && depth < 8; depth++, card = card.parentElement) {
        if (card.textContent.length > 3500 || prices.filter(item => card.contains(item)).length !== 1) break;
        if (!controls(card)) continue;
        const elements = [...card.querySelectorAll('div,span,p,b,strong,h2,h3,h4,h5')];
        const priceIndex = elements.indexOf(price);
        const before = elements.slice(0, priceIndex).filter(el => {
          const text = el.textContent.trim();
          return !el.contains(price) && !el.closest('food-memory-ui,button,[role="button"]') && leafText(el) && text.length > 2 && text.length <= 160 && /\p{L}/u.test(text) && !/^(veg|non.?veg|bestseller|customisable|add|recommended)$/i.test(text) && !/[₹\n]/.test(text);
        });
        let title = before.at(-1);
        if (title) {
          // Keep highlighted/split search words together as the full dish name.
          while (title.parentElement && title.parentElement !== card) {
            const parent = title.parentElement;
            if (parent.contains(price) || parent.textContent.trim().length > 160 || parent.querySelector('button,img,svg')) break;
            title = parent;
          }
          if (!targets.some(target => target === title || target.contains(title) || title.contains(target))) targets.push(title);
        }
        break;
      }
    }
    if (names.size) for (const el of document.querySelectorAll('span,div,p,a')) {
      const text = normalize(el.textContent);
      if (names.has(text) && !el.closest(headings) && ![...el.children].some(child => normalize(child.textContent) === text) && !targets.some(target => target === el || target.contains(el) || el.contains(target))) targets.push(el);
    }
    for (const target of new Set(targets)) {
      const dish = target.textContent.trim();
      if (!dish || dish.length > 160 || target.closest('food-memory-ui')) continue;
      let card = target.parentElement;
      for (let depth = 0; card && depth < 7; depth++, card = card.parentElement) {
        if (card === document.body || card.textContent.length > 3500) break;
        if (card.querySelectorAll(headings).length > 1) break;
        const hasPrice = /₹|\brupees\b/i.test(card.textContent) || (numericPriceTitles.has(target) && card.contains(numericPriceTitles.get(target)));
        if (!hasPrice || !controls(card)) continue;
        // On global search/checkout require a restaurant link in the same
        // compact card. Never reuse the restaurant from an earlier page.
        const context = linkedRestaurant(card) || pageContext;
        if (!context) continue;
        candidates.set(target, { dish, card, context });
        break;
      }
      // Both supplied details columns identify a dish without containing Add.
      // On a known restaurant page, keep the inline button even when search
      // relocates the cart controls outside the ancestor range above.
      if (!candidates.has(target) && numericPriceTitles.has(target) && pageContext) {
        candidates.set(target, { dish, card: target.parentElement, context: pageContext });
      }
    }
    return candidates;
  }
  root.FoodMemoryAdapter = { detect, addControl };
  if (typeof module !== 'undefined') module.exports = root.FoodMemoryAdapter;
})(globalThis);
