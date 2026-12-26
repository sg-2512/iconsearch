# Publishing IconSearch Studio – Inline SVG Icons

## Prerequisites

1. Create a WordPress.org account and confirm the exact username for `Contributors:` in `readme.txt`.
2. Apply `supabase/migrations/202607250001_wordpress_plugin_product.sql`.
3. Deploy the corresponding website changes.
4. Complete the local account and feature test in `README.md`.
5. Run WordPress Plugin Check with no blocking errors.

## Build the release zip

Run this from the repository root:

```powershell
.\wordpress-plugin\scripts\build-release.ps1
```

The result is:

```text
wordpress-plugin/dist/iconsearch-studio-inline-svg-icons.zip
```

## Pre-submission inspection

```powershell
tar -tf .\wordpress-plugin\dist\iconsearch-studio-inline-svg-icons.zip
```

The archive must contain only:

```text
iconsearch-studio-inline-svg-icons/assets/editor.css
iconsearch-studio-inline-svg-icons/assets/editor.js
iconsearch-studio-inline-svg-icons/iconsearch.php
iconsearch-studio-inline-svg-icons/readme.txt
iconsearch-studio-inline-svg-icons/uninstall.php
```

Do not include local logs, `.env` files, API keys, `node_modules`, repository metadata, screenshots, or development-only documents.

Do not replace the release script with Windows `Compress-Archive`. That command
can store backslashes in ZIP entry names, which causes some WordPress
environments to install the plugin into an invalid nested folder.

## Update the pending submission

1. Reply to the original review email with the exact title **IconSearch Studio – Inline SVG Icons** and requested slug `iconsearch-studio-inline-svg-icons`. Ask whether the team will accept this name, which was used in the earlier upload.
2. Once the review team confirms the name, sign in to WordPress.org with the `iconsearch` account.
3. Open [Add Your Plugin](https://wordpress.org/plugins/developers/add/) and upload `iconsearch-studio-inline-svg-icons.zip` as an update to the existing submission.

The review team confirmed ownership of `iconsearch.info` via DNS TXT. The package text domain matches the requested slug. The portal may show a mismatch until the review team updates the pending submission.

After approval, WordPress.org provides an SVN repository. Put release files directly inside `trunk/`, then copy the same release to a tag that matches the readme's `Stable tag:`. Keep the PHP `Version:` and readme `Stable tag:` identical.
