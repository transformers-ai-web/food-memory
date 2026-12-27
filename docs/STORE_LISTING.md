# Chrome Web Store submission — Food Memory 0.2.0

Copy each field into the [developer dashboard](https://chrome.google.com/webstore/devconsole). Upload `dist/food-memory-0.2.0.zip`.

## Store listing

**Name and summary** come from the manifest.

**Category:** Shopping (or the closest food/lifestyle category offered)

**Language:** English

**Description:**

> Remember what to order again, and what to skip.
>
> Food Memory adds a "Remember this dish" button to dishes on Swiggy restaurant menus. Mark a dish "Order again" or "Avoid next time", add a short reason, and see your note the next time you visit that restaurant.
>
> • Notes for each dish at each restaurant
> • Search, edit and delete notes from the toolbar popup
> • Export and import your notes as a file
> • No account, analytics, ads or uploads. Notes stay in your browser
>
> Good to know: works on the desktop Swiggy website only. Restaurant menus and in-restaurant search are supported; global search and checkout are not guaranteed. Changes to Swiggy's pages can affect dish detection. Notes do not sync between devices.
>
> Food Memory is an independent project, not affiliated with or endorsed by Swiggy.

**Images:** store icon `extension/icons/icon128.png`, small promo tile `store/promo-440x280.png`, and at least one real 1280×800 screenshot with no personal details.

**Support URL:** https://github.com/transformers-ai-web/food-memory/issues

## Privacy practices

**Single purpose:**

> Let users save and see their own notes about dishes on Swiggy restaurant menus.

**storage justification:**

> Saves the user's dish notes and preferences in the browser.

**Host permission justification (https://www.swiggy.com/*):**

> The content script reads the page address and menu elements to identify the restaurant and dishes, then shows the user's notes beside them. It runs on no other site.

**Remote code:** No.

**Data usage:** tick **Website content** only. The extension reads menu text and saves restaurant and dish names with the user's notes, on the device. Nothing is sent anywhere. This is the cautious answer to the form's "collect or use" question.

Tick all three certifications: no selling or transfer of user data, no use unrelated to the single purpose, no use for creditworthiness or lending.

**Privacy policy URL:** https://github.com/transformers-ai-web/food-memory/blob/main/PRIVACY.md

The repository must be public and this version of PRIVACY.md pushed before you submit.

## Test instructions (for the reviewer)

> No account is needed for Food Memory. Open a restaurant menu on https://www.swiggy.com (a delivery location may be requested). Click "Remember this dish" under a dish, choose a preference and save. Reload the page to see the note. The toolbar popup lists, exports and imports notes.
