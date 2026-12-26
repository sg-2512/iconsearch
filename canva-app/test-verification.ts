import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { FALLBACK_LIBRARY_OPTIONS } from "./src/libraries";
import {
  applyLibraryParams,
  normalizeLibraryOptions,
  normalizeIcon,
  sanitizeSvgForCanva,
  svgToDataUrl,
} from "./src/api";

async function runAllTests() {
console.log("--- Starting Canva App Review Fixes Verification ---");

// Test 1: FALLBACK_LIBRARY_OPTIONS
console.log("\n[Test 1] FALLBACK_LIBRARY_OPTIONS verification");
const akarOption = FALLBACK_LIBRARY_OPTIONS.find((opt) => opt.id === "akar-icons");
assert.ok(akarOption, "akar-icons should be present in FALLBACK_LIBRARY_OPTIONS");
assert.equal(akarOption.name, "Akar Icons", "akar-icons name should be 'Akar Icons'");

const legacyAkar = FALLBACK_LIBRARY_OPTIONS.find((opt) => opt.id === "iconify-akar-icons");
assert.equal(legacyAkar, undefined, "iconify-akar-icons should NOT be in FALLBACK_LIBRARY_OPTIONS");

for (let i = 0; i < FALLBACK_LIBRARY_OPTIONS.length - 1; i++) {
  assert.ok(
    FALLBACK_LIBRARY_OPTIONS[i].name.localeCompare(FALLBACK_LIBRARY_OPTIONS[i + 1].name) <= 0,
    `Options must be sorted: ${FALLBACK_LIBRARY_OPTIONS[i].name} <= ${FALLBACK_LIBRARY_OPTIONS[i + 1].name}`
  );
}
console.log("✓ FALLBACK_LIBRARY_OPTIONS correctly normalizes and sorts Akar Icons.");

// Test 2: normalizeLibraryOptions
console.log("\n[Test 2] normalizeLibraryOptions verification");
const rawApiOptions = [
  { id: "lucide-icons", name: "Lucide Icons" },
  { id: "iconify-akar-icons", name: "Akar Icons" },
  { id: "akar", name: "Akar" },
  { id: "akar-icons", name: "Akar Icons" },
];
const normalized = normalizeLibraryOptions(rawApiOptions);
const normalizedAkar = normalized.filter((opt) => opt.id === "akar-icons");
assert.equal(normalizedAkar.length, 1, "Duplicate Akar options should be deduplicated to 1");
assert.equal(normalizedAkar[0].name, "Akar Icons", "Akar name should be normalized");
assert.deepEqual(normalizeLibraryOptions(null), []);
assert.deepEqual(normalizeLibraryOptions(undefined), []);
assert.deepEqual(normalizeLibraryOptions("invalid"), []);
console.log("✓ normalizeLibraryOptions handles edge cases and deduplicates Akar variants.");

// Test 3: applyLibraryParams
console.log("\n[Test 3] applyLibraryParams verification");
const urlAll = new URL("https://iconsearch.info/api/icon-search");
applyLibraryParams(urlAll, "all");
assert.equal(urlAll.searchParams.get("lib"), null, "applyLibraryParams('all') must not set lib");

const urlIconifyAkar = new URL("https://iconsearch.info/api/icon-search");
applyLibraryParams(urlIconifyAkar, "iconify-akar-icons");
assert.equal(urlIconifyAkar.searchParams.get("lib"), "akar-icons", "iconify-akar-icons must alias to akar-icons");

const urlAkarShort = new URL("https://iconsearch.info/api/icon-search");
applyLibraryParams(urlAkarShort, "akar");
assert.equal(urlAkarShort.searchParams.get("lib"), "akar-icons", "akar must alias to akar-icons");

const urlAkarIcons = new URL("https://iconsearch.info/api/icon-search");
applyLibraryParams(urlAkarIcons, "akar-icons");
assert.equal(urlAkarIcons.searchParams.get("lib"), "akar-icons", "akar-icons must pass through as akar-icons");
console.log("✓ applyLibraryParams aliases Akar identifiers to canonical akar-icons.");

// Test 4: normalizeIcon across Auth States
console.log("\n[Test 4] normalizeIcon across Auth States");
const loggedOutPayload = {
  id: "iconify-akar-icons-air",
  name: "air",
  displayName: "Air",
  library: "iconify-akar-icons",
  libraryName: "Akar Icons (Iconify)",
  license: "MIT",
  legalSafe: true,
  svgUrl: "/api/svg/iconify-akar-icons/air",
  previewUrls: ["/api/svg/iconify-akar-icons/air"],
};

const loggedInPayload = {
  id: "akar-icons-air",
  name: "air",
  displayName: "Air",
  library: "akar-icons",
  libraryName: "Akar Icons",
  license: "MIT",
  legalSafe: true,
  svgUrl: "https://iconsearch.info/api/svg/akar-icons/air",
  previewUrls: ["https://iconsearch.info/api/svg/akar-icons/air"],
};

const normalizedLoggedOut = normalizeIcon(loggedOutPayload);
const normalizedLoggedIn = normalizeIcon(loggedInPayload);

assert.ok(normalizedLoggedOut);
assert.ok(normalizedLoggedIn);

assert.equal(normalizedLoggedOut.id, "akar-icons-air", "Logged-out id must be normalized");
assert.equal(normalizedLoggedIn.id, "akar-icons-air", "Logged-in id must match");
assert.equal(normalizedLoggedOut.library, "akar-icons", "Logged-out library must be normalized");
assert.equal(normalizedLoggedIn.library, "akar-icons", "Logged-in library must match");
assert.equal(normalizedLoggedOut.libraryName, "Akar Icons", "Logged-out libraryName must be normalized");
assert.equal(normalizedLoggedIn.libraryName, "Akar Icons", "Logged-in libraryName must match");
assert.equal(normalizedLoggedOut.svgUrl, normalizedLoggedIn.svgUrl, "svgUrl must match across auth states");
assert.deepEqual(normalizedLoggedOut.previewUrls, normalizedLoggedIn.previewUrls, "previewUrls must match across auth states");
console.log("✓ normalizeIcon produces 100% deterministic output across logged-out and logged-in states.");

// Test 5: sanitizeSvgForCanva
console.log("\n[Test 5] sanitizeSvgForCanva verification");
const rawAkarSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8h7a3 3 0 1 0-3-3M4 16h11a3 3 0 1 1-3 3M2 12h17a3 3 0 1 0-3-3"/></svg>`;
const sanitized = sanitizeSvgForCanva(rawAkarSvg);

assert.ok(!sanitized.includes("currentColor"), "currentColor must be replaced with a concrete color");
assert.ok(sanitized.includes("#000000"), "currentColor should be replaced with #000000");
assert.ok(!sanitized.includes('width="1em"'), 'width="1em" must be normalized');
assert.ok(!sanitized.includes('height="1em"'), 'height="1em" must be normalized');
assert.ok(sanitized.includes('width="24"'), 'width should be normalized to 24');
assert.ok(sanitized.includes('height="24"'), 'height should be normalized to 24');

// Test 100% dimensions normalization
const percentSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 24 24"><path d="M1 1h22v22H1z"/></svg>`;
const sanitizedPercent = sanitizeSvgForCanva(percentSvg);
assert.ok(sanitizedPercent.includes('width="24"'), '100% width must be normalized to 24');
assert.ok(sanitizedPercent.includes('height="24"'), '100% height must be normalized to 24');

// Test XSS and dangerous elements removal
const xssSvg = `<svg><script>alert(1)</script><foreignObject><b>test</b></foreignObject><a href="javascript:alert(2)"><circle cx="10" cy="10" r="5" onclick="alert(3)"/></a></svg>`;
const cleanXss = sanitizeSvgForCanva(xssSvg);
assert.ok(!cleanXss.includes("<script"), "script tags must be removed");
assert.ok(!cleanXss.includes("<foreignObject"), "foreignObject tags must be removed");
assert.ok(!cleanXss.includes("onclick"), "onclick handlers must be removed");
assert.ok(!cleanXss.includes("javascript:"), "javascript: URIs must be removed");
console.log("✓ sanitizeSvgForCanva handles color, dimensions (1em and 100%), and security sanitization.");

// Test 6: Layout structure in styles.css and app.tsx
console.log("\n[Test 6] Layout and CSS verification");
const stylesContent = fs.readFileSync(path.join(__dirname, "src/styles.css"), "utf-8");
assert.ok(stylesContent.includes(".app-shell"), "styles.css must include .app-shell");
assert.doesNotMatch(stylesContent, /position:\s*(fixed|sticky)|overflow(?:-y)?:\s*(auto|scroll)/);
assert.match(stylesContent, /\.selected-icon-panel\s*\{[^}]*grid-column: 1 \/ -1/);
assert.match(stylesContent, /\.account-footer\s*\{[^}]*margin-block-start: auto/);

const appContent = fs.readFileSync(path.join(__dirname, "src/app.tsx"), "utf-8");
assert.ok(appContent.includes('<div className="selected-icon-panel">'), "Selected icon actions should appear in the result grid");
const footer = appContent.slice(appContent.indexOf('<footer className="account-footer">'));
assert.ok(footer.includes('IconSearch founder access. Free for life.'));
assert.ok(footer.includes('You’re using the free IconSearch plan.'));
assert.match(footer, /<Rows spacing="0.5u" align="center">/);
const shellStyles = stylesContent.match(/\.app-shell\s*\{([^}]+)/)?.[1] ?? "";
assert.match(shellStyles, /padding-block: var\(--ui-kit-space-200\)/);
assert.match(shellStyles, /padding-inline-end: var\(--ui-kit-space-200\)/);
assert.doesNotMatch(shellStyles, /\bpadding(?:-left|-inline-start)?:/);
assert.ok(footer.includes('Manage IconSearch account'));
assert.ok(appContent.includes('oauth.deauthorize()'), "app.tsx must deauthorize upon session invalidation");
assert.ok(appContent.includes('queryParams: { prompt: "login" }'), "app.tsx must pass prompt: login on authorization");
assert.ok(!appContent.includes('disconnectAccount'), "app.tsx must NOT contain conflicting in-app disconnect actions");
assert.ok(appContent.includes('searchable'), "Select must have searchable enabled for library discovery");

const controls = appContent.slice(appContent.indexOf('<main className="app-shell">'), appContent.indexOf('<Grid columns='));
assert.ok(controls.includes('defaultMessage="Icon library"'), "Icon library should appear before the results");
assert.ok(controls.includes('defaultMessage="Search"'), "Search should appear before the results");
console.log("✓ Layout, navigation hierarchy, searchable select, and token lifecycle are verified.");

// Test 7: Canva OAuth Authorization Page Token Lifecycle
console.log("\n[Test 7] Canva OAuth Server prompt=login verification");
const authClientPath = path.join(__dirname, "../app/oauth/canva/authorize/CanvaAuthorizeClient.tsx");
if (fs.existsSync(authClientPath)) {
  const authClientContent = fs.readFileSync(authClientPath, "utf-8");
  assert.ok(
    authClientContent.includes("params.get('prompt') === 'login'"),
    "CanvaAuthorizeClient must check for prompt=login"
  );
  assert.ok(
    authClientContent.includes("await supabase.auth.signOut()"),
    "CanvaAuthorizeClient must signOut to purge stale sessions on prompt=login"
  );
  console.log("✓ CanvaAuthorizeClient purges stale sessions and enforces credential reauthentication on prompt=login.");
}

// Test 8: Anchor unwrapping and comment stripping in sanitizeSvgForCanva
console.log("\n[Test 8] SVG sanitization edge cases (anchors, comments, viewBox synthesis)");
const linkedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><a href="https://example.com" target="_blank"><path d="M12 2L2 22h20L12 2z"/></a></svg>`;
const sanitizedLinked = sanitizeSvgForCanva(linkedSvg);
assert.ok(!sanitizedLinked.includes("<a "), "<a> opening tag must be removed");
assert.ok(!sanitizedLinked.includes("</a>"), "</a> closing tag must be removed");
assert.ok(sanitizedLinked.includes("<path d=\"M12 2L2 22h20L12 2z\"/>"), "Path artwork inside anchor MUST NOT be destroyed");

const commentedSvg = `<!-- Generator: Illustrator, SVG Export Plug-In -->\n<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>`;
const sanitizedCommented = sanitizeSvgForCanva(commentedSvg);
assert.ok(!sanitizedCommented.includes("<!--"), "Comments must be completely stripped");
assert.ok(sanitizedCommented.includes('xmlns="http://www.w3.org/2000/svg"'), "xmlns attribute must be added even when leading comments existed");

// Test missing viewBox synthesis
const noViewBoxSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32"/></svg>`;
const sanitizedNoViewBox = sanitizeSvgForCanva(noViewBoxSvg);
assert.ok(sanitizedNoViewBox.includes('viewBox="0 0 32 32"'), "viewBox must be synthesized from width and height when missing");

// Test dimension normalization for 1rem and auto
const remSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1rem" height="auto" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>`;
const sanitizedRem = sanitizeSvgForCanva(remSvg);
assert.ok(sanitizedRem.includes('width="24"'), '1rem width must normalize to 24');
assert.ok(sanitizedRem.includes('height="24"'), 'auto height must normalize to 24');
console.log("✓ Anchor unwrapping, comment stripping, viewBox synthesis, and dimension normalizations verified.");

// Test 9: normalizeIcon for akar prefix variants and akar URL normalization
console.log("\n[Test 9] normalizeIcon edge cases for Akar prefix variants");
const rawAkarShort = {
  id: "akar-air",
  name: "air",
  library: "akar",
  libraryName: "Akar",
  svgUrl: "/api/svg/akar/air",
  previewUrls: ["/api/svg/akar/air"],
};
const normalizedShort = normalizeIcon(rawAkarShort);
assert.ok(normalizedShort);
assert.equal(normalizedShort.id, "akar-icons-air", "id 'akar-air' must normalize to 'akar-icons-air'");
assert.equal(normalizedShort.library, "akar-icons", "library must be 'akar-icons'");
assert.equal(normalizedShort.libraryName, "Akar Icons", "libraryName must be 'Akar Icons'");
assert.ok(normalizedShort.previewUrls.includes("https://www.iconsearch.info/api/svg/akar-icons/air"), "URL must use the canonical host and normalize the Akar path");
console.log("✓ normalizeIcon handles 'akar-' prefixes and URL path normalization.");

// Test 10: searchIcons 401 fallback resilience
console.log("\n[Test 10] searchIcons fallback to public search on 401 Unauthorized");
const originalFetch = globalThis.fetch;
let authenticatedCalled = false;
let fallbackCalled = false;

globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const urlStr = String(input);
  assert.equal(new URL(urlStr).origin, "https://www.iconsearch.info", "Catalog requests must avoid the bare-domain redirect");
  if (urlStr.includes("/api/extension/icon-search")) {
    authenticatedCalled = true;
    return new Response(JSON.stringify({ error: "Token expired or revoked" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  if (urlStr.includes("/api/icon-search")) {
    fallbackCalled = true;
    return new Response(
      JSON.stringify({
        icons: [{ id: "feather-search", name: "search", library: "feather", svgUrl: "/api/svg/feather/search" }],
        total: 1,
        facets: {},
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }
  return originalFetch(input, init);
};

const { searchIcons } = await import("./src/api");
const fallbackResult = await searchIcons({
  query: "search",
  library: "all",
  legalOnly: true,
  accessToken: "stale_token_123",
});
assert.ok(authenticatedCalled, "Authenticated endpoint must be attempted first");
assert.ok(fallbackCalled, "Public endpoint must be called as fallback upon 401");
assert.equal(fallbackResult.icons.length, 1, "Fallback search should succeed with results");
globalThis.fetch = originalFetch;
console.log("✓ searchIcons successfully falls back to public search when accessToken yields 401.");

// Test 11: UI Loading State Guards and Responsive Styles
console.log("\n[Test 11] UI Loading State and Responsive CSS verification");
assert.ok(
  appContent.includes("disabled={Boolean(busyIconId) || accountBusy || accountChecking || loading}"),
  "Insert waits for pending operations and stays available after a failed attempt"
);
assert.match(stylesContent, /\.app-shell\s*\{[^}]*min-height: 100vh/);
assert.match(stylesContent, /\.icon-thumbnail\s*\{[^}]*light-dark\([^}]*--ui-kit-color-content-fg/);
console.log("✓ Loading state guards and responsive CSS verified.");

// Test 12: Root SVG attribute isolation and anti-duplication
console.log("\n[Test 12] Root SVG attribute isolation & anti-duplication");
// Case A: Inner rect has width/height, but root <svg> does not
const innerDimsSvg = `<svg><rect width="10" height="10"/></svg>`;
const sanitizedInnerDims = sanitizeSvgForCanva(innerDimsSvg);
const rootTagMatch = sanitizedInnerDims.match(/<svg\b[^>]*>/i);
assert.ok(rootTagMatch, "Root svg tag must exist");
assert.ok(/\swidth="24"/.test(rootTagMatch[0]), "Root <svg> MUST receive width='24' even if child element has width='10'");
assert.ok(/\sheight="24"/.test(rootTagMatch[0]), "Root <svg> MUST receive height='24' even if child element has height='10'");
assert.ok(/\sviewBox="0 0 24 24"/.test(rootTagMatch[0]), "Root <svg> MUST receive viewBox='0 0 24 24'");

// Case B: Attributes longer than 200 chars before xmlns
const longAttr = "a".repeat(250);
const longAttrSvg = `<svg data-custom="${longAttr}" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>`;
const sanitizedLong = sanitizeSvgForCanva(longAttrSvg);
const xmlnsMatches = sanitizedLong.match(/xmlns\s*=/g);
assert.equal(xmlnsMatches?.length, 1, "There MUST NOT be duplicate xmlns attributes when long attributes precede xmlns");

// Case C: Leading BOM \uFEFF
const bomSvg = `\uFEFF<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>`;
const sanitizedBom = sanitizeSvgForCanva(bomSvg);
assert.ok(!sanitizedBom.startsWith("\uFEFF"), "BOM must be stripped");
assert.ok(sanitizedBom.startsWith("<svg"), "Sanitized SVG must start with <svg");
console.log("✓ Root SVG attribute isolation, anti-duplication, and BOM stripping verified.");

// Test 13: svgToDataUrl UTF-8 and data URI format
console.log("\n[Test 13] svgToDataUrl verification");
const unicodeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><text>⚡ IconSearch © 2026</text></svg>`;
const dataUrl = svgToDataUrl(unicodeSvg);
assert.ok(dataUrl.startsWith("data:image/svg+xml;base64,"), "Data URL must have correct SVG base64 MIME type");
const base64Part = dataUrl.replace("data:image/svg+xml;base64,", "");
const decodedSvg = Buffer.from(base64Part, "base64").toString("utf-8");
assert.ok(decodedSvg.includes("⚡ IconSearch © 2026"), "Decoded SVG content must match original UTF-8 text");
console.log("✓ svgToDataUrl produces valid Base64 data URLs preserving multi-byte UTF-8 characters.");

// Test 14: Search error cleanup and insertion re-entrancy guards
console.log("\n[Test 14] Search error cleanup and insertion re-entrancy guards");
assert.ok(
  /setSearchError\(true\);\s*setIcons\(\[\]\);\s*setSelectedId\(""\);\s*setHasMore\(false\);/.test(appContent),
  "Search catch block must clear icons, selectedId, and hasMore on error"
);
assert.ok(
  appContent.includes("if (!icon || !account || busyIconId) return;"),
  "insertIcon must check busyIconId to prevent re-entrancy during rapid clicks"
);
console.log("✓ Search error state cleanup and insertion re-entrancy guards verified.");

console.log("\n=== ALL 14 VERIFICATION TEST SUITES PASSED SUCCESSFULLY! ===");
}

runAllTests().catch((error) => {
  console.error("Test failed:", error);
  process.exit(1);
});

