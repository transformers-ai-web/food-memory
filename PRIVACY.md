# Privacy — Food Memory 0.2.0

Food Memory reads Swiggy page URLs and elements to identify dishes and display your notes. It does not read your password, cookies, payment details, or Swiggy account identifier.

Saving a memory stores its restaurant ID, label and menu URL, dish name, preference, optional note and update timestamp in `chrome.storage.local`. No Food Memory server, analytics, advertising, telemetry, or cloud sync is used. The extension does not upload this information.

## Permissions

- **storage** saves memories in the browser profile.
- **Content scripts on https://www.swiggy.com/** read page elements and insert the Food Memory interface. They are not configured for other websites.

Anyone using the same browser profile can access its memories, including after switching Swiggy accounts. The extension does not encrypt notes. Inline notes appear within Swiggy's page; do not use them as a confidential vault.

## Retention and deletion

Notes remain until deleted, the extension is uninstalled, or the browser profile/data is removed. Delete notes from their editor or the toolbar popup. Export creates a local JSON file when requested; you control who receives it. Import reads only the file you choose and processes it in the browser.

## Limited use

The use of information accessed by Food Memory adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements. It is used only to provide your dish notes, and is not sold, transferred, or used for advertising or creditworthiness.

GitHub separately handles information submitted to its services. Do not post private notes or account data in issues.
