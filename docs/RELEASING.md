# GitHub release guide

The project is prepared locally. No repository or release is published by the packaging script.

## Prepare

1. Review README.md, PRIVACY.md and CHANGELOG.md.
2. Run `npm ci`, `npm test`, and the live checks in CONTRIBUTING.md.
3. Run `npm run package` to create the ZIP and SHA-256 checksum in `dist`.
4. For future releases, update the manifest version, visible version in content.js, and documentation before packaging.

## Publish

1. Create a public GitHub repository named `food-memory` and upload/commit the source. Ignore node_modules, dist and personal exports as configured in .gitignore.
2. Open **Releases → Draft a new release**.
3. Create the tag **v0.2.0** against the tested commit; title the release **Food Memory v0.2.0**.
4. Mark this early release as a **pre-release**.
5. Attach `dist/food-memory-0.2.0.zip` and `dist/food-memory-0.2.0.zip.sha256`.
6. Review and publish when ready, then share the release page link.

Do not attach node_modules or personal memory exports. The packaged ZIP is separate from GitHub's automatic Source code ZIP.

## Suggested release description

Save personal dish notes on supported Swiggy menus and restaurant search results.

Download **food-memory-0.2.0.zip**, extract to a permanent folder, open `chrome://extensions`, enable Developer mode, and choose Load unpacked. Select the folder containing manifest.json. Refresh Swiggy and click Remember this dish.

To update: replace files in the SAME installed folder, reload the extension and refresh Swiggy. Do not uninstall to update. Notes are local to the browser profile and shared by Swiggy accounts using that profile.

Early release: layout changes may affect detection. No cloud sync or automatic GitHub updates. Read README.md and PRIVACY.md before installing.

## Chrome Web Store

See [STORE_LISTING.md](STORE_LISTING.md). Each upload needs a higher manifest version. Run `node scripts/make-icons.cjs` only when the artwork changes.
