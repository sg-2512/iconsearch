# Webflow Marketplace submission

## Listing copy

**Name:** IconSearch

**Short description:** Search open-source icons, customize size and color, and insert sanitized SVG assets without leaving Webflow Designer.

**Category:** Design tools

**Primary action:** Insert icon

### Long description to paste into Webflow

```text
Find and insert SVG icons without leaving Webflow Designer. Search by keyword, filter by library or style, and review each icon’s source library and license.

Customize the color and choose a size from 16 to 512 px. Select a container on the Webflow canvas, choose an icon, then click Insert icon. IconSearch adds the SVG to your site’s Assets and places an Image element inside the selected container.

To get started, open IconSearch in Designer and connect your free IconSearch account in your browser. Return to Designer, enter a keyword, and press Search.
```

## Reviewer test flow

1. Open a Webflow test site in Design mode on the main branch and primary locale.
2. Launch IconSearch and confirm that it does not authenticate or load catalog data automatically.
3. Select a canvas container, choose **Sign in with IconSearch**, and complete the browser pairing flow.
4. Return to the extension, enter `arrow`, and press **Search**.
5. Choose an icon, set its size and color, then click **Insert icon** (the `+` control and double-click are also supported).
6. Confirm the sanitized SVG appears in Assets and an Image element is inserted inside the selected container with alt text and the requested dimensions.
7. Select an element that cannot contain children and confirm insertion returns an actionable error.

### Resubmission notes to paste after Designer verification

```text
We updated the listing to match placement inside a selected container, the 16–512 px size range, and the Insert icon button. We also removed the Markdown markers from the long description.

Search now starts with 24 results and loads preview images as they approach the viewport. Previews use stable, cacheable SVG URLs.

Account approval uses a separate, single-use browser code. The polling credential stays inside the extension and is sent only in an HTTPS request body. Polling follows the server-provided interval and expiry. The extension shows separate messages for cancellation, network issues, and expiration.
```

## Capabilities and data use

- Requires Designer capabilities to add elements and manage site assets.
- Reads the current canvas selection only to determine whether the selected element can receive an Image.
- Starts IconSearch account pairing only after the user selects **Sign in with IconSearch**.
- Requests icon metadata after the user presses **Search**. Each results page contains up to 24 icons. Preview images load near the viewport from stable, cacheable SVG URLs. Insertion sanitizes the selected SVG before uploading it.
- Uploads only the SVG selected by the user to the current Webflow site.
- Holds the opaque IconSearch extension-session token in memory for the current panel session.
- Does not call `webflow.getIdToken()` and never sends a Webflow ID token to IconSearch.
- Contains no API keys, analytics, advertising, or payment code.

## Security remediation for resubmission

- **SVG external resources:** DOMPurify now forbids `image`, `feImage`, and `style` elements and inline style attributes. A second DOM pass removes non-fragment `href` / `xlink:href` values and rejects every `url(...)` value except an exact internal `url(#id)` reference.
- **Activity on load:** The mount-time `webflow.getIdToken()` call and automatic default search were removed. Pairing starts after a Sign in click; catalog access starts after a Search submission.
- **ID-token handling:** The extension no longer requests a Webflow ID token. Search uses only the opaque IconSearch device-session token returned after account pairing.
- **Authorization URL:** The client constructs the canonical IconSearch approval URL using only `product=webflow` and the separate, single-use `userCode`. The private `deviceCode` is sent only in a polling request body. Both codes use the same short server expiry.
- **Pairing status:** The extension follows the server's `expiresIn` and `interval`, reports connection failures while retrying, and has a Cancel pairing action.
- **CSP:** All React `style` props were replaced with static CSS classes, including color swatches.
- **Production artifacts:** Production builds disable source maps, delete stale map files and duplicate stylesheets, minify output, and run regression checks against the generated public directory.
- **Simulator code:** Production source no longer reports a usable SDK simulator state when `webflow` is unavailable; insertion remains disabled outside Designer.
- **Sanitizer allowance:** `ADD_ATTR: ["target"]` was removed.

## August 2026 review remediation

- **Consistent app icon:** The Marketplace `icon-900.png`, Workspace app icon,
  Designer header, and account-pairing screen now use the same canonical blue
  `IS` IconSearch logomark. The bundle check fails if the interface or exported
  Marketplace images diverge from the shared brand masters.
- **Existing reviewer email:** Sign-up no longer turns an “already registered”
  response into a password sign-in attempt. Existing accounts are sent to a
  clear sign-in/password-reset path instead of showing the misleading
  “Invalid login credentials” error beneath the Sign Up button.
- **Review credentials:** Before submitting, set `WEBFLOW_REVIEW_EMAIL` and
  `WEBFLOW_REVIEW_PASSWORD` to the exact credentials entered in Webflow’s form,
  provide a server-side Supabase secret locally, and run
  `npm run review:webflow-account` from the repository root. The script safely
  creates or refreshes that single `@webflow.com` account and verifies a real
  password login without printing the password.

## Publication checklist

- Register the app in the Webflow App dashboard and enable a Designer Extension.
- Run `npm run review:webflow-account` with the exact credentials supplied in the review form and keep that account active until review is complete.
- Keep all IconSearch device-auth and search backend services live throughout review.
- Run `npm test` and complete the reviewer test flow in both the local extension and an uploaded Workspace version.
- Capture current listing images from the real Designer panel; do not use mock insertion results.
- Upload the same `marketplace/icon-900.png` to the Marketplace listing and the app’s Workspace settings, and supply 3–5 current screenshots at 1280×846.
- Add accurate IconSearch support, privacy policy, and terms URLs from the production site.
- Explain the account-pairing flow and explicit-search behavior in the submission review notes and demo.
- Apply `202612110001_webflow_split_pairing_codes.sql` to production Supabase, then deploy the IconSearch backend before testing the updated bundle.
- In Designer, verify fresh pairing, cancellation, search, scrolling, and insertion. Use the Network panel to measure the first search after idle and the number of SVG requests before scrolling. The search response includes `Server-Timing` to distinguish authentication from catalog work.
- Run App Review Preflight with the production bundle and matching private review ZIP. Upload the production bundle under App settings and attach the private ZIP in the Source map artifact field.

## Interaction note

IconSearch inserts an Image inside a selected canvas container that accepts children.
