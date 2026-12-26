# Publish IconSearch to the Penpot Hub

Penpot installs the plugin from its public manifest URL. Submit the URL and listing images through the Penpot Hub form.

## Before submission

1. Run `npm run test:penpot`.
2. Run `npm run build`.
3. Deploy the Penpot changes to the IconSearch production site.
4. Verify the public plugin files on `https://www.iconsearch.info/penpot/`. The panel at `index.html` should include `Loading icons…` and target the `www` API host.
5. Install `https://www.iconsearch.info/penpot/manifest.json` in a blank Penpot file. Connect an IconSearch account, search for `arrow`, check the previews, change color and size, and insert an icon. Confirm it appears as an editable vector in Layers, then test sign-out.

## Submission form

Use the [Penpot Hub submission form](https://penpot.app/penpothub/plugins/submit/plugin).

- **Plugin title** — IconSearch for Penpot
- **Description** — Find open-source SVG icons without leaving Penpot. Preview an icon, adjust its color and size, and insert it as an editable vector on your canvas. Connect a free IconSearch account to search the catalog.
- **Key features and use cases** — Search across icon libraries, filter by library or style, customize color and size, and insert editable icons into mockups and design systems.
- **Manifest URL** — `https://www.iconsearch.info/penpot/manifest.json`
- **Author** — IconSearch
- **Review contact email** — `iconsearchinfo@gmail.com`
- **Author's website** — `https://www.iconsearch.info`
- **User support** — `https://www.iconsearch.info/contact`
- **Repository URL** — `https://github.com/sg-2512/iconsearch`

## Listing images

- **Icon** — [IconSearch logomark](../public/iconsearch-logomark-512.png), a 512 × 512 PNG. Penpot recommends 400 × 400.
- **Cover** — [Penpot cover artwork](../public/og-penpot.png), a 1200 × 630 PNG. Penpot recommends 1390 × 724.
- **Plugin images** — Capture the search panel and the inserted vector during the editor test. The form allows up to three images.
