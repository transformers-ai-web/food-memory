# Contributing

Use Node.js 22+, run `npm ci`, then `npm test`.

- Keep permissions limited to local storage and Swiggy pages.
- Never infer a restaurant from a previously visited page. Test restaurant and variant boundaries.
- For layout bugs, include a small sanitised HTML fixture. Distinguish observed markup from assumed wrappers.
- Preserve storage keys unless you provide a migration. Render notes using textContent, not HTML.
- Keep generated archives and node_modules out of Git. Run `npm run package` for a release.

Before release, manually check saving, revisiting, editing and deleting notes on menu and restaurant search pages. Check another restaurant with the same dish name. Verify Add only changes the cart. Stop before placing an order.

Record any unverified behavior in release notes; fixture tests are not a substitute for live checks.
