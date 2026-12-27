# Food Memory

Remember what to order again and what to avoid on Swiggy.

Click **Remember this dish** beneath a recognised dish on a restaurant menu or restaurant search result. Save **Avoid next time**, **Order again**, or a personal note, and see it when you revisit the same dish at the same restaurant.

**Early desktop-browser release | Local storage | No account required**

## Download and install

Open [GitHub Releases](https://github.com/transformers-ai-web/food-memory/releases) and download the attached **food-memory-0.2.0.zip**. Choose this attachment rather than GitHub's automatic **Source code** ZIP.

1. Extract the ZIP into a permanent folder, such as `Documents/FoodMemory`.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
5. Open or refresh a Swiggy restaurant page.

Keep the extracted folder. No Node.js, build step, or paid account is needed to install the release. If you download the source repository instead, select its **extension** subfolder.

## Use it

- Click **Remember this dish**, confirm the name (the field suggests this restaurant's dishes as you type), and save a preference and optional reason.
- Click an existing note to edit or delete it.
- Search within a restaurant to see notes on recognised search-result dishes.
- Use **Your notes here** in the bottom-right panel to see this restaurant's memories.
- Press **–** on that panel to shrink it to a small button, and click the button to bring it back.
- Open the extension toolbar popup to search all memories **Export memories** as JSON, or **Import memories** from an export. Import never deletes notes and keeps whichever copy of a note is newer.

Adding food to the cart does not open the editor. If a dish button is missing, select its exact name and use **Remember a dish** in the bottom-right panel. Automatic inline recall still depends on recognising the dish layout.

## Where notes live

Notes have no expiry. Closing the browser or restarting the computer does not erase them. Notes belong to the **browser profile**, not the Swiggy account:

- Switching Swiggy accounts in the same profile shares the same notes.
- Different profiles/devices have separate notes; there is no sync.
- Uninstalling the extension or deleting its browser profile/data removes notes.
- Export downloads a readable JSON backup, and Import restores it.
- To move to another installation (for example from unpacked to a store copy), export from the old one, import into the new one, check the notes, then remove the old one. Running both at once shows duplicate buttons.

The release ZIP contains code, not anyone's saved notes. Read [Privacy](PRIVACY.md).

## Update without removing notes

1. Export your notes for reference.
2. Download and extract the new release.
3. Copy its contents over the files in the **same installed folder**.
4. Click Food Memory's **Reload** button on `chrome://extensions`.
5. Refresh Swiggy.

Do not uninstall or switch installation folders to update. Unpacked extensions do not automatically update from GitHub.

## Limitations

- Desktop Swiggy website only, not native phone apps or Zomato.
- Restaurant menus and their `/search` pages are supported. Global search and checkout are not guaranteed.
- Matching uses restaurant ID and exact dish name after case/whitespace normalisation. Renames need a new memory.
- Same-name dishes at one restaurant cannot be distinguished. Variant notes appear at dish level unless included in the displayed name.
- Swiggy changes may break detection. Tests use HTML fixtures; they do not verify every live layout.
- The original user has tested Chrome. Edge compatibility has not been independently verified.

Independent project; not affiliated with or endorsed by Swiggy.

## Report problems

Open a GitHub issue with the page URL, Food Memory version, browser version, and steps to reproduce. Redact personal details from screenshots and HTML. Never share cookies, passwords, payment details, or private notes.

## Development

Use Node.js 22 or newer:

```sh
npm ci
npm test
npm run package
```

On PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`. The extension has no runtime dependencies. `linkedom` is for tests only.

Packaging creates `dist/food-memory-<version>.zip` and a SHA-256 checksum using only Node built-ins. See [Contributing](CONTRIBUTING.md), [Changelog](CHANGELOG.md), and [Release guide](docs/RELEASING.md).

## License

[MIT](LICENSE).
